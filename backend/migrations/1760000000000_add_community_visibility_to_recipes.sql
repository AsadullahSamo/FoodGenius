-- Add community_visibility field to recipes table
ALTER TABLE recipes ADD COLUMN community_visibility BOOLEAN DEFAULT FALSE;