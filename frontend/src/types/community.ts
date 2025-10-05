export interface CommunityActivity {
  id: string;
  userId: string;
  activityType: 'review_created' | 'recipe_shared' | 'achievement_earned' | 'recipe_cooked';
  resourceId?: string;
  resourceType?: 'recipe' | 'achievement' | 'review' | 'meal_plan';
  metadata?: Record<string, unknown>;
  createdAt?: string;
}

export interface LeaderboardEntry { userId: string; score: number; displayName?: string; avatarUrl?: string }
export interface RecipeStats { reviewCount: number; averageRating: number }
