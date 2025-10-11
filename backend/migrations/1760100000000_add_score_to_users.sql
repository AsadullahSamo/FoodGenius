-- Migration: Add persistent score field to users table
-- Timestamp: 1760100000000 
-- Feature: Persistent leaderboard scoring system

-- Add score field to users table for persistent community leaderboard scores
ALTER TABLE users ADD COLUMN score NUMERIC(10,2) DEFAULT 0.00 NOT NULL;

-- Add index for efficient leaderboard queries
CREATE INDEX idx_users_score ON users(score DESC);

-- Add index for score updates by user_id
CREATE INDEX idx_users_id_score ON users(id, score);

-- Update existing users to have initial score of 0
UPDATE users SET score = 0.00 WHERE score IS NULL;

-- Migration will be recorded automatically by the migration runner