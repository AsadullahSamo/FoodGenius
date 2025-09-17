-- Seed default ingredient impacts
-- Timestamp: 1694960000000

-- Ensure pgcrypto extension for gen_random_uuid() is available (no-op if already present)
CREATE EXTENSION IF NOT EXISTS pgcrypto;

INSERT INTO ingredient_impacts (id, ingredient_name, co2_per_unit, unit)
VALUES
  (gen_random_uuid(), 'beef', 27.0, 'unit'),
  (gen_random_uuid(), 'lamb', 39.2, 'unit'),
  (gen_random_uuid(), 'pork', 12.1, 'unit'),
  (gen_random_uuid(), 'chicken', 6.9, 'unit'),
  (gen_random_uuid(), 'rice', 2.7, 'kg'),
  (gen_random_uuid(), 'potato', 0.2, 'kg'),
  (gen_random_uuid(), 'tomato', 1.1, 'kg'),
  (gen_random_uuid(), 'lettuce', 0.5, 'kg'),
  (gen_random_uuid(), 'beans', 2.0, 'kg'),
  (gen_random_uuid(), 'milk', 3.2, 'l'),
  (gen_random_uuid(), 'egg', 4.8, 'unit'),
  (gen_random_uuid(), 'fish', 6.1, 'unit')
ON CONFLICT (ingredient_name) DO NOTHING;
