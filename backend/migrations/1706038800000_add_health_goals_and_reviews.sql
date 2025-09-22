-- Migration: add users.health_goals and recipe_reviews table
-- Timestamp: 1706038800000

-- users.health_goals JSONB
ALTER TABLE users
  ADD COLUMN IF NOT EXISTS health_goals JSONB;

-- recipe_reviews table
CREATE TABLE IF NOT EXISTS recipe_reviews (
  id UUID PRIMARY KEY,
  recipe_id UUID REFERENCES recipes(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  review TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_recipe_reviews_recipe ON recipe_reviews(recipe_id);
CREATE INDEX IF NOT EXISTS idx_recipe_reviews_user ON recipe_reviews(user_id);
