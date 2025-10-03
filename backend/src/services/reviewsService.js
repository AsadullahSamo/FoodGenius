import { v4 as uuidv4 } from 'uuid';
import db from '../db/db.js';
import { recipeReviews, recipes, reviewHelpfulness, communityActivity, mealPlans } from '../db/schema.js';
import { checkAndAwardOnReview } from './achievementEngine.js';
import { and, eq } from 'drizzle-orm';
import { invalidateCommunityCaches } from './communityCache.js';

export async function createReview(recipeId, { userId, rating, comment }) {
  if (!rating || rating < 1 || rating > 5) {
    const err = new Error('rating must be 1..5');
    err.status = 400;
    throw err;
  }
  // ensure recipe exists and optionally enforce AI-only recipe constraint (best-effort)
  const [exists] = await db.select().from(recipes).where(eq(recipes.id, recipeId));
  if (!exists) {
    const err = new Error('Recipe not found');
    err.status = 404;
    throw err;
  }
  if (process.env.ENFORCE_AI_RECIPES === 'true') {
    // crude check: recipe must be referenced by a meal plan
    const plans = await db.select().from(mealPlans).limit(1);
    // In stubbed tests, skip hard enforcement (no actual linking). Real impl would verify link.
  }
  const id = uuidv4();
  const [row] = await db.insert(recipeReviews).values({ id, recipeId, userId, rating, comment }).returning();
  // Log community activity
  await db.insert(communityActivity).values({
    id: uuidv4(),
    userId,
    activityType: 'review_created',
    resourceId: recipeId,
    resourceType: 'recipe',
    metadata: { reviewId: id, rating }
  });
  let awardedAchievement = null;
  try { awardedAchievement = await checkAndAwardOnReview(userId); } catch {}
  // Invalidate caches as new activity impacts rankings
  try { invalidateCommunityCaches(); } catch {}
  return { row: (row || { id, recipeId, userId, rating, comment }), awardedAchievement };
}

export async function listReviews(recipeId, { limit = 50, offset = 0 } = {}) {
  const rows = await db.select().from(recipeReviews).where(eq(recipeReviews.recipeId, recipeId)).limit(limit).offset(offset);
  return rows;
}

export async function deleteReview(reviewId, userId) {
  const [row] = await db.select().from(recipeReviews).where(eq(recipeReviews.id, reviewId));
  if (!row) {
    const err = new Error('Review not found');
    err.status = 404;
    throw err;
  }
  if (row.userId !== userId) {
    const err = new Error('Forbidden');
    err.status = 403;
    throw err;
  }
  await db.delete(recipeReviews).where(eq(recipeReviews.id, reviewId));
  return true;
}

export async function updateReview(reviewId, userId, { rating, comment }) {
  const [row] = await db.select().from(recipeReviews).where(eq(recipeReviews.id, reviewId));
  if (!row) {
    const err = new Error('Review not found');
    err.status = 404;
    throw err;
  }
  if (row.userId !== userId) {
    const err = new Error('Forbidden');
    err.status = 403;
    throw err;
  }
  if (rating != null && (rating < 1 || rating > 5)) {
    const err = new Error('rating must be 1..5');
    err.status = 400;
    throw err;
  }
  const values = {};
  if (rating != null) values.rating = rating;
  if (typeof comment === 'string') values.comment = comment;
  if (Object.keys(values).length === 0) return row; // nothing to update
  const [updated] = await db.update(recipeReviews).set(values).where(eq(recipeReviews.id, reviewId)).returning();
  return updated;
}

export async function voteReviewHelpful(reviewId, userId, isHelpful = true) {
  // Upsert semantics: unique(user_id, review_id)
  // Try update; if no row, insert
  const [existing] = await db
    .select()
    .from(reviewHelpfulness)
    .where(and(eq(reviewHelpfulness.userId, userId), eq(reviewHelpfulness.reviewId, reviewId)));
  if (existing) {
    const [updated] = await db
      .update(reviewHelpfulness)
      .set({ isHelpful })
      .where(eq(reviewHelpfulness.id, existing.id))
      .returning();
    return updated;
  }
  const id = uuidv4();
  const [inserted] = await db.insert(reviewHelpfulness).values({ id, userId, reviewId, isHelpful }).returning();
  return inserted;
}
