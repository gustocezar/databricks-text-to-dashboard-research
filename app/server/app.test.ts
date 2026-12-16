import test from 'node:test'
import assert from 'node:assert/strict'
import request from 'supertest'

process.env.NODE_ENV = 'test'
process.env.DEMO_MODE = 'true'
process.env.SESSION_SECRET = 'test-only-secret-with-more-than-32-characters'
const { createApp } = await import('./app')
const app = createApp()
const origin = 'http://localhost:7100'

async function demoAgent() {
  const agent = request.agent(app)
  const response = await agent.post('/api/auth/demo').set('Origin', origin).expect(200)
  assert.equal(response.body.authenticated, true)
  assert.equal(response.body.mode, 'demo')
  assert.match(response.headers['set-cookie'][0], /HttpOnly/)
  assert.match(response.headers['set-cookie'][0], /SameSite=Lax/)
  assert.equal(JSON.stringify(response.body).includes('accessToken'), false)
  return agent
}

test('sessão anônima não expõe configuração sensível e bloqueia geração', async () => {
  const session = await request(app).get('/api/auth/session').expect(200)
  assert.equal(session.body.authenticated, false)
  assert.equal('databricksClientSecret' in session.body, false)
  await request(app).post('/api/dashboards/generate').set('Origin', origin).send({ question: 'Vendas por região', modelId: 'executivo' }).expect(401)
})

test('duas sessões demo são independentes e cookies não compartilham tokens', async () => {
  const first = await demoAgent()
  const second = await demoAgent()
  const firstSession = await first.get('/api/auth/session').expect(200)
  const secondSession = await second.get('/api/auth/session').expect(200)
  assert.equal(firstSession.body.user.id, 'demo-user')
  assert.equal(secondSession.body.user.id, 'demo-user')
  await first.post('/api/auth/logout').set('Origin', origin).expect(204)
  await first.get('/api/auth/session').expect(200).expect((response) => assert.equal(response.body.authenticated, false))
  await second.get('/api/auth/session').expect(200).expect((response) => assert.equal(response.body.authenticated, true))
})

test('origem cruzada é rejeitada em mutações', async () => {
  await request(app).post('/api/auth/demo').set('Origin', 'https://attacker.example').expect(403)
})

test('recomendação retorna três modelos e uma recomendação inicial', async () => {
  const agent = await demoAgent()
  const response = await agent.post('/api/dashboards/recommend').set('Origin', origin).send({ question: 'Mostre despesas, EBITDA e orçamento financeiro' }).expect(200)
  assert.equal(response.body.models.length, 3)
  assert.equal(response.body.models[0].id, 'financeiro')
  assert.equal(response.body.models[0].recommended, true)
})

test('todos os seis modelos produzem DashboardSpec válido e sintético', async () => {
  const agent = await demoAgent()
  for (const modelId of ['executivo', 'comercial', 'operacional', 'analitico', 'financeiro', 'governanca']) {
    const response = await agent.post('/api/dashboards/generate').set('Origin', origin).send({ question: 'Analise o resultado', modelId }).expect(200)
    assert.equal(response.body.kind, 'DashboardSpec')
    assert.equal(response.body.source, 'synthetic')
    assert.equal(response.body.modelId, modelId)
    assert.equal(response.body.charts.length, 3)
    assert.equal(response.body.table.rows.length > 0, true)
    assert.equal(JSON.stringify(response.body).includes('accessToken'), false)
  }
})

test('modelo desconhecido, pergunta curta e conversa arbitrária são bloqueados', async () => {
  const agent = await demoAgent()
  await agent.post('/api/dashboards/generate').set('Origin', origin).send({ question: 'ab', modelId: 'executivo' }).expect(400)
  await agent.post('/api/dashboards/generate').set('Origin', origin).send({ question: 'Vendas por região', modelId: 'qualquer' }).expect(400)
  await agent.post('/api/dashboards/generate').set('Origin', origin).send({ question: 'Continue', modelId: 'executivo', conversationId: 'conversa-de-outro-usuario' }).expect(403)
})
