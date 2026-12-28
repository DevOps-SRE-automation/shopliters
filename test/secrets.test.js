import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { resolveDbConfig } from '../src/secrets.js';

function createMockSecretClient(values) {
  const requested = [];
  return {
    requested,
    async getSecret(name) {
      requested.push(name);
      if (!(name in values)) {
        return { value: undefined };
      }
      return { value: values[name] };
    },
  };
}

describe('Azure Key Vault DB config loader', () => {
  const baseDbConfig = {
    server: 'env-server.database.windows.net',
    port: 1433,
    database: 'env-db',
    authType: 'sql',
    user: 'env-user',
    password: 'env-password',
    encrypt: true,
    trustServerCertificate: false,
  };

  it('returns existing dbConfig unchanged when KEY_VAULT_URL is unset', async () => {
    const resolved = await resolveDbConfig({
      dbConfig: baseDbConfig,
      keyVaultConfig: { url: '' },
    });
    assert.deepEqual(resolved, baseDbConfig);
  });

  it('fetches all four SQL auth secrets from Key Vault using configured names', async () => {
    const mockClient = createMockSecretClient({
      'custom-server': '  vault-server.database.windows.net  ',
      'custom-db': ' vault-db ',
      'custom-user': ' vault-user ',
      'custom-password': '  exact-secret-with-spaces  ',
    });

    const resolved = await resolveDbConfig({
      dbConfig: baseDbConfig,
      keyVaultConfig: {
        url: 'https://my-vault.vault.azure.net',
        secretNames: {
          server: 'custom-server',
          database: 'custom-db',
          user: 'custom-user',
          password: 'custom-password',
        },
      },
      secretClient: mockClient,
    });

    assert.deepEqual(mockClient.requested.sort(), [
      'custom-db',
      'custom-password',
      'custom-server',
      'custom-user',
    ]);
    assert.equal(resolved.server, 'vault-server.database.windows.net');
    assert.equal(resolved.database, 'vault-db');
    assert.equal(resolved.user, 'vault-user');
    assert.equal(resolved.password, '  exact-secret-with-spaces  ');
    assert.equal(resolved.port, 1433);
    assert.equal(resolved.encrypt, true);
  });

  it('fetches only server and database for azure-active-directory-default auth', async () => {
    const mockClient = createMockSecretClient({
      'db-server': 'aad-server.database.windows.net',
      'db-name': 'aad-db',
    });

    const resolved = await resolveDbConfig({
      dbConfig: { ...baseDbConfig, authType: 'azure-active-directory-default', user: '', password: '' },
      keyVaultConfig: { url: 'https://my-vault.vault.azure.net' },
      secretClient: mockClient,
    });

    assert.deepEqual(mockClient.requested.sort(), ['db-name', 'db-server']);
    assert.equal(resolved.server, 'aad-server.database.windows.net');
    assert.equal(resolved.database, 'aad-db');
  });

  it('rejects non-HTTPS or malformed KEY_VAULT_URL values', async () => {
    await assert.rejects(
      () =>
        resolveDbConfig({
          dbConfig: baseDbConfig,
          keyVaultConfig: { url: 'http://my-vault.vault.azure.net' },
        }),
      /must use https:\/\//,
    );

    await assert.rejects(
      () =>
        resolveDbConfig({
          dbConfig: baseDbConfig,
          keyVaultConfig: { url: 'not-a-url' },
        }),
      /Invalid KEY_VAULT_URL/,
    );
  });

  it('fails clearly when a required Key Vault secret is missing or empty', async () => {
    const mockClient = createMockSecretClient({
      'db-server': 'vault-server.database.windows.net',
      'db-name': 'vault-db',
      'db-user': 'vault-user',
      'db-password': '',
    });

    await assert.rejects(
      () =>
        resolveDbConfig({
          dbConfig: baseDbConfig,
          keyVaultConfig: { url: 'https://my-vault.vault.azure.net' },
          secretClient: mockClient,
        }),
      /Key Vault secret "db-password" is missing or empty/,
    );
  });
});
