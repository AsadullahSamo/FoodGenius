-- Migration: Extend social_shares table for Community-driven Food Culture
-- Timestamp: 1759180400000 
-- Feature: Community-driven Food Culture

-- Add new fields to existing social_shares table
ALTER TABLE social_shares ADD COLUMN IF NOT EXISTS community_visibility BOOLEAN DEFAULT TRUE;
ALTER TABLE social_shares ADD COLUMN IF NOT EXISTS engagement_count INTEGER DEFAULT 0;
ALTER TABLE social_shares ADD COLUMN IF NOT EXISTS achievement_id UUID REFERENCES user_achievements(id) ON DELETE SET NULL;

-- Create indexes for new fields
CREATE INDEX IF NOT EXISTS idx_social_shares_community_visibility ON social_shares(community_visibility);
CREATE INDEX IF NOT EXISTS idx_social_shares_achievement_id ON social_shares(achievement_id) WHERE achievement_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_social_shares_engagement_count ON social_shares(engagement_count DESC);

-- Create composite index for community feed queries
CREATE INDEX IF NOT EXISTS idx_social_shares_community_feed ON social_shares(user_id, created_at DESC) WHERE community_visibility = TRUE;

-- Migration will be recorded automatically by the migration runner
