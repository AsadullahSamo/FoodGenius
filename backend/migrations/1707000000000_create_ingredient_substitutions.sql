-- Migration: create ingredient_substitutions table

CREATE TABLE IF NOT EXISTS ingredient_substitutions (
  id TEXT PRIMARY KEY,
  match_pattern TEXT NOT NULL,
  replace_with TEXT NOT NULL,
  region TEXT,
  unit_aware BOOLEAN DEFAULT FALSE,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);
