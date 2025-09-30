-- Migration: Create user_following table for Community-driven Food Culture
-- Timestamp: 1759180300000 
-- Feature: Community-driven Food Culture

-- Create user_following table to track user relationships
CREATE TABLE user_following (
  id UUID PRIMARY KEY,
  follower_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  following_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
  
  -- Prevent users from following themselves
  CHECK (follower_id != following_id),
  
  -- Ensure unique follower-following pairs
  UNIQUE(follower_id, following_id)
);

-- Create indexes for performance
CREATE INDEX idx_user_following_follower ON user_following(follower_id);
CREATE INDEX idx_user_following_following ON user_following(following_id);
CREATE INDEX idx_user_following_created_at ON user_following(created_at DESC);

-- Migration will be recorded automatically by the migration runner
