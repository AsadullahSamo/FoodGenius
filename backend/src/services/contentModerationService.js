import db from '../db/db.js';
import { recipeReviews } from '../db/schema.js';
import { eq } from 'drizzle-orm';
import { checkTextForViolations } from '../config/moderationPolicies.js';

export async function moderateReview(reviewId) {
  const [row] = await db.select().from(recipeReviews).where(eq(recipeReviews.id, reviewId));
  if (!row) {
    const err = new Error('Review not found');
    err.status = 404;
    throw err;
  }
  const reason = checkTextForViolations(row.comment);
  if (reason) {
    const [updated] = await db.update(recipeReviews).set({ isModerated: true, moderationReason: reason }).where(eq(recipeReviews.id, reviewId)).returning();
    return updated || { ...row, isModerated: true, moderationReason: reason };
  }
  return row;
}

export async function bulkModerateRecent(limit = 100) {
  // naive scan (db-specific implementations can optimize)
  const rows = await db.select().from(recipeReviews).limit(limit);
  const out = [];
  for (const r of rows || []) {
    const reason = checkTextForViolations(r.comment);
    if (reason) {
      const [updated] = await db.update(recipeReviews).set({ isModerated: true, moderationReason: reason }).where(eq(recipeReviews.id, r.id)).returning();
      out.push(updated || { ...r, isModerated: true, moderationReason: reason });
    }
  }
  return out;
}