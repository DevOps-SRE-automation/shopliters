-- Microsoft SQL Server (T-SQL) seed data for the Dairy Products API

INSERT INTO dbo.categories (slug, name, description, display_order) VALUES
  (N'milk', N'Milk', N'Fresh whole, reduced-fat, and lactose-free fluid milk.', 1),
  (N'cheese', N'Cheese', N'Aged, soft, fresh, and specialty cheeses crafted from cow, goat, and buffalo milk.', 2),
  (N'yogurt', N'Yogurt', N'Strained Greek and traditional cultured yogurts rich in live active cultures.', 3),
  (N'butter', N'Butter', N'Salted, unsalted, and European-style cultured dairy butters.', 4),
  (N'cream', N'Cream', N'Rich whipping and cultured sour creams for cooking, baking, and topping.', 5),
  (N'fermented-drinks', N'Fermented Drinks', N'Probiotic kefir and tangy cultured dairy beverages.', 6);

INSERT INTO dbo.products (
  sku, slug, name, brand, category_id, description, origin, milk_source,
  fat_content_percent, net_weight_value, net_weight_unit, packaging, price_usd,
  shelf_life_days, storage_temp_c, storage_instructions, ingredients,
  allergens_json, is_organic, is_lactose_free, is_pasteurized, is_vegetarian, image_url
) VALUES
  (
    N'MLK-001', N'organic-whole-milk', N'Organic Whole Milk', N'GreenPasture Farms',
    (SELECT id FROM dbo.categories WHERE slug = N'milk'),
    N'Creamy, non-homogenized-style organic whole milk sourced from pasture-raised cows and fortified with vitamin D3.',
    N'Vermont, USA', N'Cow', 3.25, 1000, N'ml', N'Recyclable HDPE jug', 5.49,
    14, N'1-4°C', N'Keep refrigerated at all times. Shake gently before pouring and consume within 7 days of opening.',
    N'Organic Grade A whole milk, Vitamin D3.',
    N'["Milk"]', 1, 0, 1, 1, N'/images/organic-whole-milk.jpg'
  ),
  (
    N'MLK-002', N'lactose-free-2-percent-milk', N'Lactose-Free 2% Reduced Fat Milk', N'PureMeadow',
    (SELECT id FROM dbo.categories WHERE slug = N'milk'),
    N'Real reduced-fat dairy milk treated with lactase enzyme so it is easy to digest with the same classic milk flavor.',
    N'Wisconsin, USA', N'Cow', 2.0, 1000, N'ml', N'Aseptic gable-top carton', 4.99,
    28, N'1-4°C', N'Keep refrigerated. Once opened, keep tightly sealed and consume within 7-10 days.',
    N'Reduced fat milk, lactase enzyme, Vitamin A palmitate, Vitamin D3.',
    N'["Milk"]', 0, 1, 1, 1, N'/images/lactose-free-2-percent-milk.jpg'
  ),
  (
    N'CHS-001', N'aged-sharp-cheddar', N'18-Month Aged Sharp Cheddar', N'CedarValley Creamery',
    (SELECT id FROM dbo.categories WHERE slug = N'cheese'),
    N'Cave-aged sharp cheddar with a crumbly crystalline texture and bold, nutty tang.',
    N'Somerset, UK', N'Cow', 33.0, 226, N'g', N'Waxed parchment wrap', 7.25,
    120, N'2-6°C', N'Keep wrapped tightly in cheese paper or parchment inside a sealed container in the fridge.',
    N'Pasteurized cow milk, sea salt, vegetarian microbial rennet, cheese cultures.',
    N'["Milk"]', 0, 0, 1, 1, N'/images/aged-sharp-cheddar.jpg'
  ),
  (
    N'CHS-002', N'fresh-mozzarella-di-bufala', N'Fresh Mozzarella di Bufala', N'Campania Caseificio',
    (SELECT id FROM dbo.categories WHERE slug = N'cheese'),
    N'Soft, porcelain-white fresh mozzarella made from rich water buffalo milk, packed in light brine.',
    N'Campania, Italy', N'Water Buffalo', 22.0, 200, N'g', N'Brine-filled tub', 8.50,
    21, N'2-5°C', N'Store submerged in its whey brine while refrigerated. Consume within 2 days after opening.',
    N'Pasteurized water buffalo milk, whey, sea salt, animal rennet.',
    N'["Milk"]', 0, 0, 1, 0, N'/images/fresh-mozzarella-di-bufala.jpg'
  ),
  (
    N'YGT-001', N'plain-greek-yogurt', N'Whole Milk Plain Greek Yogurt', N'Olympia Dairy',
    (SELECT id FROM dbo.categories WHERE slug = N'yogurt'),
    N'Triple-strained thick Greek yogurt with high protein and five live probiotic culture strains.',
    N'California, USA', N'Cow', 5.0, 500, N'g', N'BPA-free plastic tub', 5.79,
    30, N'1-4°C', N'Keep refrigerated. Stir before serving if natural whey separates on top.',
    N'Grade A pasteurized whole milk, live active cultures (S. thermophilus, L. bulgaricus, L. acidophilus, Bifidus, L. casei).',
    N'["Milk"]', 0, 0, 1, 1, N'/images/plain-greek-yogurt.jpg'
  ),
  (
    N'YGT-002', N'low-fat-vanilla-yogurt', N'Organic Low-Fat Vanilla Yogurt', N'Sunbeam Creamery',
    (SELECT id FROM dbo.categories WHERE slug = N'yogurt'),
    N'Smooth, lightly sweetened cultured yogurt infused with real Madagascar bourbon vanilla bean.',
    N'Oregon, USA', N'Cow', 1.5, 450, N'g', N'Recyclable PP cup', 4.49,
    28, N'1-4°C', N'Keep refrigerated below 4°C. Keep lid tightly closed after opening.',
    N'Organic cultured pasteurized Grade A low-fat milk, organic cane sugar, organic vanilla extract, organic vanilla bean specks, live active cultures.',
    N'["Milk"]', 1, 0, 1, 1, N'/images/low-fat-vanilla-yogurt.jpg'
  ),
  (
    N'BTR-001', N'cultured-unsalted-butter', N'European-Style Cultured Unsalted Butter', N'Lindenhof Dairy',
    (SELECT id FROM dbo.categories WHERE slug = N'butter'),
    N'Slow-cultured sweet cream butter churned to 82% butterfat for flaky pastries and rich spreads.',
    N'Normandy, France', N'Cow', 82.0, 250, N'g', N'Foil-wrapped block', 6.49,
    90, N'1-5°C', N'Refrigerate for long-term storage or freeze up to 6 months. Soften at room temperature briefly before baking.',
    N'Pasteurized cream, live lactic cultures.',
    N'["Milk"]', 0, 0, 1, 1, N'/images/cultured-unsalted-butter.jpg'
  ),
  (
    N'BTR-002', N'grass-fed-salted-butter', N'Grass-Fed Sea Salted Butter', N'Emerald Isle Creamery',
    (SELECT id FROM dbo.categories WHERE slug = N'butter'),
    N'Golden butter made from grass-fed milk and lightly finished with flaky sea salt.',
    N'County Cork, Ireland', N'Cow', 80.0, 227, N'g', N'Foil-wrapped block', 5.29,
    90, N'1-5°C', N'Keep refrigerated wrapped in original foil to prevent absorbing refrigerator odors.',
    N'Pasteurized cream, sea salt.',
    N'["Milk"]', 0, 0, 1, 1, N'/images/grass-fed-salted-butter.jpg'
  ),
  (
    N'CRM-001', N'heavy-whipping-cream', N'Heavy Whipping Cream', N'GreenPasture Farms',
    (SELECT id FROM dbo.categories WHERE slug = N'cream'),
    N'Ultra-rich 36% milkfat cream that whips into glossy peaks for desserts, soups, and sauces.',
    N'Vermont, USA', N'Cow', 36.0, 473, N'ml', N'Gable-top carton', 4.79,
    35, N'1-4°C', N'Keep chilled until ready to whip. Do not freeze.',
    N'Pasteurized heavy cream, milk.',
    N'["Milk"]', 1, 0, 1, 1, N'/images/heavy-whipping-cream.jpg'
  ),
  (
    N'CRM-002', N'classic-sour-cream', N'Classic Cultured Sour Cream', N'PureMeadow',
    (SELECT id FROM dbo.categories WHERE slug = N'cream'),
    N'Velvety cultured sour cream made with just cream and cultures—no gums or stabilizers.',
    N'Minnesota, USA', N'Cow', 18.0, 454, N'g', N'Resealable tub', 3.49,
    40, N'1-4°C', N'Keep refrigerated. Reseal lid tightly and use within 14 days of opening.',
    N'Cultured pasteurized cream, enzymes.',
    N'["Milk"]', 0, 0, 1, 1, N'/images/classic-sour-cream.jpg'
  ),
  (
    N'FRM-001', N'plain-whole-milk-kefir', N'Plain Whole Milk Kefir', N'Boreal Ferments',
    (SELECT id FROM dbo.categories WHERE slug = N'fermented-drinks'),
    N'Effervescent, tangy fermented milk drink cultured with 12 live probiotic strains and 99% lactose-free.',
    N'Illinois, USA', N'Cow', 3.25, 946, N'ml', N'PET bottle with screw cap', 5.99,
    45, N'1-4°C', N'Shake well before drinking. Keep refrigerated at all times.',
    N'Pasteurized cultured Grade A whole milk, 12 live and active probiotic cultures, Vitamin D3.',
    N'["Milk"]', 0, 1, 1, 1, N'/images/plain-whole-milk-kefir.jpg'
  ),
  (
    N'FRM-002', N'goat-milk-kefir', N'Organic Goat Milk Kefir', N'Highland Herd',
    (SELECT id FROM dbo.categories WHERE slug = N'fermented-drinks'),
    N'Gentle, slightly tart probiotic kefir crafted from organic pasture-raised goat milk.',
    N'Colorado, USA', N'Goat', 3.5, 500, N'ml', N'Glass bottle', 6.89,
    30, N'1-4°C', N'Shake gently before pouring. Keep chilled and consume within 5 days of opening.',
    N'Organic pasteurized whole goat milk, live kefir cultures (L. lactis, L. casei, L. acidophilus, L. plantarum, B. longum).',
    N'["Milk"]', 1, 0, 1, 1, N'/images/goat-milk-kefir.jpg'
  );

INSERT INTO dbo.product_nutrition (
  product_id, serving_size, servings_per_container, calories_kcal,
  total_fat_g, saturated_fat_g, trans_fat_g, cholesterol_mg, sodium_mg,
  total_carbs_g, dietary_fiber_g, total_sugars_g, added_sugars_g,
  protein_g, calcium_mg, vitamin_d_mcg, vitamin_a_mcg, potassium_mg,
  riboflavin_mg, vitamin_b12_mcg
) VALUES
  ((SELECT id FROM dbo.products WHERE sku = N'MLK-001'), N'240 ml (1 cup)', 4.2, 150, 8.0, 5.0, 0, 35, 105, 12.0, 0, 12.0, 0, 8.0, 300, 2.5, 110, 360, 0.4, 1.1),
  ((SELECT id FROM dbo.products WHERE sku = N'MLK-002'), N'240 ml (1 cup)', 4.2, 120, 5.0, 3.0, 0, 20, 115, 12.0, 0, 12.0, 0, 8.0, 290, 2.5, 140, 350, 0.4, 1.2),
  ((SELECT id FROM dbo.products WHERE sku = N'CHS-001'), N'28 g (1 oz)', 8, 115, 9.5, 5.5, 0, 30, 180, 0.4, 0, 0.1, 0, 7.0, 200, 0.2, 75, 22, 0.1, 0.2),
  ((SELECT id FROM dbo.products WHERE sku = N'CHS-002'), N'28 g (1 oz)', 7, 80, 6.0, 4.0, 0, 20, 110, 0.8, 0, 0.3, 0, 5.0, 140, 0.1, 60, 25, 0.08, 0.3),
  ((SELECT id FROM dbo.products WHERE sku = N'YGT-001'), N'170 g (3/4 cup)', 3, 160, 9.0, 5.5, 0, 25, 65, 6.0, 0, 5.0, 0, 15.0, 180, 1.5, 70, 240, 0.35, 1.0),
  ((SELECT id FROM dbo.products WHERE sku = N'YGT-002'), N'150 g (2/3 cup)', 3, 130, 2.0, 1.3, 0, 10, 80, 21.0, 0, 19.0, 11.0, 7.0, 220, 1.2, 55, 280, 0.3, 0.8),
  ((SELECT id FROM dbo.products WHERE sku = N'BTR-001'), N'14 g (1 tbsp)', 18, 100, 11.5, 7.0, 0.4, 30, 2, 0.1, 0, 0.1, 0, 0.1, 3, 0.1, 95, 3, 0.01, 0.02),
  ((SELECT id FROM dbo.products WHERE sku = N'BTR-002'), N'14 g (1 tbsp)', 16, 100, 11.0, 7.0, 0.4, 30, 90, 0.0, 0, 0.0, 0, 0.1, 3, 0.1, 98, 4, 0.01, 0.02),
  ((SELECT id FROM dbo.products WHERE sku = N'CRM-001'), N'15 ml (1 tbsp)', 31.5, 50, 5.0, 3.5, 0, 20, 5, 0.4, 0, 0.4, 0, 0.4, 10, 0.1, 60, 11, 0.02, 0.03),
  ((SELECT id FROM dbo.products WHERE sku = N'CRM-002'), N'30 g (2 tbsp)', 15, 60, 5.5, 3.5, 0, 20, 15, 1.5, 0, 1.0, 0, 1.0, 35, 0.1, 55, 45, 0.04, 0.1),
  ((SELECT id FROM dbo.products WHERE sku = N'FRM-001'), N'240 ml (1 cup)', 4, 160, 8.0, 5.0, 0, 30, 120, 12.0, 0, 11.0, 0, 10.0, 310, 2.5, 105, 380, 0.45, 1.1),
  ((SELECT id FROM dbo.products WHERE sku = N'FRM-002'), N'240 ml (1 cup)', 2.1, 145, 8.5, 5.5, 0, 25, 110, 10.0, 0, 9.0, 0, 8.5, 325, 0.4, 90, 420, 0.35, 0.6);
