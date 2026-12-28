import { readFileSync } from 'node:fs';
import sql from 'mssql';
import { config } from './config.js';

const SUPPORTED_AUTH_TYPES = ['sql', 'azure-active-directory-default'];

export function validateDbConfig(dbConfig = config.db) {
  const required = [
    ['DB_SERVER', dbConfig.server],
    ['DB_NAME', dbConfig.database],
  ];

  const authType = dbConfig.authType || 'sql';
  if (!SUPPORTED_AUTH_TYPES.includes(authType)) {
    throw new Error(
      `Unsupported DB_AUTH_TYPE "${authType}". Allowed values: ${SUPPORTED_AUTH_TYPES.join(', ')}.`,
    );
  }

  if (authType === 'sql') {
    required.push(['DB_USER', dbConfig.user], ['DB_PASSWORD', dbConfig.password]);
  }

  const missing = required.filter(([, value]) => !value).map(([name]) => name);
  if (missing.length > 0) {
    throw new Error(
      `Missing required Azure SQL / MSSQL environment variables: ${missing.join(', ')}. Check your .env file.`,
    );
  }

  if (dbConfig.server.toLowerCase().endsWith('.database.windows.net') && !dbConfig.encrypt) {
    console.warn(
      'Warning: Azure SQL Database requires TLS encryption. Set DB_ENCRYPT=true in your .env file.',
    );
  }
}

export function buildMssqlConfig(dbConfig = config.db) {
  const authType = dbConfig.authType || 'sql';

  const mssqlConfig = {
    server: dbConfig.server,
    database: dbConfig.database,
    connectionTimeout: dbConfig.connectionTimeout,
    requestTimeout: dbConfig.requestTimeout,
    pool: {
      max: dbConfig.pool.max,
      min: dbConfig.pool.min,
      idleTimeoutMillis: dbConfig.pool.idleTimeoutMillis,
    },
    options: {
      encrypt: dbConfig.encrypt,
      trustServerCertificate: dbConfig.trustServerCertificate,
      enableArithAbort: true,
    },
  };

  if (authType === 'azure-active-directory-default') {
    mssqlConfig.authentication = {
      type: 'azure-active-directory-default',
    };
  } else {
    mssqlConfig.user = dbConfig.user;
    mssqlConfig.password = dbConfig.password;
  }

  if (dbConfig.instanceName) {
    // Only used for local SQL Server named instances (e.g. SQLEXPRESS); leave blank for Azure SQL.
    mssqlConfig.options.instanceName = dbConfig.instanceName;
  } else {
    mssqlConfig.port = dbConfig.port;
  }

  return mssqlConfig;
}

export async function connectDatabase(dbConfig = config.db) {
  validateDbConfig(dbConfig);
  const pool = new sql.ConnectionPool(buildMssqlConfig(dbConfig));
  await pool.connect();
  return pool;
}

export async function initializeDatabase(
  pool,
  { schemaPath = config.schemaPath, seedPath = config.seedPath, seedIfEmpty = true } = {},
) {
  const schemaSql = readFileSync(schemaPath, 'utf8');
  await pool.request().query(schemaSql);

  if (!seedIfEmpty) return;

  const countResult = await pool.request().query('SELECT COUNT(*) AS count FROM dbo.categories');
  const existingCount = Number(countResult.recordset[0]?.count ?? 0);

  if (existingCount === 0) {
    const seedSql = readFileSync(seedPath, 'utf8');
    const transaction = new sql.Transaction(pool);
    await transaction.begin();
    try {
      await new sql.Request(transaction).query(seedSql);
      await transaction.commit();
    } catch (err) {
      await transaction.rollback();
      throw err;
    }
  }
}
