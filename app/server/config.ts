import 'dotenv/config'
import { randomBytes } from 'node:crypto'

const production = process.env.NODE_ENV === 'production'
const host = process.env.DATABRICKS_HOST?.replace(/\/$/, '')
if (host && !host.startsWith('https://')) {
  throw new Error('DATABRICKS_HOST deve usar HTTPS e não incluir caminhos.')
}

export const config = {
  production,
  appBaseUrl: (process.env.APP_BASE_URL || 'http://localhost:7100').replace(/\/$/, ''),
  port: Number(process.env.PORT || 7100),
  sessionSecret: process.env.SESSION_SECRET || randomBytes(32).toString('hex'),
  demoAvailable: process.env.DEMO_MODE !== 'false' && !production,
  databricksHost: host,
  databricksClientId: process.env.DATABRICKS_CLIENT_ID,
  databricksClientSecret: process.env.DATABRICKS_CLIENT_SECRET,
  genieSpaceId: process.env.DATABRICKS_GENIE_SPACE_ID,
  oauthScopes: process.env.DATABRICKS_OAUTH_SCOPES || 'genie offline_access openid email profile',
  genieTimeoutMs: Math.min(Number(process.env.GENIE_TIMEOUT_MS || 90_000), 180_000),
  maxResultRows: Math.min(Number(process.env.MAX_RESULT_ROWS || 200), 1_000),
  trustProxy: process.env.TRUST_PROXY === 'true',
}

export const databricksConfigured = Boolean(
  config.databricksHost && config.databricksClientId && config.databricksClientSecret && config.genieSpaceId,
)

if (production && !process.env.SESSION_SECRET) {
  throw new Error('SESSION_SECRET é obrigatório em produção.')
}
