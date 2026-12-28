import { config } from './config.js';

function validateKeyVaultUrl(keyVaultUrl) {
  let parsed;
  try {
    parsed = new URL(keyVaultUrl);
  } catch {
    throw new Error(`Invalid KEY_VAULT_URL "${keyVaultUrl}". Expected an https:// vault URL.`);
  }

  if (parsed.protocol !== 'https:') {
    throw new Error(`KEY_VAULT_URL must use https:// (received "${parsed.protocol}").`);
  }
}

async function createKeyVaultClient(keyVaultUrl) {
  const [{ DefaultAzureCredential }, { SecretClient }] = await Promise.all([
    import('@azure/identity'),
    import('@azure/keyvault-secrets'),
  ]);
  const credential = new DefaultAzureCredential();
  return new SecretClient(keyVaultUrl, credential);
}

async function fetchSecretValue(client, secretName) {
  const secret = await client.getSecret(secretName);
  if (!secret?.value) {
    throw new Error(`Key Vault secret "${secretName}" is missing or empty.`);
  }
  return secret.value;
}

export async function resolveDbConfig({
  dbConfig = config.db,
  keyVaultConfig = config.keyVault,
  secretClient,
} = {}) {
  const keyVaultUrl = keyVaultConfig?.url?.trim();
  if (!keyVaultUrl) {
    return { ...dbConfig };
  }

  validateKeyVaultUrl(keyVaultUrl);

  const client = secretClient ?? (await createKeyVaultClient(keyVaultUrl));
  const secretNames = {
    server: keyVaultConfig.secretNames?.server || 'db-server',
    database: keyVaultConfig.secretNames?.database || 'db-name',
    user: keyVaultConfig.secretNames?.user || 'db-user',
    password: keyVaultConfig.secretNames?.password || 'db-password',
  };

  const authType = dbConfig.authType || 'sql';
  const keysToFetch =
    authType === 'azure-active-directory-default'
      ? ['server', 'database']
      : ['server', 'database', 'user', 'password'];

  const entries = await Promise.all(
    keysToFetch.map(async (key) => {
      const rawValue = await fetchSecretValue(client, secretNames[key]);
      const value = key === 'password' ? rawValue : rawValue.trim();
      return [key, value];
    }),
  );

  return {
    ...dbConfig,
    ...Object.fromEntries(entries),
  };
}
