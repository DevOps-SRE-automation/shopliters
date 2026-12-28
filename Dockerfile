FROM node:27.0.0-alpha.0.5.0-trixie-slim AS production-deps

WORKDIR /app

COPY package*.json ./

RUN npm ci --omit=dev && npm cache clean --force

FROM node:27.0.0-alpha.0.5.0-trixie-slim  AS runtime

WORKDIR /app

ENV HOST=0.0.0.0 PORT=3000 \
DB_AUTH_TYPE=azure-active-directory-default \
DB_ENCRYPT=true \
DB_TRUST_SERVER_CERTIFICATE=false \
KEY_VAULT_URL=https://db-secrets-key-vault.vault.azure.net/ \
KV_SECRET_DB_SERVER=db-server \
KV_SECRET_DB_NAME=db-name \
KV_SECRET_DB_USER=db-user \
KV_SECRET_DB_PASSWORD=db-password

COPY --from=production-deps --chown=node:node /app/node_modules ./node_modules

COPY --chown=node:node package.json ./

COPY --chown=node:node src/ ./src/

USER node

EXPOSE 3000

CMD ["node", "src/server.js"]