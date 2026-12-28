import 'dotenv/config';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
export const PROJECT_ROOT = join(__dirname, '..');

function parseBool(value, defaultValue) {
  if (value === undefined || value === '') return defaultValue;
  return ['true', '1', 'yes'].includes(value.trim().toLowerCase());
}

function parseIntEnv(value, defaultValue) {
  if (value === undefined || value === '') return defaultValue;
  const parsed = Number.parseInt(value, 10);
  return Number.isNaN(parsed) ? defaultValue : parsed;
}

export const config = {
  host: process.env.HOST || '0.0.0.0',
  port: parseIntEnv(process.env.PORT, 3000),
  schemaPath: join(PROJECT_ROOT, 'db', 'schema.sql'),
  seedPath: join(PROJECT_ROOT, 'db', 'seed.sql'),
  keyVault: {
    url: process.env.KEY_VAULT_URL?.trim() || '',
    secretNames: {
      server: process.env.KV_SECRET_DB_SERVER?.trim() || 'db-server',
      database: process.env.KV_SECRET_DB_NAME?.trim() || 'db-name',
      user: process.env.KV_SECRET_DB_USER?.trim() || 'db-user',
      password: process.env.KV_SECRET_DB_PASSWORD?.trim() || 'db-password',
    },
  },
  db: {
    server: process.env.DB_SERVER?.trim() || '',
    port: parseIntEnv(process.env.DB_PORT, 1433),
    instanceName: process.env.DB_INSTANCE?.trim() || '',
    database: process.env.DB_NAME?.trim() || '',
    authType: (process.env.DB_AUTH_TYPE || 'sql').trim().toLowerCase(),
    user: process.env.DB_USER?.trim() || '',
    password: process.env.DB_PASSWORD || '',
    encrypt: parseBool(process.env.DB_ENCRYPT, true),
    trustServerCertificate: parseBool(process.env.DB_TRUST_SERVER_CERTIFICATE, false),
    connectionTimeout: parseIntEnv(process.env.DB_CONNECTION_TIMEOUT, 30000),
    requestTimeout: parseIntEnv(process.env.DB_REQUEST_TIMEOUT, 30000),
    pool: {
      max: parseIntEnv(process.env.DB_POOL_MAX, 10),
      min: parseIntEnv(process.env.DB_POOL_MIN, 0),
      idleTimeoutMillis: parseIntEnv(process.env.DB_POOL_IDLE_TIMEOUT, 30000),
    },
    autoInit: parseBool(process.env.DB_AUTO_INIT, false),
  },
};
