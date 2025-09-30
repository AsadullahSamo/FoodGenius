-- Migration: Extend user_achievements table for Community-driven Food Culture
-- Timestamp: 1759180500000 
-- Feature: Community-driven Food Culture

-- Add new fields to existing user_achievements table
ALTER TABLE user_achievements ADD COLUMN IF NOT EXISTS display_in_profile BOOLEAN DEFAULT TRUE;
ALTER TABLE user_achievements ADD COLUMN IF NOT EXISTS shared_count INTEGER DEFAULT 0;
ALTER TABLE user_achievements ADD COLUMN IF NOT EXISTS category TEXT;

-- Update existing records to have default category values based on achievement_type
UPDATE user_achievements 
SET category = CASE
  WHEN achievement_type LIKE '%review%' THEN 'reviewer'
  WHEN achievement_type LIKE '%shar%' THEN 'sharer'
  WHEN achievement_type LIKE '%cultur%' THEN 'cultural_explorer'
  WHEN achievement_type LIKE '%sustain%' THEN 'sustainability_champion'
  ELSE 'general'
END
WHERE category IS NULL;

-- Add constraint for category values
ALTER TABLE user_achievements ADD CONSTRAINT check_achievement_category 
  CHECK (category IN ('reviewer', 'sharer', 'cultural_explorer', 'sustainability_champion', 'general'));

-- Create indexes for new fields
CREATE INDEX IF NOT EXISTS idx_user_achievements_category ON user_achievements(category);
CREATE INDEX IF NOT EXISTS idx_user_achievements_display_profile ON user_achievements(display_in_profile);
CREATE INDEX IF NOT EXISTS idx_user_achievements_shared_count ON user_achievements(shared_count DESC);

-- Create composite index for leaderboard queries
CREATE INDEX IF NOT EXISTS idx_user_achievements_leaderboard ON user_achievements(category, achieved_at DESC) WHERE display_in_profile = TRUE;

-- Migration will be recorded automatically by the migration runner
