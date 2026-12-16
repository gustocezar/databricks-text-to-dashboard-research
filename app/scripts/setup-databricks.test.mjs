import test from 'node:test'
import assert from 'node:assert/strict'
import {
  buildAgentDefinition,
  extractAgentId,
  normalizeAppBaseUrl,
  normalizeAppName,
  normalizeDatabricksHost,
  parseCliJson,
  parseEnvContent,
  parseTableIdentifiers,
  recommendedSetupMode,
  resolveModeChoice,
  upsertEnvContent,
} from './setup-databricks.mjs'

test('normaliza hosts Databricks e rejeita protocolos e caminhos inseguros', () => {
  assert.equal(normalizeDatabricksHost('https://workspace.example.com/'), 'https://workspace.example.com')
  assert.throws(() => normalizeDatabricksHost('http://workspace.example.com'), /HTTPS/)
  assert.throws(() => normalizeDatabricksHost('https://workspace.example.com/path'), /sem caminho/)
  assert.throws(() => normalizeDatabricksHost('https://user:secret@workspace.example.com'), /sem usuário ou senha/)
})

test('URL do aplicativo permite HTTP somente em loopback', () => {
  assert.equal(normalizeAppBaseUrl('http://localhost:7100/'), 'http://localhost:7100')
  assert.equal(normalizeAppBaseUrl('https://dashboards.example.com'), 'https://dashboards.example.com')
  assert.throws(() => normalizeAppBaseUrl('http://dashboards.example.com'), /HTTPS/)
  assert.throws(() => normalizeAppBaseUrl('http://localhost:7100/app'), /não pode incluir caminho/)
})

test('valida nomes aceitos pelo Databricks Apps', () => {
  assert.equal(normalizeAppName('text-to-dashboard'), 'text-to-dashboard')
  assert.throws(() => normalizeAppName('Texto para Dashboard'), /nome de app/)
  assert.throws(() => normalizeAppName('-dashboard'), /nome de app/)
  assert.throws(() => normalizeAppName('a'), /nome de app/)
})

test('recomenda Apps, React+BFF ou HTML conforme as capacidades confirmadas', () => {
  assert.equal(resolveModeChoice('', true), 'apps')
  assert.equal(resolveModeChoice('', false), 'local')
  assert.equal(recommendedSetupMode({ appsDetected: true, genieCount: 0, warehouseCount: 0 }), 'apps')
  assert.equal(recommendedSetupMode({ appsDetected: false, genieCount: 1, warehouseCount: 0 }), 'local')
  assert.equal(recommendedSetupMode({ appsDetected: false, genieCount: 0, warehouseCount: 2 }), 'local')
  assert.equal(recommendedSetupMode({ appsDetected: false, genieCount: 0, warehouseCount: 0 }), 'html')
  assert.equal(resolveModeChoice('', false, 'html'), 'html')
})

test('usuário pode escolher qualquer modalidade independentemente da detecção', () => {
  for (const detected of [true, false]) {
    assert.equal(resolveModeChoice('1', detected), 'apps')
    assert.equal(resolveModeChoice('2', detected), 'local')
    assert.equal(resolveModeChoice('3', detected), 'html')
    assert.equal(resolveModeChoice('apps', detected), 'apps')
    assert.equal(resolveModeChoice('local', detected), 'local')
    assert.equal(resolveModeChoice('html', detected), 'html')
  }
  assert.equal(resolveModeChoice('1', false, 'html'), 'apps')
  assert.equal(resolveModeChoice('2', true, 'apps'), 'local')
  assert.equal(resolveModeChoice('3', true, 'apps'), 'html')
  assert.throws(() => resolveModeChoice('4', true), /Escolha 1/)
})

test('valida, ordena e remove tabelas duplicadas', () => {
  const tables = parseTableIdentifiers('main.sales.orders, main.sales.customers,main.sales.orders')
  assert.deepEqual(tables, ['main.sales.customers', 'main.sales.orders'])
  assert.deepEqual(buildAgentDefinition(tables), {
    resources: { tables: [{ identifier: 'main.sales.customers' }, { identifier: 'main.sales.orders' }] },
  })
  assert.throws(() => parseTableIdentifiers('orders'), /Tabela inválida/)
  assert.throws(() => parseTableIdentifiers(''), /ao menos uma tabela/)
})

test('extrai IDs dos formatos Genie Agent e Space', () => {
  assert.equal(extractAgentId({ name: 'agents/0123456789abcdef0123456789abcdef' }), '0123456789abcdef0123456789abcdef')
  assert.equal(extractAgentId({ space_id: 'space-1' }), 'space-1')
  assert.equal(extractAgentId({ id: 'agent-1' }), 'agent-1')
  assert.throws(() => extractAgentId({ name: 'other/thing' }), /não retornou/)
})

test('lê JSON do CLI mesmo com aviso antes do payload', () => {
  assert.deepEqual(parseCliJson('Warning: update available\n{"client_id":"id","client_secret":"secret"}'), {
    client_id: 'id', client_secret: 'secret',
  })
  assert.throws(() => parseCliJson('sem json'), /não retornou JSON/)
})

test('atualiza .env preservando comentários e valores não relacionados', () => {
  const original = '# comentário\nAPP_BASE_URL=http://localhost:7100\nCUSTOM_FLAG=preserve\n'
  const updated = upsertEnvContent(original, { APP_BASE_URL: 'https://app.example', NEW_VALUE: 'a b"c' })
  assert.match(updated, /# comentário/)
  assert.match(updated, /CUSTOM_FLAG=preserve/)
  assert.match(updated, /APP_BASE_URL="https:\/\/app.example"/)
  const values = parseEnvContent(updated)
  assert.equal(values.APP_BASE_URL, 'https://app.example')
  assert.equal(values.CUSTOM_FLAG, 'preserve')
  assert.equal(values.NEW_VALUE, 'a b"c')
  assert.equal(updated.endsWith('\n'), true)
})
