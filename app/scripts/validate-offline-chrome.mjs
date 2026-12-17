import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { createDemoDashboard } from '../server/demo.ts'
import { generateOfflineHtml } from '../src/lib/offline-html.ts'

const appRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const repoRoot = path.dirname(appRoot)
const artifacts = path.join(repoRoot, 'artifacts')
const chromePath = process.env.CHROME_BIN || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
if (!existsSync(chromePath)) throw new Error('Google Chrome não encontrado. Defina CHROME_BIN com o executável do navegador.')

const dashboard = createDemoDashboard('Valide a abertura automática, os gráficos e a pesquisa offline.', 'comercial')
const [runtime, license] = await Promise.all([
  readFile(path.join(appRoot, 'offline-runtime', 'offline-dashboard.iife.js'), 'utf8'),
  readFile(path.join(appRoot, 'node_modules', 'echarts', 'LICENSE'), 'utf8'),
])
const htmlPath = path.join(artifacts, 'dashboard-offline-v020.html')
const screenshotPath = path.join(artifacts, 'dashboard-offline-v020.png')
await writeFile(htmlPath, generateOfflineHtml(dashboard, runtime, license))

const profile = await mkdtemp(path.join(artifacts, 'chrome-offline-'))
const chrome = spawn(chromePath, [
  '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
  '--disable-background-networking', '--host-resolver-rules=MAP * ~NOTFOUND',
  '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank',
], { stdio: ['ignore', 'ignore', 'pipe'] })

let socket
try {
  const devtoolsUrl = await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error('Chrome não abriu o controle DevTools em 15 segundos.')), 15_000)
    chrome.stderr.on('data', (chunk) => {
      const match = String(chunk).match(/DevTools listening on (ws:\/\/[^\s]+)/)
      if (match) {
        clearTimeout(timeout)
        resolve(match[1])
      }
    })
    chrome.once('error', reject)
    chrome.once('exit', (code) => {
      clearTimeout(timeout)
      reject(new Error(`Chrome encerrou antes do teste (${code}).`))
    })
  })

  const port = new URL(devtoolsUrl).port
  const targets = await fetch(`http://127.0.0.1:${port}/json/list`).then((response) => response.json())
  const page = targets.find((target) => target.type === 'page')
  if (!page) throw new Error('Nenhuma página Chrome disponível para o teste.')
  socket = new WebSocket(page.webSocketDebuggerUrl)
  await new Promise((resolve, reject) => {
    socket.addEventListener('open', resolve, { once: true })
    socket.addEventListener('error', reject, { once: true })
  })

  let nextId = 0
  const pending = new Map()
  const networkRequests = []
  socket.addEventListener('message', (event) => {
    const message = JSON.parse(String(event.data))
    if (message.id) {
      const handler = pending.get(message.id)
      if (!handler) return
      pending.delete(message.id)
      if (message.error) handler.reject(new Error(message.error.message))
      else handler.resolve(message.result)
    } else if (message.method === 'Network.requestWillBeSent') {
      networkRequests.push(message.params.request.url)
    }
  })
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++nextId
    pending.set(id, { resolve, reject })
    socket.send(JSON.stringify({ id, method, params }))
  })
  const evaluate = async (expression) => {
    const response = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })
    if (response.exceptionDetails) throw new Error(response.exceptionDetails.exception?.description || response.exceptionDetails.text)
    return response.result.value
  }

  await send('Page.enable')
  await send('Runtime.enable')
  await send('Network.enable')
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1100, deviceScaleFactor: 1, mobile: false })
  await send('Page.navigate', { url: pathToFileURL(htmlPath).href })

  let opened = false
  const deadline = Date.now() + 15_000
  while (Date.now() < deadline) {
    opened = await evaluate("document.readyState === 'complete' && Boolean(window.OfflineDashboard) && Boolean(document.querySelector('.offline-shell'))")
    if (opened) break
    await new Promise((resolve) => setTimeout(resolve, 150))
  }
  assert.equal(opened, true, 'HTML não abriu automaticamente')

  const initial = await evaluate(`({
    title: document.querySelector('h1')?.textContent,
    text: document.getElementById('app').textContent,
    canvases: document.querySelectorAll('canvas').length,
    rows: document.querySelectorAll('tbody tr').length,
    resources: performance.getEntriesByType('resource').map((entry) => entry.name),
  })`)
  assert.equal(initial.title, 'Pipeline e eficiência comercial')
  assert.equal(initial.canvases, 3)
  assert.equal(initial.rows, 5)
  assert.doesNotMatch(initial.text, /Carregando dashboard offline|Não foi possível renderizar/)

  const search = await evaluate(`(() => {
    const input = document.querySelector('.offline-search input')
    input.value = 'Leads'
    input.dispatchEvent(new Event('input', { bubbles: true }))
    return {
      count: document.querySelector('.offline-row-count[role="status"]').textContent,
      rows: document.querySelectorAll('tbody tr').length,
      text: document.querySelector('tbody').textContent,
    }
  })()`)
  assert.equal(search.count, '1 de 5 linha(s) incorporadas')
  assert.equal(search.rows, 1)
  assert.match(search.text, /Leads/)

  const filter = await evaluate(`(() => {
    document.querySelector('.offline-search input').value = ''
    document.querySelector('.offline-search input').dispatchEvent(new Event('input', { bubbles: true }))
    const select = document.querySelector('.offline-filter select')
    select.value = 'Qualificados'
    select.dispatchEvent(new Event('change', { bubbles: true }))
    const chart = document.querySelector('.offline-chart')
    return { aria: chart.getAttribute('aria-label'), empty: document.querySelector('.offline-empty').hidden }
  })()`)
  assert.match(filter.aria, /Qualificados/)
  assert.doesNotMatch(filter.aria, /Leads/)
  assert.equal(filter.empty, true)

  await evaluate(`(() => {
    const select = document.querySelector('.offline-filter select')
    select.value = ''
    select.dispatchEvent(new Event('change', { bubbles: true }))
  })()`)
  const screenshot = await send('Page.captureScreenshot', { format: 'png' })
  await writeFile(screenshotPath, Buffer.from(screenshot.data, 'base64'))
  const externalRequests = networkRequests.filter((url) => /^https?:/i.test(url))
  const externalResources = initial.resources.filter((url) => /^https?:/i.test(url))
  assert.deepEqual(externalRequests, [])
  assert.deepEqual(externalResources, [])

  console.log(JSON.stringify({
    ok: true,
    browser: 'Google Chrome headless',
    network: 'DNS externo bloqueado; nenhuma requisição HTTP/HTTPS da página',
    automaticRender: true,
    canvases: initial.canvases,
    search: search.count,
    chartFilter: 'Qualificados aplicado e restaurado',
    html: htmlPath,
    screenshot: screenshotPath,
  }, null, 2))
} finally {
  if (socket) socket.close()
  const exited = new Promise((resolve) => chrome.once('exit', resolve))
  chrome.kill('SIGTERM')
  await Promise.race([exited, new Promise((resolve) => setTimeout(resolve, 2_000))])
  if (chrome.exitCode === null) chrome.kill('SIGKILL')
  await rm(profile, { recursive: true, force: true })
}
