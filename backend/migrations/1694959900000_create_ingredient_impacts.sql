-- Migration: create ingredient_impacts table
-- Timestamp: 1694959900000

CREATE TABLE IF NOT EXISTS ingredient_impacts (
  id UUID PRIMARY KEY,
  ingredient_name TEXT NOT NULL UNIQUE,
  co2_per_unit NUMERIC NOT NULL,
  unit TEXT DEFAULT 'unit',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);
