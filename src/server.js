import { config } from './config.js';
import { resolveDbConfig } from './secrets.js';
import { connectDatabase, initializeDatabase } from './db.js';
import { createApp } from './app.js';

let pool;
let server;

async function start() {
  const dbConfig = await resolveDbConfig({
    dbConfig: config.db,
    keyVaultConfig: config.keyVault,
  });

  pool = await connectDatabase(dbConfig);

  if (dbConfig.autoInit) {
    await initializeDatabase(pool, {
      schemaPath: config.schemaPath,
      seedPath: config.seedPath,
      seedIfEmpty: true,
    });
  }

  const source = config.keyVault.url ? `Azure Key Vault (${config.keyVault.url})` : 'environment variables';
  server = createApp(pool);
  server.listen(config.port, config.host, () => {
    console.log(`Dairy Products API listening on http://${config.host}:${config.port}`);
    console.log(`Connected to Microsoft SQL Server: ${dbConfig.server} / ${dbConfig.database} (config: ${source})`);
  });
}

async function shutdown(signal) {
  console.log(`\nReceived ${signal}, shutting down...`);
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  if (pool) {
    await pool.close();
  }
  process.exit(0);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

start().catch((err) => {
  console.error('Failed to start server:', err.message);
  process.exit(1);
});
