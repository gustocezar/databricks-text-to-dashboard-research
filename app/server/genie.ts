import type { Cell, ChartSpec, DashboardSpec, ModelId } from '../shared/dashboard'
import { config } from './config'

interface GenieAttachment {
  attachment_id?: string
  text?: { content?: string; purpose?: string }
  query?: { id?: string; title?: string; query?: string; description?: string }
  suggested_questions?: { questions?: string[] }
}

interface GenieMessage {
  id?: string
  message_id?: string
  conversation_id: string
  status?: string
  content?: string
  error?: { error?: string; message?: string } | string
  attachments?: GenieAttachment[]
}

interface ResultColumn { name: string; type_name?: string; type_text?: string }
interface QueryResult {
  statement_response?: {
    status?: { state?: string; error?: { message?: string } }
    manifest?: { schema?: { columns?: ResultColumn[] }; truncated?: boolean; total_row_count?: number }
    result?: { data_array?: Cell[][]; external_links?: unknown[] }
  }
}

export class GenieError extends Error {
  status: number
  code: string

  constructor(message: string, status = 502, code = 'GENIE_ERROR') {
    super(message)
    this.status = status
    this.code = code
  }
}

const numericTypes = new Set(['BYTE', 'SHORT', 'INT', 'LONG', 'FLOAT', 'DOUBLE', 'DECIMAL'])
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

async function genieRequest<T>(path: string, token: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(`${config.databricksHost}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', ...init.headers },
    signal: AbortSignal.timeout(20_000),
  })
  const body = await response.json().catch(() => ({})) as { message?: string; error?: string }
  if (!response.ok) {
    const detail = body.message || body.error || `HTTP ${response.status}`
    const status = response.status === 401 ? 401 : response.status === 403 ? 403 : response.status === 429 ? 429 : 502
    throw new GenieError(`Databricks: ${detail}`, status, response.status === 429 ? 'RATE_LIMITED' : 'DATABRICKS_REQUEST_FAILED')
  }
  return body as T
}

function messageError(message: GenieMessage) {
  if (typeof message.error === 'string') return message.error
  return message.error?.error || message.error?.message || message.content || 'O Genie não concluiu a resposta.'
}

function normalizeRows(columns: ResultColumn[], rows: Cell[][]) {
  return rows.map((row) => row.map((value, index) => {
    if (value === null || !numericTypes.has(columns[index]?.type_name || '')) return value
    const number = Number(value)
    return Number.isFinite(number) ? number : value
  }))
}

function isTemporal(column?: ResultColumn) {
  if (!column) return false
  return /DATE|TIMESTAMP/i.test(column.type_name || column.type_text || '') || /(^|_)(data|date|dia|mes|mês|ano|periodo|período)($|_)/i.test(column.name)
}

function chartFromResult(id: string, title: string, queryText: string, modelId: ModelId, columns: ResultColumn[], rows: Cell[][]): ChartSpec | null {
  if (!rows.length || !columns.length) return null
  const numeric = columns.filter((column) => numericTypes.has(column.type_name || ''))
  if (!numeric.length) return null
  const dimensions = columns.filter((column) => !numericTypes.has(column.type_name || ''))
  const temporal = dimensions.find(isTemporal)
  const x = temporal || dimensions[0]
  const yFields = numeric.slice(0, 2).map((column) => column.name)
  let kind: ChartSpec['kind'] = 'bar'
  if (!x && numeric.length >= 2) {
    kind = 'scatter'
    return { id, title, kind, columns: columns.map((column) => column.name), rows, xField: numeric[0].name, yFields: [numeric[1].name] }
  }
  if (!x) return null
  if (temporal) kind = modelId === 'operacional' ? 'area' : 'line'
  else if (/composi|distribui|participa|mix/i.test(queryText) && rows.length <= 8) kind = 'donut'
  else if ((modelId === 'comercial' || modelId === 'analitico') && numeric.length >= 2 && rows.length >= 6) kind = 'scatter'
  else if (modelId === 'comercial') kind = 'bar-horizontal'
  if (kind === 'scatter') {
    return { id, title, kind, columns: columns.map((column) => column.name), rows, xField: numeric[0].name, yFields: [numeric[1].name] }
  }
  return { id, title, kind, columns: columns.map((column) => column.name), rows, xField: x.name, yFields }
}

export async function askGenie(question: string, modelId: ModelId, token: string, conversationId?: string): Promise<DashboardSpec> {
  if (!config.genieSpaceId) throw new GenieError('DATABRICKS_GENIE_SPACE_ID não configurado.', 503, 'CONFIGURATION_MISSING')
  const base = `/api/2.0/genie/spaces/${encodeURIComponent(config.genieSpaceId)}`
  const startPath = conversationId ? `${base}/conversations/${encodeURIComponent(conversationId)}/messages` : `${base}/start-conversation`
  const started = await genieRequest<GenieMessage>(startPath, token, {
    method: 'POST',
    body: JSON.stringify({ content: question, enable_visualization: false }),
  })
  const resolvedConversationId = started.conversation_id || conversationId
  const messageId = started.message_id || started.id
  if (!resolvedConversationId || !messageId) throw new GenieError('Genie não retornou os identificadores da conversa.')

  let message = started
  const deadline = Date.now() + config.genieTimeoutMs
  while (!['COMPLETED', 'FAILED', 'CANCELLED', 'QUERY_RESULT_EXPIRED'].includes(message.status || '')) {
    if (Date.now() >= deadline) throw new GenieError('O Genie excedeu o tempo limite. Tente novamente.', 504, 'GENIE_TIMEOUT')
    await wait(1_500)
    message = await genieRequest<GenieMessage>(`${base}/conversations/${encodeURIComponent(resolvedConversationId)}/messages/${encodeURIComponent(messageId)}`, token)
  }
  if (message.status !== 'COMPLETED') throw new GenieError(messageError(message), 502, 'GENIE_INCOMPLETE')

  const attachments = message.attachments || []
  const queryAttachments = attachments.filter((attachment) => attachment.query).slice(0, 3)
  const tableResults: { columns: ResultColumn[]; rows: Cell[][]; truncated: boolean; totalRows: number }[] = []
  const charts: ChartSpec[] = []
  const sql: { title: string; query: string }[] = []
  let externalLinksOnly = false

  for (const [index, attachment] of queryAttachments.entries()) {
    const attachmentId = attachment.attachment_id || attachment.query?.id
    const title = attachment.query?.title || `Consulta ${index + 1}`
    if (attachment.query?.query) sql.push({ title, query: attachment.query.query })
    if (!attachmentId) continue
    const path = `${base}/conversations/${encodeURIComponent(resolvedConversationId)}/messages/${encodeURIComponent(messageId)}/attachments/${encodeURIComponent(attachmentId)}/query-result`
    const result = await genieRequest<QueryResult>(path, token)
    const statement = result.statement_response
    if (statement?.status?.state && statement.status.state !== 'SUCCEEDED') {
      throw new GenieError(statement.status.error?.message || 'A consulta SQL não foi concluída.')
    }
    const columns = statement?.manifest?.schema?.columns || []
    const rawRows = statement?.result?.data_array || []
    if (!rawRows.length && statement?.result?.external_links?.length) externalLinksOnly = true
    const truncated = Boolean(statement?.manifest?.truncated) || rawRows.length > config.maxResultRows
    const rows = normalizeRows(columns, rawRows.slice(0, config.maxResultRows))
    tableResults.push({ columns, rows, truncated, totalRows: statement?.manifest?.total_row_count || rawRows.length })
    const chart = chartFromResult(`query-${index + 1}`, title, `${title} ${attachment.query?.description || ''}`, modelId, columns, rows)
    if (chart) charts.push(chart)
  }

  const first = tableResults[0]
  const numericColumns = (first?.columns || []).filter((column) => numericTypes.has(column.type_name || ''))
  const kpis = numericColumns.slice(0, 4).map((column) => {
    const index = first!.columns.indexOf(column)
    const value = first!.rows[0]?.[index]
    return { label: column.name.replaceAll('_', ' '), value: typeof value === 'number' ? value : String(value ?? '—') }
  })
  const narrativeParts = attachments.map((attachment) => attachment.text?.content).filter((content): content is string => Boolean(content))
  const suggestedQuestions = [...new Set(attachments.flatMap((attachment) => attachment.suggested_questions?.questions || []))].slice(0, 4)
  if (externalLinksOnly) narrativeParts.push('O resultado está disponível somente por links externos do Databricks e não foi incorporado a esta visualização.')

  return {
    kind: 'DashboardSpec', version: 1,
    title: queryAttachments[0]?.query?.title || 'Análise personalizada',
    question, modelId, source: 'genie', generatedAt: new Date().toISOString(),
    narrative: narrativeParts.join('\n\n') || 'Resultado retornado pelo Genie com as permissões do usuário conectado.',
    kpis, charts,
    table: { columns: first?.columns.map((column) => column.name) || [], rows: first?.rows || [] },
    sql, suggestedQuestions, conversationId: resolvedConversationId,
    rowCount: first?.totalRows || 0,
    truncated: tableResults.some((result) => result.truncated),
  }
}
