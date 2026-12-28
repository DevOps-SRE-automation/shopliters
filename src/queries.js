const SORT_CLAUSES = {
  name: 'p.name ASC',
  price_asc: 'p.price_usd ASC, p.name ASC',
  price_desc: 'p.price_usd DESC, p.name ASC',
  calories_asc: 'n.calories_kcal ASC, p.name ASC',
  calories_desc: 'n.calories_kcal DESC, p.name ASC',
  protein_desc: 'n.protein_g DESC, p.name ASC',
};

function parseAllergens(jsonText) {
  try {
    const parsed = JSON.parse(jsonText);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function toNumber(value) {
  return value === null || value === undefined ? value : Number(value);
}

function formatCategory(row) {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    description: row.description,
    display_order: row.display_order,
    product_count: Number(row.product_count ?? 0),
  };
}

function formatProductSummary(row) {
  return {
    id: row.id,
    sku: row.sku,
    slug: row.slug,
    name: row.name,
    brand: row.brand,
    description: row.description,
    category: {
      id: row.category_id,
      slug: row.category_slug,
      name: row.category_name,
    },
    origin: row.origin,
    milk_source: row.milk_source,
    fat_content_percent: toNumber(row.fat_content_percent),
    net_weight: {
      value: toNumber(row.net_weight_value),
      unit: row.net_weight_unit,
    },
    price_usd: toNumber(row.price_usd),
    dietary: {
      is_organic: Boolean(row.is_organic),
      is_lactose_free: Boolean(row.is_lactose_free),
      is_pasteurized: Boolean(row.is_pasteurized),
      is_vegetarian: Boolean(row.is_vegetarian),
    },
    nutrition_summary: {
      serving_size: row.serving_size,
      calories_kcal: toNumber(row.calories_kcal),
      total_fat_g: toNumber(row.total_fat_g),
      protein_g: toNumber(row.protein_g),
      calcium_mg: toNumber(row.calcium_mg),
    },
    image_url: row.image_url,
  };
}

function formatProductDetail(row) {
  return {
    id: row.id,
    sku: row.sku,
    slug: row.slug,
    name: row.name,
    brand: row.brand,
    description: row.description,
    category: {
      id: row.category_id,
      slug: row.category_slug,
      name: row.category_name,
      description: row.category_description,
    },
    origin: row.origin,
    milk_source: row.milk_source,
    fat_content_percent: toNumber(row.fat_content_percent),
    net_weight: {
      value: toNumber(row.net_weight_value),
      unit: row.net_weight_unit,
    },
    packaging: row.packaging,
    price_usd: toNumber(row.price_usd),
    shelf_life_days: row.shelf_life_days,
    storage: {
      temperature_c: row.storage_temp_c,
      instructions: row.storage_instructions,
    },
    ingredients: row.ingredients,
    allergens: parseAllergens(row.allergens_json),
    dietary: {
      is_organic: Boolean(row.is_organic),
      is_lactose_free: Boolean(row.is_lactose_free),
      is_pasteurized: Boolean(row.is_pasteurized),
      is_vegetarian: Boolean(row.is_vegetarian),
    },
    nutrition: {
      serving_size: row.serving_size,
      servings_per_container: toNumber(row.servings_per_container),
      calories_kcal: toNumber(row.calories_kcal),
      total_fat_g: toNumber(row.total_fat_g),
      saturated_fat_g: toNumber(row.saturated_fat_g),
      trans_fat_g: toNumber(row.trans_fat_g),
      cholesterol_mg: toNumber(row.cholesterol_mg),
      sodium_mg: toNumber(row.sodium_mg),
      total_carbs_g: toNumber(row.total_carbs_g),
      dietary_fiber_g: toNumber(row.dietary_fiber_g),
      total_sugars_g: toNumber(row.total_sugars_g),
      added_sugars_g: toNumber(row.added_sugars_g),
      protein_g: toNumber(row.protein_g),
      vitamins_and_minerals: {
        calcium_mg: toNumber(row.calcium_mg),
        vitamin_d_mcg: toNumber(row.vitamin_d_mcg),
        vitamin_a_mcg: toNumber(row.vitamin_a_mcg),
        potassium_mg: toNumber(row.potassium_mg),
        riboflavin_mg: toNumber(row.riboflavin_mg),
        vitamin_b12_mcg: toNumber(row.vitamin_b12_mcg),
      },
    },
    image_url: row.image_url,
    created_at: row.created_at,
  };
}

function isNumericId(value) {
  return /^\d+$/.test(String(value));
}

export async function getHealthCounts(pool) {
  const result = await pool.request().query(`
    SELECT
      (SELECT COUNT(*) FROM dbo.categories) AS categories,
      (SELECT COUNT(*) FROM dbo.products) AS products
  `);
  const row = result.recordset[0] || { categories: 0, products: 0 };
  return {
    categories: Number(row.categories),
    products: Number(row.products),
  };
}

export async function listCategories(pool) {
  const result = await pool.request().query(`
    SELECT
      c.id,
      c.slug,
      c.name,
      c.description,
      c.display_order,
      COUNT(p.id) AS product_count
    FROM dbo.categories c
    LEFT JOIN dbo.products p ON p.category_id = c.id
    GROUP BY c.id, c.slug, c.name, c.description, c.display_order
    ORDER BY c.display_order ASC, c.name ASC
  `);

  return result.recordset.map(formatCategory);
}

export async function getCategoryByIdOrSlug(pool, idOrSlug) {
  const request = pool.request();
  let whereClause;

  if (isNumericId(idOrSlug)) {
    whereClause = 'c.id = @categoryId';
    request.input('categoryId', Number(idOrSlug));
  } else {
    whereClause = 'LOWER(c.slug) = LOWER(@categorySlug)';
    request.input('categorySlug', String(idOrSlug));
  }

  const result = await request.query(`
    SELECT
      c.id,
      c.slug,
      c.name,
      c.description,
      c.display_order,
      COUNT(p.id) AS product_count
    FROM dbo.categories c
    LEFT JOIN dbo.products p ON p.category_id = c.id
    WHERE ${whereClause}
    GROUP BY c.id, c.slug, c.name, c.description, c.display_order
  `);

  const row = result.recordset[0];
  return row ? formatCategory(row) : null;
}

function bindProductFilters(request, filters) {
  const conditions = [];

  if (filters.category !== undefined && filters.category !== '') {
    if (isNumericId(filters.category)) {
      conditions.push('c.id = @categoryId');
      request.input('categoryId', Number(filters.category));
    } else {
      conditions.push('LOWER(c.slug) = LOWER(@categorySlug)');
      request.input('categorySlug', filters.category);
    }
  }

  if (filters.search) {
    conditions.push(
      '(LOWER(p.name) LIKE LOWER(@search) OR LOWER(p.brand) LIKE LOWER(@search) OR LOWER(p.description) LIKE LOWER(@search))',
    );
    request.input('search', `%${filters.search}%`);
  }

  if (filters.milkSource) {
    conditions.push('LOWER(p.milk_source) = LOWER(@milkSource)');
    request.input('milkSource', filters.milkSource);
  }

  if (typeof filters.organic === 'boolean') {
    conditions.push('p.is_organic = @isOrganic');
    request.input('isOrganic', filters.organic);
  }

  if (typeof filters.lactoseFree === 'boolean') {
    conditions.push('p.is_lactose_free = @isLactoseFree');
    request.input('isLactoseFree', filters.lactoseFree);
  }

  return conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
}

export async function listProducts(pool, filters = {}) {
  const orderBy = SORT_CLAUSES[filters.sort] || SORT_CLAUSES.name;
  const limit = filters.limit ?? 50;
  const offset = filters.offset ?? 0;

  const countRequest = pool.request();
  const countWhereSql = bindProductFilters(countRequest, filters);
  const countResult = await countRequest.query(`
    SELECT COUNT(*) AS total
    FROM dbo.products p
    INNER JOIN dbo.categories c ON c.id = p.category_id
    INNER JOIN dbo.product_nutrition n ON n.product_id = p.id
    ${countWhereSql}
  `);

  const dataRequest = pool.request();
  const dataWhereSql = bindProductFilters(dataRequest, filters);
  dataRequest.input('offset', offset);
  dataRequest.input('limit', limit);

  const dataResult = await dataRequest.query(`
    SELECT
      p.id,
      p.sku,
      p.slug,
      p.name,
      p.brand,
      p.description,
      p.category_id,
      c.slug AS category_slug,
      c.name AS category_name,
      p.origin,
      p.milk_source,
      p.fat_content_percent,
      p.net_weight_value,
      p.net_weight_unit,
      p.price_usd,
      p.is_organic,
      p.is_lactose_free,
      p.is_pasteurized,
      p.is_vegetarian,
      p.image_url,
      n.serving_size,
      n.calories_kcal,
      n.total_fat_g,
      n.protein_g,
      n.calcium_mg
    FROM dbo.products p
    INNER JOIN dbo.categories c ON c.id = p.category_id
    INNER JOIN dbo.product_nutrition n ON n.product_id = p.id
    ${dataWhereSql}
    ORDER BY ${orderBy}
    OFFSET @offset ROWS
    FETCH NEXT @limit ROWS ONLY
  `);

  return {
    total: Number(countResult.recordset[0]?.total ?? 0),
    limit,
    offset,
    products: dataResult.recordset.map(formatProductSummary),
  };
}

export async function getProductByIdOrSlug(pool, idOrSlug) {
  const request = pool.request();
  let whereClause;

  if (isNumericId(idOrSlug)) {
    whereClause = 'p.id = @productId';
    request.input('productId', Number(idOrSlug));
  } else {
    whereClause = 'LOWER(p.slug) = LOWER(@productSlug)';
    request.input('productSlug', String(idOrSlug));
  }

  const result = await request.query(`
    SELECT
      p.*,
      c.slug AS category_slug,
      c.name AS category_name,
      c.description AS category_description,
      n.serving_size,
      n.servings_per_container,
      n.calories_kcal,
      n.total_fat_g,
      n.saturated_fat_g,
      n.trans_fat_g,
      n.cholesterol_mg,
      n.sodium_mg,
      n.total_carbs_g,
      n.dietary_fiber_g,
      n.total_sugars_g,
      n.added_sugars_g,
      n.protein_g,
      n.calcium_mg,
      n.vitamin_d_mcg,
      n.vitamin_a_mcg,
      n.potassium_mg,
      n.riboflavin_mg,
      n.vitamin_b12_mcg
    FROM dbo.products p
    INNER JOIN dbo.categories c ON c.id = p.category_id
    INNER JOIN dbo.product_nutrition n ON n.product_id = p.id
    WHERE ${whereClause}
  `);

  const row = result.recordset[0];
  return row ? formatProductDetail(row) : null;
}

export const SUPPORTED_SORTS = Object.keys(SORT_CLAUSES);
