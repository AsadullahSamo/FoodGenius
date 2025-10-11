import db from '../db/db.js';
import { users, communityActivity } from '../db/schema.js';
import { eq, sql } from 'drizzle-orm';

// Configurable scoring weights
const SCORING_WEIGHTS = {
  REVIEW_BASE: 5,
  REVIEW_RATING_FACTOR: 0.4,
  SHARE_BASE: 4,
  SHARE_ENGAGE: 0.1,
  ACHIEVEMENT: 3,
  SHARE_ENGAGE_CAP: 50,
};

/**
 * Calculate score points for an activity
 * @param {string} activityType - Type of activity
 * @param {object} metadata - Activity metadata
 * @returns {number} Score points to add
 */
function calculateActivityScore(activityType, metadata = {}) {
  switch (activityType) {
    case 'review_created': {
      const rating = Number(metadata.rating || 0);
      let score = SCORING_WEIGHTS.REVIEW_BASE;
      
      // Add bonus for higher ratings
      score += Math.max(0, Math.min(5, rating)) * SCORING_WEIGHTS.REVIEW_RATING_FACTOR;
      
      return score;
    }
    
    case 'recipe_shared': {
      const engagement = Number(metadata.engagementCount || metadata.engagement || 0);
      return SCORING_WEIGHTS.SHARE_BASE + 
             Math.min(SCORING_WEIGHTS.SHARE_ENGAGE_CAP, engagement) * SCORING_WEIGHTS.SHARE_ENGAGE;
    }
    
    case 'achievement_earned':
      return SCORING_WEIGHTS.ACHIEVEMENT;
    
    default:
      return 1; // Default minimal score for other activities
  }
}

/**
 * Update user's score by adding points for a new activity
 * @param {string} userId - User ID
 * @param {string} activityType - Type of activity
 * @param {object} metadata - Activity metadata
 * @returns {Promise<number>} New total score
 */
export async function addScoreForActivity(userId, activityType, metadata = {}) {
  const scoreToAdd = calculateActivityScore(activityType, metadata);
  
  // Update user score atomically
  const [updatedUser] = await db
    .update(users)
    .set({ 
      score: sql`${users.score} + ${scoreToAdd}` 
    })
    .where(eq(users.id, userId))
    .returning({ score: users.score });
  
  return Number(updatedUser?.score || 0);
}

/**
 * Get current user score
 * @param {string} userId - User ID
 * @returns {Promise<number>} Current score
 */
export async function getUserScore(userId) {
  const [user] = await db
    .select({ score: users.score })
    .from(users)
    .where(eq(users.id, userId));
  
  return Number(user?.score || 0);
}

/**
 * Recalculate and update a user's total score from all their activities
 * @param {string} userId - User ID
 * @returns {Promise<number>} New total score
 */
export async function recalculateUserScore(userId) {
  // Get all user activities
  const activities = await db
    .select()
    .from(communityActivity)
    .where(eq(communityActivity.userId, userId));
  
  // Calculate total score
  let totalScore = 0;
  for (const activity of activities) {
    totalScore += calculateActivityScore(activity.activityType, activity.metadata || {});
  }
  
  // Update user score
  const [updatedUser] = await db
    .update(users)
    .set({ score: totalScore })
    .where(eq(users.id, userId))
    .returning({ score: users.score });
  
  return Number(updatedUser?.score || 0);
}

/**
 * Reset all user scores to 0 (admin function)
 * @returns {Promise<number>} Number of users updated
 */
export async function resetAllScores() {
  const result = await db
    .update(users)
    .set({ score: 0 });
  
  return result.rowCount || 0;
}