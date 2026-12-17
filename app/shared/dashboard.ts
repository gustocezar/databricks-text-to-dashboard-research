import type { BrandConfig } from './branding'

export const MODEL_IDS = ['executivo', 'comercial', 'operacional', 'analitico', 'financeiro', 'governanca'] as const
export type ModelId = (typeof MODEL_IDS)[number]

export interface DashboardModel {
  id: ModelId
  name: string
  shortName: string
  purpose: string
  charts: string
  keywords: string[]
}

export const DASHBOARD_MODELS: DashboardModel[] = [
  { id: 'executivo', name: 'Visão executiva', shortName: 'Executivo', purpose: 'Resultado consolidado e desvios para liderança.', charts: 'Linha, barras e rosca', keywords: ['executivo', 'diretoria', 'resumo', 'resultado', 'visão geral', 'kpi'] },
  { id: 'comercial', name: 'Performance comercial', shortName: 'Comercial', purpose: 'Pipeline, conversão, carteira e desempenho de vendas.', charts: 'Funil, barras horizontais e dispersão', keywords: ['venda', 'vendas', 'comercial', 'pipeline', 'cliente', 'receita', 'funil', 'oportunidade'] },
  { id: 'operacional', name: 'Operação em tempo real', shortName: 'Operacional', purpose: 'Demanda, capacidade, SLA e incidentes operacionais.', charts: 'Área, gauge e heatmap', keywords: ['operação', 'operacional', 'sla', 'fila', 'incidente', 'tempo real', 'atendimento', 'disponibilidade'] },
  { id: 'analitico', name: 'Explorador analítico', shortName: 'Analítico', purpose: 'Exploração de padrões, coortes e segmentos.', charts: 'Coorte, boxplot e treemap', keywords: ['cohort', 'coorte', 'retenção', 'segmento', 'distribuição', 'padrão', 'explorar', 'outlier'] },
  { id: 'financeiro', name: 'Relatório financeiro', shortName: 'Financeiro', purpose: 'Orçamento, realizado, caixa e composição de despesas.', charts: 'Waterfall, linha comparativa e rosca', keywords: ['financeiro', 'orçamento', 'despesa', 'custo', 'ebitda', 'caixa', 'lucro', 'margem'] },
  { id: 'governanca', name: 'Qualidade & governança', shortName: 'Governança', purpose: 'Qualidade, cobertura, acesso e confiança dos dados.', charts: 'Radar, barras e barras + linha', keywords: ['governança', 'qualidade', 'acesso', 'permissão', 'classificação', 'teste', 'conformidade', 'linhagem'] },
]

export function isModelId(value: unknown): value is ModelId {
  return typeof value === 'string' && MODEL_IDS.includes(value as ModelId)
}

export function recommendModels(question: string): ModelId[] {
  const normalized = question.toLocaleLowerCase('pt-BR')
  const ranked = DASHBOARD_MODELS.map((model) => ({
    id: model.id,
    score: model.keywords.reduce((total, keyword) => total + (normalized.includes(keyword) ? 1 : 0), 0),
  })).sort((a, b) => b.score - a.score)
  const recommended = ranked[0]?.score ? ranked[0].id : 'executivo'
  const alternatives = DASHBOARD_MODELS
    .map((model) => model.id)
    .filter((id) => id !== recommended)
    .sort((a, b) => (ranked.find((item) => item.id === b)?.score ?? 0) - (ranked.find((item) => item.id === a)?.score ?? 0))
  return [recommended, ...alternatives.slice(0, 2)]
}

export type Cell = string | number | boolean | null
export type ChartKind = 'line' | 'area' | 'bar' | 'bar-horizontal' | 'donut' | 'scatter' | 'funnel' | 'gauge' | 'heatmap' | 'boxplot' | 'treemap' | 'waterfall' | 'radar' | 'bar-line'

export interface ChartSpec {
  id: string
  title: string
  kind: ChartKind
  columns: string[]
  rows: Cell[][]
  xField?: string
  yFields: string[]
  seriesField?: string
  note?: string
}

export interface KpiSpec {
  label: string
  value: string | number
  delta?: string
}

export interface DashboardSpec {
  kind: 'DashboardSpec'
  version: 1
  title: string
  question: string
  modelId: ModelId
  source: 'synthetic' | 'genie'
  generatedAt: string
  narrative: string
  kpis: KpiSpec[]
  charts: ChartSpec[]
  table: { columns: string[]; rows: Cell[][] }
  sql: { title: string; query: string }[]
  suggestedQuestions: string[]
  conversationId?: string
  rowCount: number
  truncated: boolean
}

export interface SessionResponse {
  authenticated: boolean
  user?: { id: string; name: string; email: string }
  mode?: 'demo' | 'databricks'
  demoAvailable: boolean
  databricksConfigured: boolean
  appsMode?: boolean
  workspaceHost?: string
  starterQuestions: string[]
  defaultBrand: BrandConfig
}
