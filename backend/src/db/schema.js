import { pgTable, text, timestamp, json, integer, numeric, date, boolean } from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull(),
  passwordHash: text('password_hash').notNull(),
  dietaryPreferences: json('dietary_preferences'),
  healthConditions: json('health_conditions'),
  culturalPreferences: json('cultural_preferences'),
  sustainabilityGoals: json('sustainability_goals'),
  healthGoals: json('health_goals'),
  originRegion: text('origin_region'),
  areaRegion: text('area_region'),
  dailyCalorieTarget: integer('daily_calorie_target'),
  profileCompleted: boolean('profile_completed'),
  // SRS: additional AI context fields
  weight: numeric('weight'),
  height: numeric('height'),
  age: integer('age'),
  gender: text('gender'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const recipes = pgTable('recipes', {
  id: text('id').primaryKey(),
  userId: text('user_id'),
  title: text('title').notNull(),
  ingredients: json('ingredients'),
  instructions: text('instructions'),
  prepTime: integer('prep_time'),
  nutritionInfo: json('nutrition_info'),
  sustainabilityScore: numeric('sustainability_score'),
  carbonFootprint: numeric('carbon_footprint'),
  estimatedCost: numeric('estimated_cost'),
  imageUrl: text('image_url'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const mealPlans = pgTable('meal_plans', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull(),
  planDate: date('plan_date').notNull(),
  breakfastRecipeId: text('breakfast_recipe_id'),
  lunchRecipeId: text('lunch_recipe_id'),
  dinnerRecipeId: text('dinner_recipe_id'),
  snacks: json('snacks'),
  totalNutrition: json('total_nutrition'),
  dailySustainabilityScore: numeric('daily_sustainability_score'),
  budgetAllocated: numeric('budget_allocated'),
  estimatedCost: numeric('estimated_cost'),
  culturalRegionApplied: text('cultural_region_applied'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const socialShares = pgTable('social_shares', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull(),
  recipeId: text('recipe_id'),
  mealPlanId: text('meal_plan_id'),
  contentType: text('content_type'),
  caption: text('caption'),
  platformsShared: json('platforms_shared'),
  engagementStats: json('engagement_stats'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const nutritionTracking = pgTable('nutrition_tracking', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull(),
  trackingDate: date('tracking_date').notNull(),
  caloriesConsumed: numeric('calories_consumed'),
  mealsLogged: json('meals_logged'),
  aiCalculatedNutrition: json('ai_calculated_nutrition'),
  sustainabilityImpact: json('sustainability_impact'),
  budgetUsed: numeric('budget_used'),
  source: text('source'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const userAchievements = pgTable('user_achievements', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull(),
  achievementType: text('achievement_type'),
  milestoneReached: text('milestone_reached'),
  socialSharesCount: integer('social_shares_count'),
  challengeCompleted: boolean('challenge_completed'),
  achievedAt: timestamp('achieved_at'),
});

export const ingredientImpacts = pgTable('ingredient_impacts', {
  id: text('id').primaryKey(),
  ingredientName: text('ingredient_name').notNull(),
  co2PerUnit: numeric('co2_per_unit'),
  unit: text('unit'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const ingredientSubstitutions = pgTable('ingredient_substitutions', {
  id: text('id').primaryKey(),
  matchPattern: text('match_pattern').notNull(), // regex or substring to match ingredient names
  replaceWith: text('replace_with').notNull(),
  region: text('region'), // region key this substitution applies to
  unitAware: boolean('unit_aware'),
  notes: text('notes'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const recipeReviews = pgTable('recipe_reviews', {
  id: text('id').primaryKey(),
  recipeId: text('recipe_id').notNull(),
  userId: text('user_id').notNull(),
  rating: integer('rating').notNull(),
  review: text('review'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});
