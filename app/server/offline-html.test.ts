import test from 'node:test'
import assert from 'node:assert/strict'
import { createDemoDashboard } from './demo'
import { dashboardFileName, generateOfflineHtml } from '../src/lib/offline-html'

test('HTML offline serializa dados sem permitir fechamento de script e bloqueia rede', () => {
  const dashboard = createDemoDashboard('Teste de exportação', 'financeiro')
  dashboard.narrative = '</script><script>globalThis.comprometido=true</script>'
  dashboard.table.rows[0][0] = '<img src=https://attacker.example/x>'
  const html = generateOfflineHtml(dashboard, '/* runtime controlado */', 'Apache License 2.0')
  const payload = html.match(/<script id="dashboard-data" type="application\/json">([\s\S]*?)<\/script>/)?.[1]
  assert.ok(payload)
  assert.equal(payload.includes('</script>'), false)
  assert.equal(payload.includes('<script'), false)
  assert.equal(payload.includes('<img'), false)
  assert.ok(payload.includes('\\u003c/script\\u003e'))
  assert.equal(JSON.parse(payload).narrative, dashboard.narrative)
  assert.match(html, /connect-src 'none'/)
  assert.match(html, /default-src 'none'/)
  assert.match(html, /Apache License 2.0/)
  assert.match(html, /\/\* runtime controlado \*\//)
})

test('nome do download é legível, limitado e sem caracteres de caminho', () => {
  assert.equal(dashboardFileName('Resultado e variação orçamentária'), 'resultado-e-variacao-orcamentaria.html')
  assert.equal(dashboardFileName('../../..'), 'dashboard.html')
  assert.equal(dashboardFileName('x'.repeat(120)).length, 85)
})
