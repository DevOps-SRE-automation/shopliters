-- Microsoft SQL Server (T-SQL) schema for the Dairy Products API
-- Safe to run multiple times (idempotent) and compatible with node-mssql.

IF OBJECT_ID(N'dbo.categories', N'U') IS NULL
BEGIN
  CREATE TABLE dbo.categories (
    id INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    slug NVARCHAR(100) NOT NULL UNIQUE,
    name NVARCHAR(150) NOT NULL UNIQUE,
    description NVARCHAR(500) NOT NULL,
    display_order INT NOT NULL DEFAULT 0,
    created_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
  );
END;

IF OBJECT_ID(N'dbo.products', N'U') IS NULL
BEGIN
  CREATE TABLE dbo.products (
    id INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    sku NVARCHAR(64) NOT NULL UNIQUE,
    slug NVARCHAR(150) NOT NULL UNIQUE,
    name NVARCHAR(200) NOT NULL,
    brand NVARCHAR(150) NOT NULL,
    category_id INT NOT NULL,
    description NVARCHAR(MAX) NOT NULL,
    origin NVARCHAR(150) NOT NULL,
    milk_source NVARCHAR(100) NOT NULL,
    fat_content_percent DECIMAL(5, 2) NOT NULL CHECK (fat_content_percent >= 0 AND fat_content_percent <= 100),
    net_weight_value DECIMAL(10, 2) NOT NULL CHECK (net_weight_value > 0),
    net_weight_unit NVARCHAR(20) NOT NULL,
    packaging NVARCHAR(150) NOT NULL,
    price_usd DECIMAL(10, 2) NOT NULL CHECK (price_usd >= 0),
    shelf_life_days INT NOT NULL CHECK (shelf_life_days > 0),
    storage_temp_c NVARCHAR(50) NOT NULL,
    storage_instructions NVARCHAR(MAX) NOT NULL,
    ingredients NVARCHAR(MAX) NOT NULL,
    allergens_json NVARCHAR(MAX) NOT NULL DEFAULT N'["Milk"]',
    is_organic BIT NOT NULL DEFAULT 0,
    is_lactose_free BIT NOT NULL DEFAULT 0,
    is_pasteurized BIT NOT NULL DEFAULT 1,
    is_vegetarian BIT NOT NULL DEFAULT 1,
    image_url NVARCHAR(500) NULL,
    created_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    CONSTRAINT FK_products_categories FOREIGN KEY (category_id)
      REFERENCES dbo.categories(id) ON DELETE NO ACTION
  );
END;

IF OBJECT_ID(N'dbo.product_nutrition', N'U') IS NULL
BEGIN
  CREATE TABLE dbo.product_nutrition (
    id INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    product_id INT NOT NULL UNIQUE,
    serving_size NVARCHAR(100) NOT NULL,
    servings_per_container DECIMAL(6, 2) NOT NULL CHECK (servings_per_container > 0),
    calories_kcal DECIMAL(8, 2) NOT NULL CHECK (calories_kcal >= 0),
    total_fat_g DECIMAL(8, 2) NOT NULL CHECK (total_fat_g >= 0),
    saturated_fat_g DECIMAL(8, 2) NOT NULL CHECK (saturated_fat_g >= 0),
    trans_fat_g DECIMAL(8, 2) NOT NULL DEFAULT 0 CHECK (trans_fat_g >= 0),
    cholesterol_mg DECIMAL(8, 2) NOT NULL CHECK (cholesterol_mg >= 0),
    sodium_mg DECIMAL(8, 2) NOT NULL CHECK (sodium_mg >= 0),
    total_carbs_g DECIMAL(8, 2) NOT NULL CHECK (total_carbs_g >= 0),
    dietary_fiber_g DECIMAL(8, 2) NOT NULL DEFAULT 0 CHECK (dietary_fiber_g >= 0),
    total_sugars_g DECIMAL(8, 2) NOT NULL CHECK (total_sugars_g >= 0),
    added_sugars_g DECIMAL(8, 2) NOT NULL DEFAULT 0 CHECK (added_sugars_g >= 0),
    protein_g DECIMAL(8, 2) NOT NULL CHECK (protein_g >= 0),
    calcium_mg DECIMAL(8, 2) NOT NULL CHECK (calcium_mg >= 0),
    vitamin_d_mcg DECIMAL(8, 2) NOT NULL DEFAULT 0 CHECK (vitamin_d_mcg >= 0),
    vitamin_a_mcg DECIMAL(8, 2) NOT NULL DEFAULT 0 CHECK (vitamin_a_mcg >= 0),
    potassium_mg DECIMAL(8, 2) NOT NULL DEFAULT 0 CHECK (potassium_mg >= 0),
    riboflavin_mg DECIMAL(8, 2) NOT NULL DEFAULT 0 CHECK (riboflavin_mg >= 0),
    vitamin_b12_mcg DECIMAL(8, 2) NOT NULL DEFAULT 0 CHECK (vitamin_b12_mcg >= 0),
    CONSTRAINT FK_product_nutrition_products FOREIGN KEY (product_id)
      REFERENCES dbo.products(id) ON DELETE CASCADE
  );
END;

IF NOT EXISTS (
  SELECT 1 FROM sys.indexes
  WHERE name = N'idx_products_category_id' AND object_id = OBJECT_ID(N'dbo.products')
)
BEGIN
  CREATE INDEX idx_products_category_id ON dbo.products(category_id);
END;

IF NOT EXISTS (
  SELECT 1 FROM sys.indexes
  WHERE name = N'idx_products_slug' AND object_id = OBJECT_ID(N'dbo.products')
)
BEGIN
  CREATE INDEX idx_products_slug ON dbo.products(slug);
END;

IF NOT EXISTS (
  SELECT 1 FROM sys.indexes
  WHERE name = N'idx_categories_slug' AND object_id = OBJECT_ID(N'dbo.categories')
)
BEGIN
  CREATE INDEX idx_categories_slug ON dbo.categories(slug);
END;
