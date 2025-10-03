-- Migration: Create enhanced recipe_reviews table for Community-driven Food Culture
-- Timestamp: 1759180000000 
-- Feature: Community-driven Food Culture

-- Enhance existing recipe_reviews table with community features

-- First, add missing constraints and modify existing columns
ALTER TABLE recipe_reviews ALTER COLUMN user_id SET NOT NULL;
ALTER TABLE recipe_reviews ALTER COLUMN recipe_id SET NOT NULL;

-- Add constraints if they don't exist
DO $$ 
BEGIN 
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'check_rating_range') THEN
    ALTER TABLE recipe_reviews ADD CONSTRAINT check_rating_range CHECK (rating >= 1 AND rating <= 5);
  END IF;
END $$;

-- Rename 'review' column to 'comment' for consistency (only if it exists)
DO $$ 
BEGIN 
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'recipe_reviews' AND column_name = 'review') THEN
    ALTER TABLE recipe_reviews RENAME COLUMN review TO comment;
  END IF;
END $$;

-- Add comment length constraint
DO $$ 
BEGIN 
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'check_comment_length') THEN
    ALTER TABLE recipe_reviews ADD CONSTRAINT check_comment_length CHECK (LENGTH(comment) <= 500);
  END IF;
END $$;

-- Add new community feature columns (only if they don't exist)
ALTER TABLE recipe_reviews ADD COLUMN IF NOT EXISTS helpfulness_votes INTEGER NOT NULL DEFAULT 0;
ALTER TABLE recipe_reviews ADD COLUMN IF NOT EXISTS is_moderated BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE recipe_reviews ADD COLUMN IF NOT EXISTS moderation_reason TEXT;
ALTER TABLE recipe_reviews ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL;

-- Add unique constraint for one review per user per recipe
DO $$ 
BEGIN 
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'unique_user_recipe_review') THEN
    ALTER TABLE recipe_reviews ADD CONSTRAINT unique_user_recipe_review UNIQUE(user_id, recipe_id);
  END IF;
END $$;

-- Add foreign key constraints (they should already exist but let's ensure they're correct)
ALTER TABLE recipe_reviews DROP CONSTRAINT IF EXISTS recipe_reviews_user_id_fkey;
ALTER TABLE recipe_reviews DROP CONSTRAINT IF EXISTS recipe_reviews_recipe_id_fkey;
ALTER TABLE recipe_reviews ADD CONSTRAINT recipe_reviews_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;
ALTER TABLE recipe_reviews ADD CONSTRAINT recipe_reviews_recipe_id_fkey FOREIGN KEY (recipe_id) REFERENCES recipes(id) ON DELETE CASCADE;

-- Create indexes for performance (only if they don't exist)
CREATE INDEX IF NOT EXISTS idx_recipe_reviews_recipe_id ON recipe_reviews(recipe_id);
CREATE INDEX IF NOT EXISTS idx_recipe_reviews_user_id ON recipe_reviews(user_id);
CREATE INDEX IF NOT EXISTS idx_recipe_reviews_rating ON recipe_reviews(rating);
CREATE INDEX IF NOT EXISTS idx_recipe_reviews_created_at ON recipe_reviews(created_at DESC);

-- Create trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_recipe_reviews_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Drop trigger if it exists and recreate
DROP TRIGGER IF EXISTS recipe_reviews_updated_at ON recipe_reviews;
CREATE TRIGGER recipe_reviews_updated_at
  BEFORE UPDATE ON recipe_reviews
  FOR EACH ROW
  EXECUTE FUNCTION update_recipe_reviews_updated_at();

-- Migration will be recorded automatically by the migration runner
