import path from 'node:path'
import { fileURLToPath } from 'node:url'
import express from 'express'
import { createServer as createViteServer } from 'vite'
import { createApp } from './app'
import { config } from './config'

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const args = process.argv.slice(2)
const valueFor = (name: string) => {
  const inline = args.find((arg) => arg.startsWith(`${name}=`))
  if (inline) return inline.slice(name.length + 1)
  const index = args.indexOf(name)
  return index >= 0 ? args[index + 1] : undefined
}
const port = Number(valueFor('--port') || config.port)
const host = valueFor('--host') || '0.0.0.0'
const app = createApp()
let vite: Awaited<ReturnType<typeof createViteServer>> | undefined

if (config.production) {
  app.use(express.static(path.join(root, 'dist'), { index: false, maxAge: '1h' }))
  app.get(/.*/, (_req, res) => res.sendFile(path.join(root, 'dist', 'index.html')))
} else {
  vite = await createViteServer({ root, server: { middlewareMode: true, hmr: { port: port + 10_000 } }, appType: 'spa' })
  app.use(vite.middlewares)
}

const server = app.listen(port, host, () => {
  console.log(`Databricks Text to Dashboard em http://localhost:${port}`)
  console.log(`Modo: ${config.production ? 'produção' : 'desenvolvimento'} · demo ${config.demoAvailable ? 'disponível' : 'desativada'}`)
})

async function shutdown() {
  server.close(async () => {
    await vite?.close()
    process.exit(0)
  })
}
process.on('SIGTERM', shutdown)
process.on('SIGINT', shutdown)
