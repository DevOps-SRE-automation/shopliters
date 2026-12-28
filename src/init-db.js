import { config } from './config.js';
import { resolveDbConfig } from './secrets.js';
import { connectDatabase, initializeDatabase } from './db.js';

let pool;

try {
  const dbConfig = await resolveDbConfig({
    dbConfig: config.db,
    keyVaultConfig: config.keyVault,
  });

  pool = await connectDatabase(dbConfig);
  await initializeDatabase(pool, {
    schemaPath: config.schemaPath,
    seedPath: config.seedPath,
    seedIfEmpty: true,
  });
  console.log(`Initialized Microsoft SQL Server database "${dbConfig.database}" on ${dbConfig.server}.`);
} catch (err) {
  console.error('Failed to initialize database:', err.message);
  process.exitCode = 1;
} finally {
  if (pool) {
    await pool.close();
  }
}
