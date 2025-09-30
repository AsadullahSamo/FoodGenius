-- Migration: Create review_helpfulness table for Community-driven Food Culture
-- Timestamp: 1759180100000 
-- Feature: Community-driven Food Culture

-- Create review_helpfulness table to track helpful votes
CREATE TABLE review_helpfulness (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  review_id UUID NOT NULL REFERENCES recipe_reviews(id) ON DELETE CASCADE,
  is_helpful BOOLEAN NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
  
  -- Ensure one vote per user per review
  UNIQUE(user_id, review_id)
);

-- Create indexes for performance
CREATE INDEX idx_review_helpfulness_review_id ON review_helpfulness(review_id);
CREATE INDEX idx_review_helpfulness_user_id ON review_helpfulness(user_id);
CREATE INDEX idx_review_helpfulness_is_helpful ON review_helpfulness(is_helpful);

-- Create function to update helpfulness_votes count in recipe_reviews
CREATE OR REPLACE FUNCTION update_review_helpfulness_count()
RETURNS TRIGGER AS $$
BEGIN
  -- Recalculate helpfulness count for the affected review
  UPDATE recipe_reviews 
  SET helpfulness_votes = (
    SELECT COALESCE(COUNT(*), 0) 
    FROM review_helpfulness 
    WHERE review_id = COALESCE(NEW.review_id, OLD.review_id) 
    AND is_helpful = TRUE
  )
  WHERE id = COALESCE(NEW.review_id, OLD.review_id);
  
  RETURN COALESCE(NEW, OLD);
END;
$$ language 'plpgsql';

-- Create triggers to maintain helpfulness counts
CREATE TRIGGER review_helpfulness_insert
  AFTER INSERT ON review_helpfulness
  FOR EACH ROW
  EXECUTE FUNCTION update_review_helpfulness_count();

CREATE TRIGGER review_helpfulness_update
  AFTER UPDATE ON review_helpfulness
  FOR EACH ROW
  EXECUTE FUNCTION update_review_helpfulness_count();

CREATE TRIGGER review_helpfulness_delete
  AFTER DELETE ON review_helpfulness
  FOR EACH ROW
  EXECUTE FUNCTION update_review_helpfulness_count();

-- Migration will be recorded automatically by the migration runner
