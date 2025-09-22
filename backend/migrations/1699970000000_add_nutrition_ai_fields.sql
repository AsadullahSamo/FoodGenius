-- Migration: add fields for Nutrition AI Insights and tracking
-- Timestamp: 1699970000000

-- Ensure pgcrypto extension for gen_random_uuid() is available (no-op if already present)
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Add user profile fields
ALTER TABLE users
  ADD COLUMN IF NOT EXISTS origin_region VARCHAR,
  ADD COLUMN IF NOT EXISTS area_region VARCHAR,
  ADD COLUMN IF NOT EXISTS daily_calorie_target INTEGER,
  ADD COLUMN IF NOT EXISTS profile_completed BOOLEAN DEFAULT false;

-- Add estimated_cost to recipes if missing
ALTER TABLE recipes
  ADD COLUMN IF NOT EXISTS estimated_cost NUMERIC;

-- Add meal_plans aggregation fields
ALTER TABLE meal_plans
  ADD COLUMN IF NOT EXISTS estimated_cost NUMERIC,
  ADD COLUMN IF NOT EXISTS cultural_region_applied VARCHAR;

-- Extend nutrition_tracking with AI fields
ALTER TABLE nutrition_tracking
  ADD COLUMN IF NOT EXISTS ai_calculated_nutrition JSONB,
  ADD COLUMN IF NOT EXISTS sustainability_impact JSONB,
  ADD COLUMN IF NOT EXISTS budget_used NUMERIC,
  ADD COLUMN IF NOT EXISTS source VARCHAR;

-- Index suggestions
CREATE INDEX IF NOT EXISTS idx_users_origin_region ON users(origin_region);
CREATE INDEX IF NOT EXISTS idx_recipes_estimated_cost ON recipes(estimated_cost);
CREATE INDEX IF NOT EXISTS idx_nutrition_tracking_user_date ON nutrition_tracking(user_id, tracking_date);
