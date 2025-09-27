-- Migration: create initial schema for AffordableMeals
-- Timestamp: 1680000000000

CREATE TABLE IF NOT EXISTS schema_migrations (
  id BIGSERIAL PRIMARY KEY,
  version BIGINT NOT NULL UNIQUE,
  applied_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  dietary_preferences JSONB,
  health_conditions JSONB,
  cultural_preferences JSONB,
  sustainability_goals JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

CREATE TABLE IF NOT EXISTS recipes (
  id UUID PRIMARY KEY,
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  ingredients JSONB,
  instructions TEXT,
  prep_time INT,
  nutrition_info JSONB,
  sustainability_score NUMERIC,
  carbon_footprint NUMERIC,
  image_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

CREATE TABLE IF NOT EXISTS meal_plans (
  id UUID PRIMARY KEY,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  plan_date DATE NOT NULL,
  breakfast_recipe_id UUID REFERENCES recipes(id),
  lunch_recipe_id UUID REFERENCES recipes(id),
  dinner_recipe_id UUID REFERENCES recipes(id),
  snacks JSONB,
  total_nutrition JSONB,
  daily_sustainability_score NUMERIC,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

CREATE TABLE IF NOT EXISTS social_shares (
  id UUID PRIMARY KEY,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  recipe_id UUID REFERENCES recipes(id),
  meal_plan_id UUID REFERENCES meal_plans(id),
  content_type TEXT,
  caption TEXT,
  platforms_shared JSONB,
  engagement_stats JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

CREATE TABLE IF NOT EXISTS nutrition_tracking (
  id UUID PRIMARY KEY,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  tracking_date DATE NOT NULL,
  calories_consumed NUMERIC,
  meals_logged JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

CREATE TABLE IF NOT EXISTS user_achievements (
  id UUID PRIMARY KEY,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  achievement_type TEXT,
  milestone_reached TEXT,
  social_shares_count INT DEFAULT 0,
  challenge_completed BOOLEAN DEFAULT FALSE,
  achieved_at TIMESTAMP WITH TIME ZONE
);
