-- Migration: add missing SRS fields for users and meal_plans
-- Timestamp: 1706035200000

-- Add weight/height/age/gender to users for AI context
ALTER TABLE users
  ADD COLUMN IF NOT EXISTS weight NUMERIC,
  ADD COLUMN IF NOT EXISTS height NUMERIC,
  ADD COLUMN IF NOT EXISTS age INTEGER,
  ADD COLUMN IF NOT EXISTS gender TEXT;

-- Add budget_allocated to meal_plans per SRS
ALTER TABLE meal_plans
  ADD COLUMN IF NOT EXISTS budget_allocated NUMERIC;
