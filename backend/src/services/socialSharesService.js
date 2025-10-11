import { v4 as uuidv4 } from 'uuid';
import db from '../db/db.js';
import { socialShares, communityActivity, recipes } from '../db/schema.js';
import { eq } from 'drizzle-orm';
import { checkAndAwardOnShare } from './achievementEngine.js';
import { invalidateCommunityCaches } from './communityCache.js';
import { addScoreForActivity } from './userScoreService.js';

export async function createShare({ userId, recipeId, mealPlanId, contentType, caption, platformsShared, communityVisibility, achievementId }) {
  const id = uuidv4();
  if (process.env.ENFORCE_AI_RECIPES === 'true' && recipeId) {
    const [rec] = await db.select().from(recipes).where(eq(recipes.id, recipeId));
    if (!rec) {
      const err = new Error('Recipe not found');
      err.status = 404;
      throw err;
    }
    // Real enforcement would verify AI provenance; keep as best-effort placeholder
  }
  const [row] = await db.insert(socialShares).values({
    id,
    userId,
    recipeId,
    mealPlanId,
    contentType,
    caption,
    platformsShared: JSON.stringify(platformsShared || []),
    communityVisibility: communityVisibility !== false,
    achievementId: achievementId || null,
  }).returning();
  // Log community activity
  await db.insert(communityActivity).values({
    id: uuidv4(),
    userId,
    activityType: 'recipe_shared',
    resourceId: recipeId || mealPlanId || id,
    resourceType: recipeId ? 'recipe' : mealPlanId ? 'meal_plan' : 'recipe',
    metadata: { shareId: id, contentType }
  });
  // Try awarding achievements (non-blocking failure tolerated)
  try { await checkAndAwardOnShare(userId); } catch {}
  
  // Update user score for the share
  try { await addScoreForActivity(userId, 'recipe_shared', { shareId: id, contentType }); } catch {}
  
  // Invalidate trending/leaderboard caches since activity changed
  try { invalidateCommunityCaches(); } catch {}
  return row || { id, userId, recipeId, mealPlanId, contentType, caption };
}

export async function listShares({ userId, limit = 20, offset = 0 } = {}) {
  const rows = await db.select().from(socialShares).where(eq(socialShares.userId, userId)).limit(limit).offset(offset);
  return rows;
}
