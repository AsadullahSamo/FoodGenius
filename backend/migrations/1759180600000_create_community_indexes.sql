-- Migration: Create community performance indexes for Community-driven Food Culture
-- Timestamp: 1759180600000 
-- Feature: Community-driven Food Culture

-- Additional performance indexes for community features

-- Recipe community stats aggregation indexes
CREATE INDEX IF NOT EXISTS idx_recipes_community_stats ON recipes(id) INCLUDE (title, created_at);

-- Social shares community feed optimization
CREATE INDEX IF NOT EXISTS idx_social_shares_recipe_community ON social_shares(recipe_id, created_at DESC) 
  WHERE community_visibility = TRUE;

-- User achievements for community scoring
CREATE INDEX IF NOT EXISTS idx_user_achievements_community_score ON user_achievements(user_id, category, achieved_at);

-- Community activity for trending calculations
CREATE INDEX IF NOT EXISTS idx_community_activity_trending ON community_activity(activity_type, resource_type, created_at DESC);

-- Review helpfulness for review quality scoring
CREATE INDEX IF NOT EXISTS idx_review_helpfulness_quality ON review_helpfulness(review_id, is_helpful, created_at);

-- User following for activity feed filtering
CREATE INDEX IF NOT EXISTS idx_user_following_activity_feed ON user_following(follower_id) INCLUDE (following_id, created_at);

-- Recipe reviews for recipe discovery sorting
CREATE INDEX IF NOT EXISTS idx_recipe_reviews_discovery ON recipe_reviews(recipe_id, rating, created_at DESC) 
  WHERE is_moderated = FALSE;

-- Cross-table community engagement calculation index
CREATE INDEX IF NOT EXISTS idx_recipes_engagement ON recipes(id, created_at) 
  INCLUDE (title, sustainability_score, estimated_cost);

-- User community stats calculation indexes
CREATE INDEX IF NOT EXISTS idx_users_community_stats ON users(id) INCLUDE (name, created_at);

-- Migration will be recorded automatically by the migration runner
