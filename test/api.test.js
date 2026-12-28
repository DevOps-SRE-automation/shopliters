import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';

const CATEGORIES = [
  { id: 1, slug: 'milk', name: 'Milk', description: 'Fluid milk', display_order: 1 },
  { id: 2, slug: 'cheese', name: 'Cheese', description: 'Specialty cheeses', display_order: 2 },
  { id: 3, slug: 'yogurt', name: 'Yogurt', description: 'Cultured yogurts', display_order: 3 },
];

const PRODUCTS = [
  {
    id: 1,
    sku: 'MLK-001',
    slug: 'organic-whole-milk',
    name: 'Organic Whole Milk',
    brand: 'GreenPasture Farms',
    category_id: 1,
    description: 'Creamy organic whole milk fortified with vitamin D3.',
    origin: 'Vermont, USA',
    milk_source: 'Cow',
    fat_content_percent: 3.25,
    net_weight_value: 1000,
    net_weight_unit: 'ml',
    packaging: 'Recyclable HDPE jug',
    price_usd: 5.49,
    shelf_life_days: 14,
    storage_temp_c: '1-4°C',
    storage_instructions: 'Keep refrigerated.',
    ingredients: 'Organic Grade A whole milk, Vitamin D3.',
    allergens_json: '["Milk"]',
    is_organic: true,
    is_lactose_free: false,
    is_pasteurized: true,
    is_vegetarian: true,
    image_url: '/images/organic-whole-milk.jpg',
    created_at: '2026-01-01T00:00:00.000Z',
    serving_size: '240 ml (1 cup)',
    servings_per_container: 4.2,
    calories_kcal: 150,
    total_fat_g: 8,
    saturated_fat_g: 5,
    trans_fat_g: 0,
    cholesterol_mg: 35,
    sodium_mg: 105,
    total_carbs_g: 12,
    dietary_fiber_g: 0,
    total_sugars_g: 12,
    added_sugars_g: 0,
    protein_g: 8,
    calcium_mg: 300,
    vitamin_d_mcg: 2.5,
    vitamin_a_mcg: 110,
    potassium_mg: 360,
    riboflavin_mg: 0.4,
    vitamin_b12_mcg: 1.1,
  },
  {
    id: 2,
    sku: 'MLK-002',
    slug: 'lactose-free-2-percent-milk',
    name: 'Lactose-Free 2% Reduced Fat Milk',
    brand: 'PureMeadow',
    category_id: 1,
    description: 'Easy-to-digest lactose-free dairy milk.',
    origin: 'Wisconsin, USA',
    milk_source: 'Cow',
    fat_content_percent: 2.0,
    net_weight_value: 1000,
    net_weight_unit: 'ml',
    packaging: 'Carton',
    price_usd: 4.99,
    shelf_life_days: 28,
    storage_temp_c: '1-4°C',
    storage_instructions: 'Keep refrigerated.',
    ingredients: 'Reduced fat milk, lactase enzyme.',
    allergens_json: '["Milk"]',
    is_organic: false,
    is_lactose_free: true,
    is_pasteurized: true,
    is_vegetarian: true,
    image_url: '/images/lactose-free-2-percent-milk.jpg',
    created_at: '2026-01-01T00:00:00.000Z',
    serving_size: '240 ml (1 cup)',
    servings_per_container: 4.2,
    calories_kcal: 120,
    total_fat_g: 5,
    saturated_fat_g: 3,
    trans_fat_g: 0,
    cholesterol_mg: 20,
    sodium_mg: 115,
    total_carbs_g: 12,
    dietary_fiber_g: 0,
    total_sugars_g: 12,
    added_sugars_g: 0,
    protein_g: 8,
    calcium_mg: 290,
    vitamin_d_mcg: 2.5,
    vitamin_a_mcg: 140,
    potassium_mg: 350,
    riboflavin_mg: 0.4,
    vitamin_b12_mcg: 1.2,
  },
  {
    id: 3,
    sku: 'YGT-001',
    slug: 'plain-greek-yogurt',
    name: 'Whole Milk Plain Greek Yogurt',
    brand: 'Olympia Dairy',
    category_id: 3,
    description: 'High-protein triple-strained Greek yogurt.',
    origin: 'California, USA',
    milk_source: 'Goat',
    fat_content_percent: 5.0,
    net_weight_value: 500,
    net_weight_unit: 'g',
    packaging: 'BPA-free tub',
    price_usd: 5.79,
    shelf_life_days: 30,
    storage_temp_c: '1-4°C',
    storage_instructions: 'Keep refrigerated.',
    ingredients: 'Pasteurized goat milk, live active cultures.',
    allergens_json: '["Milk"]',
    is_organic: true,
    is_lactose_free: false,
    is_pasteurized: true,
    is_vegetarian: true,
    image_url: '/images/plain-greek-yogurt.jpg',
    created_at: '2026-01-01T00:00:00.000Z',
    serving_size: '170 g (3/4 cup)',
    servings_per_container: 3,
    calories_kcal: 160,
    total_fat_g: 9,
    saturated_fat_g: 5.5,
    trans_fat_g: 0,
    cholesterol_mg: 25,
    sodium_mg: 65,
    total_carbs_g: 6,
    dietary_fiber_g: 0,
    total_sugars_g: 5,
    added_sugars_g: 0,
    protein_g: 15,
    calcium_mg: 180,
    vitamin_d_mcg: 1.5,
    vitamin_a_mcg: 70,
    potassium_mg: 240,
    riboflavin_mg: 0.35,
    vitamin_b12_mcg: 1.0,
  },
];

function joinProduct(product) {
  const category = CATEGORIES.find((c) => c.id === product.category_id);
  return {
    ...product,
    category_slug: category.slug,
    category_name: category.name,
    category_description: category.description,
  };
}

function createMockMssqlPool() {
  const calls = [];

  return {
    calls,
    request() {
      const params = {};
      return {
        input(name, value) {
          params[name] = value;
          return this;
        },
        async query(sqlText) {
          calls.push({ sqlText, params: { ...params } });

          if (sqlText.includes('AS categories') && sqlText.includes('AS products')) {
            return {
              recordset: [{ categories: CATEGORIES.length, products: PRODUCTS.length }],
            };
          }

          if (sqlText.includes('FROM dbo.categories c')) {
            let rows = CATEGORIES.map((c) => ({
              ...c,
              product_count: PRODUCTS.filter((p) => p.category_id === c.id).length,
            }));

            if (params.categoryId !== undefined) {
              rows = rows.filter((c) => c.id === params.categoryId);
            } else if (params.categorySlug !== undefined) {
              rows = rows.filter((c) => c.slug.toLowerCase() === params.categorySlug.toLowerCase());
            }

            return { recordset: rows };
          }

          if (sqlText.includes('FROM dbo.products p')) {
            let rows = PRODUCTS.map(joinProduct);

            if (params.productId !== undefined) {
              rows = rows.filter((p) => p.id === params.productId);
              return { recordset: rows };
            }
            if (params.productSlug !== undefined) {
              rows = rows.filter((p) => p.slug.toLowerCase() === params.productSlug.toLowerCase());
              return { recordset: rows };
            }

            if (params.categoryId !== undefined) {
              rows = rows.filter((p) => p.category_id === params.categoryId);
            }
            if (params.categorySlug !== undefined) {
              rows = rows.filter((p) => p.category_slug.toLowerCase() === params.categorySlug.toLowerCase());
            }
            if (params.search !== undefined) {
              const needle = params.search.replace(/%/g, '').toLowerCase();
              rows = rows.filter(
                (p) =>
                  p.name.toLowerCase().includes(needle) ||
                  p.brand.toLowerCase().includes(needle) ||
                  p.description.toLowerCase().includes(needle),
              );
            }
            if (params.milkSource !== undefined) {
              rows = rows.filter((p) => p.milk_source.toLowerCase() === params.milkSource.toLowerCase());
            }
            if (params.isOrganic !== undefined) {
              rows = rows.filter((p) => Boolean(p.is_organic) === Boolean(params.isOrganic));
            }
            if (params.isLactoseFree !== undefined) {
              rows = rows.filter((p) => Boolean(p.is_lactose_free) === Boolean(params.isLactoseFree));
            }

            if (sqlText.includes('SELECT COUNT(*) AS total')) {
              return { recordset: [{ total: rows.length }] };
            }

            if (sqlText.includes('ORDER BY n.protein_g DESC')) {
              rows.sort((a, b) => b.protein_g - a.protein_g);
            } else if (sqlText.includes('ORDER BY p.price_usd ASC')) {
              rows.sort((a, b) => a.price_usd - b.price_usd);
            } else {
              rows.sort((a, b) => a.name.localeCompare(b.name));
            }

            const offset = params.offset ?? 0;
            const limit = params.limit ?? 50;
            return { recordset: rows.slice(offset, offset + limit) };
          }

          throw new Error(`Unexpected query in mock pool: ${sqlText}`);
        },
      };
    },
  };
}

describe('Dairy Products API (MSSQL)', () => {
  let pool;
  let server;
  let baseUrl;

  before(async () => {
    pool = createMockMssqlPool();
    server = createApp(pool);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const { port } = server.address();
    baseUrl = `http://127.0.0.1:${port}`;
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  it('GET / returns MSSQL API metadata and endpoints', async () => {
    const res = await fetch(`${baseUrl}/`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.name, 'Dairy Products API');
  });

  it('GET /health reports mssql database counts', async () => {
    const res = await fetch(`${baseUrl}/health`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.status, 'ok');
    assert.equal(body.database, 'mssql');
    assert.equal(body.counts.categories, 3);
    assert.equal(body.counts.products, 3);
  });

  it('GET /api/categories lists all categories with product counts', async () => {
    const res = await fetch(`${baseUrl}/api/categories`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.total, 3);
    assert.equal(body.categories[0].slug, 'milk');
    assert.equal(body.categories[0].product_count, 2);
  });

  it('GET /api/categories/:idOrSlug returns a specific category', async () => {
    const res = await fetch(`${baseUrl}/api/categories/milk`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.category.name, 'Milk');
  });

  it('GET /api/categories/:idOrSlug/products filters products by category', async () => {
    const res = await fetch(`${baseUrl}/api/categories/milk/products`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.category.slug, 'milk');
    assert.equal(body.total, 2);
    assert.ok(body.products.every((p) => p.category.slug === 'milk'));
  });

  it('GET /api/products uses T-SQL OFFSET/FETCH pagination and parameterized filters', async () => {
    const res = await fetch(`${baseUrl}/api/products?organic=true&sort=protein_desc&limit=1&offset=0`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.total, 2);
    assert.equal(body.products.length, 1);
    assert.equal(body.products[0].slug, 'plain-greek-yogurt');

    const lastCall = pool.calls.at(-1);
    assert.match(lastCall.sqlText, /OFFSET @offset ROWS\s+FETCH NEXT @limit ROWS ONLY/);
    assert.equal(lastCall.params.isOrganic, true);
    assert.equal(lastCall.params.limit, 1);
    assert.equal(lastCall.params.offset, 0);
  });

  it('GET /api/products/:idOrSlug returns full nutrition and other product info', async () => {
    const res = await fetch(`${baseUrl}/api/products/plain-greek-yogurt`);
    assert.equal(res.status, 200);
    const { product } = await res.json();

    assert.equal(product.slug, 'plain-greek-yogurt');
    assert.equal(product.nutrition.calories_kcal, 160);
    assert.equal(product.nutrition.protein_g, 15);
    assert.equal(product.nutrition.vitamins_and_minerals.calcium_mg, 180);
    assert.deepEqual(product.allergens, ['Milk']);
    assert.equal(product.storage.temperature_c, '1-4°C');
    assert.equal(product.dietary.is_organic, true);

    const byIdRes = await fetch(`${baseUrl}/api/products/1`);
    assert.equal(byIdRes.status, 200);
    const byId = await byIdRes.json();
    assert.equal(byId.product.slug, 'organic-whole-milk');
  });

  it('returns 404, 400, and 405 appropriately', async () => {
    assert.equal((await fetch(`${baseUrl}/api/products/missing`)).status, 404);
    assert.equal((await fetch(`${baseUrl}/api/categories/missing/products`)).status, 404);
    assert.equal((await fetch(`${baseUrl}/api/products?sort=bad`)).status, 400);
    assert.equal((await fetch(`${baseUrl}/api/products?organic=nope`)).status, 400);
    assert.equal((await fetch(`${baseUrl}/api/products`, { method: 'POST' })).status, 405);
  });

  it('GET /metrics exposes Prometheus counters, histogram buckets, and p95/p99 quantiles', async () => {
    const res = await fetch(`${baseUrl}/metrics`);
    assert.equal(res.status, 200);
    assert.match(res.headers.get('content-type') || '', /^text\/plain; version=0\.0\.4/);

    const text = await res.text();
    assert.match(text, /# TYPE http_requests_total counter/);
    assert.match(text, /# TYPE http_requests_in_flight gauge/);
    assert.match(text, /# TYPE http_request_duration_seconds histogram/);
    assert.match(text, /# TYPE http_request_duration_summary_seconds summary/);

    // Normalized route labels prevent cardinality explosion for dynamic IDs/slugs
    assert.match(
      text,
      /http_requests_total\{method="GET",route="\/api\/products\/:idOrSlug",status_code="200"\} 2/,
    );
    assert.match(
      text,
      /http_requests_total\{method="GET",route="\/api\/products\/:idOrSlug",status_code="404"\} 1/,
    );
    assert.match(
      text,
      /http_requests_total\{method="POST",route="\/api\/products",status_code="405"\} 1/,
    );

    // Histogram buckets and +Inf terminator for PromQL histogram_quantile
    assert.match(
      text,
      /http_request_duration_seconds_bucket\{method="GET",route="\/api\/products",status_code="200",le="0\.05"\} \d+/,
    );
    assert.match(
      text,
      /http_request_duration_seconds_bucket\{method="GET",route="\/api\/products",status_code="200",le="\+Inf"\} \d+/,
    );
    assert.match(
      text,
      /http_request_duration_seconds_count\{method="GET",route="\/api\/products",status_code="200"\} \d+/,
    );

    // Direct rolling p50, p95, p99 summary quantiles
    assert.match(text, /http_request_duration_summary_seconds\{quantile="0\.5"\} \d/);
    assert.match(text, /http_request_duration_summary_seconds\{quantile="0\.95"\} \d/);
    assert.match(text, /http_request_duration_summary_seconds\{quantile="0\.99"\} \d/);

    // Node.js / process runtime metrics
    assert.match(text, /process_resident_memory_bytes \d+/);
    assert.match(text, /nodejs_heap_size_used_bytes \d+/);
  });
});
