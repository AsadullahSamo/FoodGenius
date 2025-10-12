import { pgTable, text, timestamp, json, integer, numeric, date, boolean, uuid } from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: uuid('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull(),
  passwordHash: text('password_hash').notNull(),
  dietaryPreferences: json('dietary_preferences'),
  healthConditions: json('health_conditions'),
  sustainabilityGoal: numeric('sustainability_goal'),
  originRegion: text('origin_region'),
  areaRegion: text('area_region'),
  dailyCalorieTarget: integer('daily_calorie_target'),
  profileCompleted: boolean('profile_completed'),
  // SRS: additional AI context fields
  weight: numeric('weight'),
  height: numeric('height'),
  age: integer('age'),
  gender: text('gender'),
  currency: text('currency'),
  score: numeric('score').default('0.00').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  passwordResetTokenHash: text('password_reset_token_hash'),
  passwordResetExpiresAt: timestamp('password_reset_expires_at'),
  passwordResetUsed: boolean('password_reset_used').default(false),
});

export const recipes = pgTable('recipes', {
  id: uuid('id').primaryKey(),
  userId: uuid('user_id'),
  title: text('title').notNull(),
  ingredients: json('ingredients'),
  instructions: text('instructions'),
  prepTime: integer('prep_time'),
  nutritionInfo: json('nutrition_info'),
  sustainabilityScore: numeric('sustainability_score'),
  carbonFootprint: numeric('carbon_footprint'),
  estimatedCost: numeric('estimated_cost'),
  imageUrl: text('image_url'),
  communityVisibility: boolean('community_visibility').default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const mealPlans = pgTable('meal_plans', {
  id: uuid('id').primaryKey(),
  userId: uuid('user_id').notNull(),
  planDate: date('plan_date').notNull(),
  breakfastRecipeId: uuid('breakfast_recipe_id'),
  lunchRecipeId: uuid('lunch_recipe_id'),
  dinnerRecipeId: uuid('dinner_recipe_id'),
  snacks: json('snacks'),
  totalNutrition: json('total_nutrition'),
  dailySustainabilityScore: numeric('daily_sustainability_score'),
  budgetAllocated: numeric('budget_allocated'),
  estimatedCost: numeric('estimated_cost'),
  culturalRegionApplied: text('cultural_region_applied'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const socialShares = pgTable('social_shares', {
  id: uuid('id').primaryKey(),
  userId: uuid('user_id').notNull(),
  recipeId: uuid('recipe_id'),
  mealPlanId: uuid('meal_plan_id'),
  contentType: text('content_type'),
  caption: text('caption'),
  platformsShared: json('platforms_shared'),
  engagementStats: json('engagement_stats'),
  communityVisibility: boolean('community_visibility').default(true),
  engagementCount: integer('engagement_count').default(0),
  achievementId: uuid('achievement_id'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const nutritionTracking = pgTable('nutrition_tracking', {
  id: uuid('id').primaryKey(),
  userId: uuid('user_id').notNull(),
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
  id: uuid('id').primaryKey(),
  userId: uuid('user_id').notNull(),
  achievementType: text('achievement_type'),
  milestoneReached: text('milestone_reached'),
  socialSharesCount: integer('social_shares_count'),
  challengeCompleted: boolean('challenge_completed'),
  achievedAt: timestamp('achieved_at'),
  displayInProfile: boolean('display_in_profile').default(true),
  sharedCount: integer('shared_count').default(0),
  category: text('category'),
});

export const ingredientImpacts = pgTable('ingredient_impacts', {
  id: uuid('id').primaryKey(),
  ingredientName: text('ingredient_name').notNull(),
  co2PerUnit: numeric('co2_per_unit'),
  unit: text('unit'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const ingredientSubstitutions = pgTable('ingredient_substitutions', {
  id: uuid('id').primaryKey(),
  matchPattern: text('match_pattern').notNull(), // regex or substring to match ingredient names
  replaceWith: text('replace_with').notNull(),
  region: text('region'), // region key this substitution applies to
  unitAware: boolean('unit_aware'),
  notes: text('notes'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const recipeReviews = pgTable('recipe_reviews', {
  id: uuid('id').primaryKey(),
  userId: uuid('user_id').notNull(),
  recipeId: uuid('recipe_id').notNull(),
  rating: integer('rating').notNull(),
  comment: text('comment'),
  helpfulnessVotes: integer('helpfulness_votes').default(0).notNull(),
  isModerated: boolean('is_moderated').default(false).notNull(),
  moderationReason: text('moderation_reason'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const reviewHelpfulness = pgTable('review_helpfulness', {
  id: uuid('id').primaryKey(),
  userId: uuid('user_id').notNull(),
  reviewId: uuid('review_id').notNull(),
  isHelpful: boolean('is_helpful').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const communityActivity = pgTable('community_activity', {
  id: uuid('id').primaryKey(),
  userId: uuid('user_id').notNull(),
  activityType: text('activity_type').notNull(),
  resourceId: uuid('resource_id'),
  resourceType: text('resource_type'),
  metadata: json('metadata'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const userFollowing = pgTable('user_following', {
  id: uuid('id').primaryKey(),
  followerId: uuid('follower_id').notNull(),
  followingId: uuid('following_id').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});
