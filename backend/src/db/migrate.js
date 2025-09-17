import dotenv from 'dotenv';
import { Pool } from 'pg';

dotenv.config();

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  console.error('DATABASE_URL is not set in backend/.env');
  process.exit(1);
}

const pool = new Pool({ connectionString });

const createTablesSql = `
BEGIN;

CREATE TABLE IF NOT EXISTS users (
  id varchar PRIMARY KEY,
  name varchar NOT NULL,
  email varchar UNIQUE NOT NULL,
  password_hash varchar NOT NULL,
  dietary_preferences jsonb,
  health_conditions jsonb,
  cultural_preferences jsonb,
  sustainability_goals jsonb,
  created_at timestamp default now()
);

CREATE TABLE IF NOT EXISTS recipes (
  id varchar PRIMARY KEY,
  user_id varchar,
  title varchar,
  ingredients jsonb,
  instructions text,
  prep_time int,
  nutrition_info jsonb,
  sustainability_score numeric,
  carbon_footprint numeric,
  image_url text,
  created_at timestamp default now(),
  CONSTRAINT fk_recipes_user FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS meal_plans (
  id varchar PRIMARY KEY,
  user_id varchar,
  breakfast_recipe_id varchar,
  lunch_recipe_id varchar,
  dinner_recipe_id varchar,
  plan_date date,
  snacks jsonb,
  total_nutrition jsonb,
  daily_sustainability_score numeric,
  created_at timestamp default now(),
  CONSTRAINT fk_mealplans_user FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_mealplans_breakfast FOREIGN KEY(breakfast_recipe_id) REFERENCES recipes(id) ON DELETE SET NULL,
  CONSTRAINT fk_mealplans_lunch FOREIGN KEY(lunch_recipe_id) REFERENCES recipes(id) ON DELETE SET NULL,
  CONSTRAINT fk_mealplans_dinner FOREIGN KEY(dinner_recipe_id) REFERENCES recipes(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS social_shares (
  id varchar PRIMARY KEY,
  user_id varchar,
  recipe_id varchar,
  meal_plan_id varchar,
  content_type varchar,
  caption text,
  platforms_shared jsonb,
  engagement_stats jsonb,
  created_at timestamp default now(),
  CONSTRAINT fk_social_user FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_social_recipe FOREIGN KEY(recipe_id) REFERENCES recipes(id) ON DELETE SET NULL,
  CONSTRAINT fk_social_mealplan FOREIGN KEY(meal_plan_id) REFERENCES meal_plans(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS nutrition_tracking (
  id varchar PRIMARY KEY,
  user_id varchar,
  tracking_date date,
  calories_consumed int,
  meals_logged jsonb,
  created_at timestamp default now(),
  CONSTRAINT fk_nutrition_user FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS user_achievements (
  id varchar PRIMARY KEY,
  user_id varchar,
  achievement_type varchar,
  milestone_reached varchar,
  social_shares_count int,
  challenge_completed boolean,
  achieved_at timestamp,
  CONSTRAINT fk_achievements_user FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
);

COMMIT;
`;

async function run() {
  const client = await pool.connect();
  try {
    console.log('Running migrations...');
    await client.query(createTablesSql);
    console.log('Migrations applied successfully.');
  } catch (err) {
    console.error('Migration failed:', err.message || err);
    try {
      await client.query('ROLLBACK');
    } catch (rerr) {
      console.error('Rollback failed:', rerr.message || rerr);
    }
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

run();
