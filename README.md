# Dairy Products API (Azure SQL Database / MSSQL)

A Node.js REST API for dairy products, categories, and detailed nutrition facts backed by **Azure SQL Database** (or Microsoft SQL Server) using `mssql` and `.env` configuration (`dotenv`).

## Requirements

- Node.js `>= 18.17.0`
- An Azure SQL Database (or Microsoft SQL Server instance)

## Azure SQL Setup

1. Install dependencies:

```bash
npm install
```

2. Configure your `.env` file (copied from `.env.example`):

```dotenv
HOST=127.0.0.1
PORT=3000

DB_SERVER=your-server-name.database.windows.net
DB_PORT=1433
DB_INSTANCE=
DB_NAME=dairy_products_db

# "sql" (default) or "azure-active-directory-default" (Microsoft Entra ID passwordless)
DB_AUTH_TYPE=sql
DB_USER=your-sql-user
DB_PASSWORD=YourStrongPasswordHere

# Required for Azure SQL Database
DB_ENCRYPT=true
DB_TRUST_SERVER_CERTIFICATE=false

# Use 60000 if your Azure SQL Serverless database has auto-pause enabled
DB_CONNECTION_TIMEOUT=30000
DB_REQUEST_TIMEOUT=30000
DB_POOL_MAX=10
DB_POOL_MIN=0
DB_POOL_IDLE_TIMEOUT=30000

DB_AUTO_INIT=false
```

### Azure Key Vault (Recommended)

When `KEY_VAULT_URL` is set, [src/secrets.js](src/secrets.js) fetches `db-server`, `db-name`, `db-user`, and `db-password` from Azure Key Vault at startup using `DefaultAzureCredential` (Managed Identity in Azure, or `az login` locally). When `KEY_VAULT_URL` is blank, the app falls back to the `DB_*` values in `.env`.

1. Assign the **Key Vault Secrets User** role to your compute resource's Managed Identity (or your Entra ID user locally).
2. Store the four secrets in Key Vault (`db-server`, `db-name`, `db-user`, `db-password`), or override their names via `KV_SECRET_DB_*`.
3. Pass `KEY_VAULT_URL` at runtime:

```bash
docker run -p 3000:3000 -e KEY_VAULT_URL=https://<your-vault-name>.vault.azure.net <your-image>
```

When `DB_AUTH_TYPE=azure-active-directory-default`, only `db-server` and `db-name` are fetched from Key Vault.

### Azure SQL Checklist

- **Firewall rule:** In the Azure Portal, go to your SQL Server → **Security** → **Networking**, and add your client IP address under **Firewall rules** (otherwise connections will be blocked).
- **Database exists:** Ensure the database named in `DB_NAME` already exists in your Azure SQL server.
- **Microsoft Entra ID (optional):** To use passwordless auth instead of SQL login, set `DB_AUTH_TYPE=azure-active-directory-default`, install `@azure/identity`, and sign in with `az login` (or use Managed Identity in Azure). You can leave `DB_USER` and `DB_PASSWORD` blank in that mode.
- **Serverless auto-pause:** If your database pauses when idle, set `DB_CONNECTION_TIMEOUT=60000` so the first request waits while Azure resumes the database.

3. Create tables and seed sample data (run once):

```bash
npm run db:init
```

(Alternatively, set `DB_AUTO_INIT=true` in `.env` to run [db/schema.sql](db/schema.sql) and seed [db/seed.sql](db/seed.sql) automatically on startup when `dbo.categories` is empty.)

4. Start the API server:

```bash
npm start
# or for watch mode:
npm run dev
```

## Database Schema (T-SQL)

- [db/schema.sql](db/schema.sql) — idempotent T-SQL tables and indexes:
  - `dbo.categories`
  - `dbo.products` (metadata, origin, milk source, fat %, net weight, packaging, price, shelf life, storage instructions, ingredients, allergens, dietary flags, FK to `dbo.categories`)
  - `dbo.product_nutrition` (1-to-1 FK to `dbo.products` with serving size, macros, sugars, sodium, cholesterol, calcium, vitamins A/D/B12, potassium, riboflavin)
- [db/seed.sql](db/seed.sql) — 6 dairy categories and 12 dairy products with nutrition facts.

## API Endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/` | API overview and route list |
| `GET` | `/health` | Health check with MSSQL table counts |
| `GET` | `/metrics` | Prometheus metrics endpoint (request counts, latency histogram buckets, p50/p95/p99 quantiles, process metrics) |
| `GET` | `/api/categories` | List all dairy product categories (with `product_count`) |
| `GET` | `/api/categories/:idOrSlug` | Get a specific category by ID or slug |
| `GET` | `/api/categories/:idOrSlug/products` | List products in a category |
| `GET` | `/api/products` | List all dairy products (supports filtering, search, sorting, pagination) |
| `GET` | `/api/products/:idOrSlug` | Get full details (including nutrition, storage, ingredients, allergens, dietary info) for a specific product |

### Query Parameters for `GET /api/products`

- `category` — Category slug or numeric ID (e.g. `?category=cheese`)
- `search` — Search name, brand, or description (e.g. `?search=kefir`)
- `milk_source` — Filter by milk source (e.g. `?milk_source=Goat`)
- `organic` — `true` | `false` | `1` | `0`
- `lactose_free` — `true` | `false` | `1` | `0`
- `sort` — `name` (default), `price_asc`, `price_desc`, `calories_asc`, `calories_desc`, `protein_desc`
- `limit` — Page size `1`–`100` (default `50`)
- `offset` — Pagination offset (default `0`)

## Prometheus Metrics

Scrape `GET /metrics` (`text/plain; version=0.0.4; charset=utf-8`) to collect:

- `http_requests_total` (counter) — labeled by `method`, `route` (normalized, e.g. `/api/products/:idOrSlug`), and `status_code`
- `http_requests_in_flight` (gauge) — active HTTP requests
- `http_request_duration_seconds` (histogram) — cumulative `le` buckets (`0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10, +Inf`), `_sum`, and `_count`
- `http_request_duration_summary_seconds` (summary) — rolling `quantile="0.5"`, `quantile="0.95"`, `quantile="0.99"` over the last 1,024 requests
- `process_uptime_seconds`, `process_resident_memory_bytes`, `nodejs_heap_size_total_bytes`, `nodejs_heap_size_used_bytes`, `nodejs_external_memory_bytes`

Example PromQL queries:

```promql
# Request rate per route
sum(rate(http_requests_total[5m])) by (route, status_code)

# p95 latency
histogram_quantile(0.95, sum(rate(http_request_duration_seconds_bucket[5m])) by (le))

# p99 latency
histogram_quantile(0.99, sum(rate(http_request_duration_seconds_bucket[5m])) by (le))
```

## Testing

```bash
npm test
# or:
node --test
```

The test suite mocks the `mssql` connection pool so it runs without requiring a live SQL Server instance.
