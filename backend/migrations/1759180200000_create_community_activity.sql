-- Migration: Create community_activity table for Community-driven Food Culture
-- Timestamp: 1759180200000 
-- Feature: Community-driven Food Culture

-- Create community_activity table to track community engagement
CREATE TABLE community_activity (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  activity_type TEXT NOT NULL CHECK (
    activity_type IN ('review_created', 'recipe_shared', 'achievement_earned', 'recipe_cooked', 'helpful_vote_given')
  ),
  resource_id UUID,
  resource_type TEXT CHECK (
    resource_type IS NULL OR resource_type IN ('recipe', 'achievement', 'review')
  ),
  metadata JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
  
  -- Ensure resource_type is provided if resource_id is provided
  CHECK ((resource_id IS NULL AND resource_type IS NULL) OR (resource_id IS NOT NULL AND resource_type IS NOT NULL))
);

-- Create indexes for performance
CREATE INDEX idx_community_activity_user_id ON community_activity(user_id);
CREATE INDEX idx_community_activity_type ON community_activity(activity_type);
CREATE INDEX idx_community_activity_created_at ON community_activity(created_at DESC);
CREATE INDEX idx_community_activity_resource ON community_activity(resource_type, resource_id);

-- Create composite index for activity feed queries
CREATE INDEX idx_community_activity_feed ON community_activity(user_id, created_at DESC);

-- Migration will be recorded automatically by the migration runner
