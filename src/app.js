import { createServer } from 'node:http';
import {
  SUPPORTED_SORTS,
  getCategoryByIdOrSlug,
  getHealthCounts,
  getProductByIdOrSlug,
  listCategories,
  listProducts,
} from './queries.js';
import {
  PROMETHEUS_CONTENT_TYPE,
  createMetricsRegistry,
  normalizeRoute,
} from './metrics.js';

function sendJson(res, statusCode, payload, extraHeaders = {}) {
  const body = JSON.stringify(payload, null, 2);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Content-Length': Buffer.byteLength(body),
    ...extraHeaders,
  });
  res.end(body);
}

function parseBooleanQuery(value, name) {
  if (value === null || value === '') return undefined;
  const normalized = value.toLowerCase();
  if (normalized === 'true' || normalized === '1') return true;
  if (normalized === 'false' || normalized === '0') return false;
  throw new Error(`Invalid boolean value for "${name}". Expected true, false, 1, or 0.`);
}

function parsePositiveInt(value, name, { defaultValue, min = 0, max = 100 }) {
  if (value === null || value === '') return defaultValue;
  if (!/^\d+$/.test(value)) {
    throw new Error(`Invalid integer value for "${name}".`);
  }
  const parsed = Number.parseInt(value, 10);
  if (parsed < min || parsed > max) {
    throw new Error(`"${name}" must be between ${min} and ${max}.`);
  }
  return parsed;
}

function parseProductFilters(searchParams) {
  const sort = searchParams.get('sort') || 'name';
  if (!SUPPORTED_SORTS.includes(sort)) {
    throw new Error(`Invalid "sort" value. Allowed values: ${SUPPORTED_SORTS.join(', ')}.`);
  }

  return {
    category: searchParams.get('category')?.trim() || undefined,
    search: searchParams.get('search')?.trim() || undefined,
    milkSource: searchParams.get('milk_source')?.trim() || undefined,
    organic: parseBooleanQuery(searchParams.get('organic'), 'organic'),
    lactoseFree: parseBooleanQuery(searchParams.get('lactose_free'), 'lactose_free'),
    sort,
    limit: parsePositiveInt(searchParams.get('limit'), 'limit', {
      defaultValue: 50,
      min: 1,
      max: 100,
    }),
    offset: parsePositiveInt(searchParams.get('offset'), 'offset', {
      defaultValue: 0,
      min: 0,
      max: 10000,
    }),
  };
}

function safeDecode(segment) {
  try {
    return decodeURIComponent(segment);
  } catch {
    return null;
  }
}

export function createApp(pool, { metrics = createMetricsRegistry() } = {}) {
  return createServer(async (req, res) => {
    const startTime = process.hrtime.bigint();
    let routeLabel = 'unmatched';
    let recorded = false;

    metrics.beginRequest();

    const recordOnce = () => {
      if (recorded) return;
      recorded = true;
      const durationSeconds = Number(process.hrtime.bigint() - startTime) / 1e9;
      metrics.recordRequest({
        method: req.method,
        route: routeLabel,
        statusCode: res.statusCode,
        durationSeconds,
      });
    };

    res.on('finish', recordOnce);
    res.on('close', recordOnce);

    try {
      if (req.method === 'OPTIONS') {
        routeLabel = 'options';
        res.writeHead(204, {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type',
        });
        res.end();
        return;
      }

      const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
      const pathname = url.pathname.length > 1 ? url.pathname.replace(/\/+$/, '') : url.pathname;
      routeLabel = normalizeRoute(pathname);

      const isKnownRoute =
        pathname === '/' ||
        pathname === '/health' ||
        pathname === '/metrics' ||
        pathname === '/api/categories' ||
        /^\/api\/categories\/[^/]+$/.test(pathname) ||
        /^\/api\/categories\/[^/]+\/products$/.test(pathname) ||
        pathname === '/api/products' ||
        /^\/api\/products\/[^/]+$/.test(pathname);

      if (!isKnownRoute) {
        sendJson(res, 404, { error: 'Route not found', path: pathname });
        return;
      }

      if (req.method !== 'GET') {
        sendJson(
          res,
          405,
          { error: `Method ${req.method} not allowed. Use GET.` },
          { Allow: 'GET, OPTIONS' },
        );
        return;
      }

      if (pathname === '/') {
        sendJson(res, 200, {
          name: 'Dairy Products API',
          version: '1.0.0',
          description: 'REST API for dairy products, categories, and detailed nutrition facts',
          endpoints: {
            health: 'GET /health',
            metrics: 'GET /metrics',
            list_categories: 'GET /api/categories',
            get_category: 'GET /api/categories/:idOrSlug',
            list_category_products: 'GET /api/categories/:idOrSlug/products',
            list_products: 'GET /api/products',
            get_product: 'GET /api/products/:idOrSlug',
          },
          product_query_params: {
            category: 'Filter by category slug or id (e.g. ?category=cheese)',
            search: 'Search product name, brand, or description (e.g. ?search=greek)',
            milk_source: 'Filter by milk source (e.g. ?milk_source=Goat)',
            organic: 'Filter organic products (?organic=true|false)',
            lactose_free: 'Filter lactose-free products (?lactose_free=true|false)',
            sort: SUPPORTED_SORTS,
            limit: 'Page size (1-100, default 50)',
            offset: 'Pagination offset (default 0)',
          },
        });
        return;
      }

      if (pathname === '/health') {
        const counts = await getHealthCounts(pool);
        sendJson(res, 200, { status: 'ok', database: 'mssql', counts });
        return;
      }

      if (pathname === '/metrics') {
        const body = metrics.render();
        res.writeHead(200, {
          'Content-Type': PROMETHEUS_CONTENT_TYPE,
          'Cache-Control': 'no-store',
          'Content-Length': Buffer.byteLength(body),
        });
        res.end(body);
        return;
      }

      if (pathname === '/api/categories') {
        const categories = await listCategories(pool);
        sendJson(res, 200, { total: categories.length, categories });
        return;
      }

      const categoryProductsMatch = pathname.match(/^\/api\/categories\/([^/]+)\/products$/);
      if (categoryProductsMatch) {
        const idOrSlug = safeDecode(categoryProductsMatch[1]);
        if (!idOrSlug) {
          sendJson(res, 400, { error: 'Malformed category identifier.' });
          return;
        }
        const category = await getCategoryByIdOrSlug(pool, idOrSlug);
        if (!category) {
          sendJson(res, 404, { error: 'Category not found', identifier: idOrSlug });
          return;
        }
        let filters;
        try {
          filters = parseProductFilters(url.searchParams);
        } catch (err) {
          sendJson(res, 400, { error: err.message });
          return;
        }
        const result = await listProducts(pool, { ...filters, category: String(category.id) });
        sendJson(res, 200, { category, ...result });
        return;
      }

      const categoryMatch = pathname.match(/^\/api\/categories\/([^/]+)$/);
      if (categoryMatch) {
        const idOrSlug = safeDecode(categoryMatch[1]);
        if (!idOrSlug) {
          sendJson(res, 400, { error: 'Malformed category identifier.' });
          return;
        }
        const category = await getCategoryByIdOrSlug(pool, idOrSlug);
        if (!category) {
          sendJson(res, 404, { error: 'Category not found', identifier: idOrSlug });
          return;
        }
        sendJson(res, 200, { category });
        return;
      }

      if (pathname === '/api/products') {
        let filters;
        try {
          filters = parseProductFilters(url.searchParams);
        } catch (err) {
          sendJson(res, 400, { error: err.message });
          return;
        }
        const result = await listProducts(pool, filters);
        sendJson(res, 200, result);
        return;
      }

      const productMatch = pathname.match(/^\/api\/products\/([^/]+)$/);
      if (productMatch) {
        const idOrSlug = safeDecode(productMatch[1]);
        if (!idOrSlug) {
          sendJson(res, 400, { error: 'Malformed product identifier.' });
          return;
        }
        const product = await getProductByIdOrSlug(pool, idOrSlug);
        if (!product) {
          sendJson(res, 404, { error: 'Product not found', identifier: idOrSlug });
          return;
        }
        sendJson(res, 200, { product });
      }
    } catch (err) {
      console.error('Unhandled request error:', err);
      if (!res.headersSent) {
        sendJson(res, 500, { error: 'Internal server error' });
      } else {
        res.end();
      }
    }
  });
}
