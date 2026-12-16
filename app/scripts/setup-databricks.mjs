#!/usr/bin/env node
import { spawn } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { readFile, writeFile, chmod } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import readline from 'node:readline/promises'

const appRoot = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const envPath = path.join(appRoot, '.env')
const workspaceProfile = 'dtd-workspace'
const accountProfile = 'dtd-account'
const explicitMode = process.argv.includes('--apps') ? 'apps' : process.argv.includes('--local') ? 'local' : process.argv.includes('--html') ? 'html' : undefined
const scopes = ['genie', 'offline_access', 'openid', 'email', 'profile']

export function normalizeDatabricksHost(value) {
  const url = new URL(value.trim())
  if (url.protocol !== 'https:' || url.username || url.password || !url.hostname) {
    throw new Error('Use uma URL Databricks HTTPS válida, sem usuário ou senha.')
  }
  if ((url.pathname && url.pathname !== '/') || url.search || url.hash) {
    throw new Error('Informe somente a URL base, sem caminho, query ou fragmento.')
  }
  return url.origin
}

export function normalizeAppBaseUrl(value) {
  const url = new URL(value.trim())
  const loopback = ['localhost', '127.0.0.1', '::1'].includes(url.hostname)
  if ((url.protocol !== 'https:' && !(url.protocol === 'http:' && loopback)) || url.username || url.password) {
    throw new Error('APP_BASE_URL deve usar HTTPS; HTTP é permitido somente em localhost/loopback.')
  }
  if ((url.pathname && url.pathname !== '/') || url.search || url.hash) {
    throw new Error('APP_BASE_URL não pode incluir caminho, query ou fragmento.')
  }
  return url.origin
}

export function normalizeAppName(value) {
  const name = value.trim()
  if (!/^[a-z0-9][a-z0-9-]{1,29}$/.test(name)) {
    throw new Error('Use um nome de app com 2 a 30 caracteres: letras minúsculas, números e hífens, começando por letra ou número.')
  }
  return name
}

export function recommendedSetupMode(capabilities) {
  if (capabilities.appsDetected) return 'apps'
  if (capabilities.genieCount > 0 || capabilities.warehouseCount > 0) return 'local'
  return 'html'
}

export function resolveModeChoice(answer, appsDetected, recommended = appsDetected ? 'apps' : 'local') {
  const choice = answer.trim().toLowerCase()
  if (!choice) return recommended
  const modes = { '1': 'apps', apps: 'apps', '2': 'local', local: 'local', '3': 'html', html: 'html' }
  if (!modes[choice]) throw new Error('Escolha 1 para Apps, 2 para React+BFF ou 3 para HTML.')
  return modes[choice]
}

export function parseTableIdentifiers(value) {
  const identifiers = value.split(',').map((item) => item.trim()).filter(Boolean)
  if (!identifiers.length) throw new Error('Informe ao menos uma tabela no formato catalogo.esquema.tabela.')
  identifiers.forEach((identifier) => {
    const parts = identifier.split('.')
    if (parts.length !== 3 || parts.some((part) => !part.trim() || /[\u0000-\u001f]/.test(part))) {
      throw new Error(`Tabela inválida: ${identifier}. Use catalogo.esquema.tabela.`)
    }
  })
  return [...new Set(identifiers)].sort((a, b) => a.localeCompare(b))
}

export function buildAgentDefinition(identifiers) {
  return { resources: { tables: identifiers.map((identifier) => ({ identifier })) } }
}

export function extractAgentId(payload) {
  if (payload.space_id) return payload.space_id
  if (payload.id) return payload.id
  if (typeof payload.name === 'string') {
    const match = payload.name.match(/^(?:agents|spaces)\/([A-Za-z0-9-]+)$/)
    if (match) return match[1]
  }
  throw new Error('O Databricks não retornou um ID de Genie Agent reconhecido.')
}

export function parseCliJson(output) {
  const text = output.trim()
  const starts = [text.indexOf('{'), text.indexOf('[')].filter((index) => index >= 0)
  if (!starts.length) throw new Error('O Databricks CLI não retornou JSON.')
  return JSON.parse(text.slice(Math.min(...starts)))
}

export function parseEnvContent(content) {
  const values = {}
  for (const line of content.split(/\r?\n/)) {
    const match = line.match(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/)
    if (!match) continue
    const [, key, raw] = match
    if (raw.startsWith('"')) {
      try { values[key] = JSON.parse(raw) } catch { values[key] = raw }
    } else {
      values[key] = raw
    }
  }
  return values
}

export function upsertEnvContent(content, updates) {
  const pending = new Map(Object.entries(updates))
  const lines = content.split(/\r?\n/).map((line) => {
    const match = line.match(/^(\s*(?:export\s+)?)([A-Za-z_][A-Za-z0-9_]*)(\s*=).*$/)
    if (!match || !pending.has(match[2])) return line
    const value = pending.get(match[2])
    pending.delete(match[2])
    return `${match[1]}${match[2]}=${JSON.stringify(String(value))}`
  })
  while (lines.at(-1) === '') lines.pop()
  for (const [key, value] of pending) lines.push(`${key}=${JSON.stringify(String(value))}`)
  return `${lines.join('\n')}\n`
}

async function readEnv() {
  try {
    const content = await readFile(envPath, 'utf8')
    return { content, values: parseEnvContent(content) }
  } catch (error) {
    if (error.code === 'ENOENT') return { content: '', values: {} }
    throw error
  }
}

async function saveEnv(content, updates) {
  const next = upsertEnvContent(content, updates)
  await writeFile(envPath, next, { encoding: 'utf8', mode: 0o600 })
  await chmod(envPath, 0o600)
  return next
}

function databricks(args, { inherit = false } = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn('databricks', args, {
      cwd: appRoot,
      stdio: inherit ? 'inherit' : ['ignore', 'pipe', 'pipe'],
      env: { ...process.env, PAGER: 'cat' },
    })
    let stdout = ''
    let stderr = ''
    if (!inherit) {
      child.stdout.on('data', (chunk) => { stdout += chunk })
      child.stderr.on('data', (chunk) => { stderr += chunk })
    }
    child.on('error', (error) => {
      if (error.code === 'ENOENT') {
        reject(new Error('Databricks CLI não encontrado. Peça ao agente para instalar a versão atual e tente novamente.'))
      } else reject(error)
    })
    child.on('close', (code) => {
      if (code === 0) return resolve(stdout)
      const detail = stderr.trim().slice(-2_000)
      reject(new Error(`Databricks CLI terminou com código ${code}.${detail ? `\n${detail}` : ''}`))
    })
  })
}

async function workspaceToken() {
  const output = await databricks(['auth', 'token', '--profile', workspaceProfile, '--output', 'json'])
  const payload = parseCliJson(output)
  if (!payload.access_token) throw new Error('Não foi possível obter o token OAuth do perfil do workspace.')
  return payload.access_token
}

async function workspaceApi(host, token, route, init = {}) {
  const response = await fetch(`${host}${route}`, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', ...init.headers },
    signal: AbortSignal.timeout(30_000),
  })
  const text = await response.text()
  let payload = {}
  try { payload = text ? JSON.parse(text) : {} } catch { payload = { message: text.slice(0, 500) } }
  if (!response.ok) {
    throw new Error(`Databricks HTTP ${response.status}: ${payload.message || payload.error || 'falha na requisição'}`)
  }
  return payload
}

async function confirmCreation(rl, summary) {
  console.log(`\n${summary}`)
  const answer = await rl.question('Digite CRIAR para confirmar; qualquer outra resposta cancela: ')
  if (answer.trim().toUpperCase() !== 'CRIAR') throw new Error('Configuração cancelada antes de criar o recurso.')
}

async function chooseNumber(rl, items, label, format) {
  if (!items.length) throw new Error(`Nenhum ${label} disponível para esta identidade.`)
  console.log(`\n${label}s disponíveis:`)
  items.forEach((item, index) => console.log(`  ${index + 1}. ${format(item)}`))
  while (true) {
    const answer = await rl.question(`Escolha um número de 1 a ${items.length}: `)
    const index = Number(answer) - 1
    if (Number.isInteger(index) && index >= 0 && index < items.length) return items[index]
    console.log('Escolha inválida.')
  }
}

async function createAgent(rl, host, token) {
  const warehousePayload = await workspaceApi(host, token, '/api/2.0/sql/warehouses')
  const warehouses = warehousePayload.warehouses || (Array.isArray(warehousePayload) ? warehousePayload : [])
  const warehouse = await chooseNumber(rl, warehouses, 'SQL warehouse', (item) => `${item.name || 'Sem nome'} · ${item.id}`)
  const title = (await rl.question('Nome do Genie Agent [Text to Dashboard]: ')).trim() || 'Text to Dashboard'
  const tableInput = await rl.question('Tabelas UC separadas por vírgula (catalogo.esquema.tabela): ')
  const identifiers = parseTableIdentifiers(tableInput)
  await confirmCreation(rl, [
    'Será criado um Genie Agent com:',
    `  Nome: ${title}`,
    `  Warehouse: ${warehouse.name || warehouse.id} (${warehouse.id})`,
    `  Tabelas: ${identifiers.join(', ')}`,
  ].join('\n'))
  const payload = await workspaceApi(host, token, '/api/2.0/genie/agents', {
    method: 'POST',
    body: JSON.stringify({
      display_name: title,
      description: 'Agente preparado pelo assistente Databricks Text-to-Dashboard.',
      warehouse_id: warehouse.id,
      definition: buildAgentDefinition(identifiers),
    }),
  })
  const id = extractAgentId(payload)
  await workspaceApi(host, token, `/api/2.0/genie/spaces/${encodeURIComponent(id)}`)
  console.log('Genie Agent criado e compatibilidade com a Conversation API confirmada.')
  return id
}

async function selectAgent(rl, host, token, currentId) {
  if (currentId) {
    const keep = (await rl.question(`Manter o Genie Agent já configurado (${currentId})? [S/n]: `)).trim().toLowerCase()
    if (!keep || ['s', 'sim', 'y', 'yes'].includes(keep)) return currentId
  }
  const payload = await workspaceApi(host, token, '/api/2.0/genie/spaces?page_size=100')
  const spaces = payload.spaces || payload.agents || (Array.isArray(payload) ? payload : [])
  spaces.forEach((space, index) => {
    console.log(`  ${index + 1}. ${space.title || space.display_name || 'Sem nome'} · ${space.space_id || space.id || space.name}`)
  })
  const answer = (await rl.question('Escolha um Genie Agent, N para criar ou I para informar o ID: ')).trim().toUpperCase()
  if (answer === 'N') return createAgent(rl, host, token)
  if (answer === 'I') {
    const id = (await rl.question('ID do Genie Agent: ')).trim()
    if (!id) throw new Error('O ID do Genie Agent não pode ficar vazio.')
    await workspaceApi(host, token, `/api/2.0/genie/spaces/${encodeURIComponent(id)}`)
    return id
  }
  const selected = spaces[Number(answer) - 1]
  if (!selected) throw new Error('Escolha de Genie Agent inválida.')
  return extractAgentId(selected)
}

async function detectApps() {
  try {
    await databricks(['apps', 'list', '--profile', workspaceProfile, '--output', 'json'])
    return true
  } catch {
    return false
  }
}

function resourceCount(payload, keys) {
  if (Array.isArray(payload)) return payload.length
  for (const key of keys) {
    if (Array.isArray(payload?.[key])) return payload[key].length
  }
  return 0
}

async function detectCapabilities(host, token) {
  const [apps, genie, warehouses] = await Promise.allSettled([
    detectApps(),
    workspaceApi(host, token, '/api/2.0/genie/spaces?page_size=100'),
    workspaceApi(host, token, '/api/2.0/sql/warehouses'),
  ])
  return {
    appsDetected: apps.status === 'fulfilled' && apps.value,
    genieReadable: genie.status === 'fulfilled',
    genieCount: genie.status === 'fulfilled' ? resourceCount(genie.value, ['spaces', 'agents']) : 0,
    warehousesReadable: warehouses.status === 'fulfilled',
    warehouseCount: warehouses.status === 'fulfilled' ? resourceCount(warehouses.value, ['warehouses']) : 0,
  }
}

function resourceStatus(readable, count, singular, plural) {
  if (!readable) return 'não confirmado para esta identidade'
  if (!count) return `consulta permitida; nenhum ${singular} encontrado`
  return `${count} ${count === 1 ? singular : plural} acessível${count === 1 ? '' : 'eis'}`
}

async function chooseSetupMode(rl, host, token) {
  console.log('\nConsultando capacidades em modo somente leitura. Isso pode levar alguns segundos...')
  const capabilities = await detectCapabilities(host, token)
  const recommended = recommendedSetupMode(capabilities)
  console.log('\nDetecção (não comprova permissão de criação):')
  console.log(`  Databricks Apps: ${capabilities.appsDetected ? 'acesso de leitura confirmado' : 'não confirmado neste workspace'}`)
  console.log(`  Genie Spaces/Agents: ${resourceStatus(capabilities.genieReadable, capabilities.genieCount, 'espaço', 'espaços')}`)
  console.log(`  SQL warehouses: ${resourceStatus(capabilities.warehousesReadable, capabilities.warehouseCount, 'warehouse', 'warehouses')}`)
  console.log('  OAuth/account admin: verificado somente se você escolher React+BFF e precisar criar o OAuth App.')
  console.log('Listar recursos não garante autorização para criar ou atualizar recursos; o resumo CRIAR continuará obrigatório.')
  console.log('\nA recomendação não bloqueia sua escolha. Todas as modalidades continuam disponíveis:')
  console.log(`  1. Databricks Apps + React ${recommended === 'apps' ? '(RECOMENDADO)' : ''}`)
  console.log('     Login e identidade gerenciados pela plataforma; deploy no workspace.')
  console.log(`  2. React + BFF local/externo ${recommended === 'local' ? '(RECOMENDADO)' : ''}`)
  console.log('     OAuth personalizado; exige account console/administrador para criar o app OAuth.')
  console.log(`  3. HTML interativo/demonstração ${recommended === 'html' ? '(RECOMENDADO)' : ''}`)
  console.log('     Sem deploy; gere e exporte snapshots. Dados reais exigem uma das opções anteriores.')
  const defaults = { apps: '1', local: '2', html: '3' }
  while (true) {
    const answer = await rl.question(`Escolha 1, 2 ou 3 [${defaults[recommended]}]: `)
    try { return resolveModeChoice(answer, capabilities.appsDetected, recommended) } catch (error) { console.log(error.message) }
  }
}

async function htmlSetup(rl) {
  console.log('\nModo HTML/demonstração selecionado. Nenhum recurso Databricks será criado ou atualizado.')
  await installDependencies(rl)
  console.log('\nPara gerar e baixar HTML com dados sintéticos, execute:')
  console.log('  cd app && npm run dev -- --host 127.0.0.1 --port 7100')
  console.log('Abra http://localhost:7100, selecione “Explorar demonstração”, gere um dashboard e escolha “Baixar HTML interativo”.')
  console.log('Para HTML com dados reais, configure Apps ou React+BFF e use a mesma exportação depois da consulta.')
}

async function installDependencies(rl) {
  const install = (await rl.question('Instalar/validar dependências com npm ci agora? [S/n]: ')).trim().toLowerCase()
  if (install && !['s', 'sim', 'y', 'yes'].includes(install)) return
  await new Promise((resolve, reject) => {
    const child = spawn('npm', ['ci'], { cwd: appRoot, stdio: 'inherit' })
    child.on('error', reject)
    child.on('close', (code) => code === 0 ? resolve() : reject(new Error(`npm ci terminou com código ${code}.`)))
  })
}

async function deployApps(rl, host, spaceId) {
  const nameInput = (await rl.question('Nome do Databricks App [text-to-dashboard]: ')).trim()
  const appName = normalizeAppName(nameInput || 'text-to-dashboard')
  await confirmCreation(rl, [
    'Será criado ou atualizado um Databricks App com:',
    `  Workspace: ${host}`,
    `  App: ${appName}`,
    `  Genie Space: ${spaceId}`,
    '  Autorização do usuário: genie',
    '  Nenhum OAuth App personalizado, account console ou client secret próprio será usado.',
  ].join('\n'))
  await installDependencies(rl)
  await databricks([
    'apps', 'deploy',
    '--profile', workspaceProfile,
    '--var', `app_name=${appName}`,
    '--var', `genie_space_id=${spaceId}`,
    '--auto-approve',
  ], { inherit: true })
  const output = await databricks(['apps', 'get', appName, '--profile', workspaceProfile, '--output', 'json'])
  const app = parseCliJson(output)
  const url = app.url || app.app_url
  if (!url) throw new Error('O app foi implantado, mas o CLI não retornou sua URL. Consulte o recurso no workspace.')
  console.log('\nDatabricks App implantado. Abra esta URL e autorize o escopo genie:')
  console.log(url)
  console.log('O login e as permissões continuarão sendo gerenciados pelo Databricks.')
}

async function createOAuthApp(rl, appBaseUrl) {
  const accountConsole = normalizeDatabricksHost((await rl.question('Account console [https://accounts.cloud.databricks.com]: ')).trim() || 'https://accounts.cloud.databricks.com')
  const accountId = (await rl.question('Databricks account ID: ')).trim()
  if (!accountId) throw new Error('O account ID é necessário para criar o OAuth App.')
  console.log('\nO navegador será aberto para autenticar um administrador da conta Databricks.')
  await databricks(['auth', 'login', '--host', accountConsole, '--account-id', accountId, '--profile', accountProfile], { inherit: true })
  await confirmCreation(rl, [
    'Será criado um OAuth App confidencial com:',
    `  Nome: Databricks Text to Dashboard`,
    `  Redirect: ${appBaseUrl}/api/auth/callback`,
    `  Escopos: ${scopes.join(', ')}`,
  ].join('\n'))
  const output = await databricks([
    'account', 'custom-app-integration', 'create', '--profile', accountProfile, '--confidential', '--output', 'json',
    '--json', JSON.stringify({ name: 'Databricks Text to Dashboard', redirect_urls: [`${appBaseUrl}/api/auth/callback`], scopes }),
  ])
  const result = parseCliJson(output)
  if (!result.client_id || !result.client_secret) throw new Error('O OAuth App foi criado, mas a resposta não trouxe client ID e secret.')
  return { clientId: result.client_id, clientSecret: result.client_secret }
}

async function main() {
  if (process.argv.includes('--help')) {
    console.log('Uso: npm run setup        Assistente guiado; detecta e recomenda, mas permite escolher qualquer modo.')
    console.log('     npm run setup:apps   Vai direto ao Databricks Apps, incluindo Free Edition.')
    console.log('     npm run setup:local  Vai direto ao React+BFF local/externo com OAuth personalizado.')
    console.log('     npm run setup:html   Prepara somente a demonstração e a exportação HTML, sem login ou deploy.')
    console.log('O assistente abre o navegador para login nos modos conectados. Segredos locais são gravados somente em app/.env; o modo Apps não grava tokens.')
    return
  }
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout })
  try {
    console.log('Databricks Text-to-Dashboard · configuração assistida')
    console.log('Nenhum token ou client secret será exibido neste terminal.\n')
    const version = await databricks(['--version'])
    console.log(`CLI detectado: ${version.trim().split('\n')[0]}`)
    let env = await readEnv()
    if (explicitMode === 'html') {
      await htmlSetup(rl)
      return
    }
    const hostInput = (await rl.question(`URL do workspace${env.values.DATABRICKS_HOST ? ` [${env.values.DATABRICKS_HOST}]` : ''}: `)).trim()
    const host = normalizeDatabricksHost(hostInput || env.values.DATABRICKS_HOST || '')

    console.log('\nO navegador será aberto para entrar no workspace com sua identidade.')
    await databricks(['auth', 'login', '--host', host, '--profile', workspaceProfile], { inherit: true })
    const token = await workspaceToken()
    const setupMode = explicitMode || await chooseSetupMode(rl, host, token)
    if (setupMode === 'html') {
      await htmlSetup(rl)
      return
    }
    const spaceId = await selectAgent(rl, host, token, env.values.DATABRICKS_GENIE_SPACE_ID)

    if (setupMode === 'apps') {
      await deployApps(rl, host, spaceId)
      return
    }

    const appBaseInput = (await rl.question(`URL do aplicativo [${env.values.APP_BASE_URL || 'http://localhost:7100'}]: `)).trim()
    const appBaseUrl = normalizeAppBaseUrl(appBaseInput || env.values.APP_BASE_URL || 'http://localhost:7100')
    let clientId = env.values.DATABRICKS_CLIENT_ID
    let clientSecret = env.values.DATABRICKS_CLIENT_SECRET
    if (clientId && clientSecret) {
      const keep = (await rl.question('Manter o OAuth App já configurado? [S/n]: ')).trim().toLowerCase()
      if (keep && !['s', 'sim', 'y', 'yes'].includes(keep)) {
        const oauth = await createOAuthApp(rl, appBaseUrl)
        clientId = oauth.clientId
        clientSecret = oauth.clientSecret
      }
    } else {
      const oauth = await createOAuthApp(rl, appBaseUrl)
      clientId = oauth.clientId
      clientSecret = oauth.clientSecret
    }

    const updates = {
      APP_BASE_URL: appBaseUrl,
      PORT: new URL(appBaseUrl).port || '7100',
      SESSION_SECRET: env.values.SESSION_SECRET || randomBytes(48).toString('hex'),
      DEMO_MODE: env.values.DEMO_MODE || 'true',
      DATABRICKS_HOST: host,
      DATABRICKS_CLIENT_ID: clientId,
      DATABRICKS_CLIENT_SECRET: clientSecret,
      DATABRICKS_GENIE_SPACE_ID: spaceId,
      DATABRICKS_OAUTH_SCOPES: scopes.join(' '),
      GENIE_TIMEOUT_MS: env.values.GENIE_TIMEOUT_MS || '90000',
      MAX_RESULT_ROWS: env.values.MAX_RESULT_ROWS || '200',
      TRUST_PROXY: env.values.TRUST_PROXY || 'false',
    }
    env.content = await saveEnv(env.content, updates)
    console.log('\nConfiguração gravada em app/.env com permissão 0600. O arquivo continua fora do Git.')

    await installDependencies(rl)
    console.log('\nConfiguração concluída. O agente pode agora executar:')
    console.log('  cd app && npm run dev -- --host 127.0.0.1 --port 7100')
    console.log(`Abra ${appBaseUrl} e selecione “Entrar com Databricks”.`)
    console.log('Se o OAuth recém-criado ainda falhar, aguarde a propagação de até 30 minutos antes de investigar.')
  } finally {
    rl.close()
  }
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
if (isMain) {
  main().catch((error) => {
    console.error(`\nNão foi possível concluir: ${error.message}`)
    console.error('Nenhum segredo foi impresso. Revise permissões e execute o assistente novamente para retomar.')
    process.exitCode = 1
  })
}
