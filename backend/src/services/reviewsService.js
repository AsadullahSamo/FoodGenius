import { v4 as uuidv4 } from 'uuid';
import db from '../db/db.js';
import { recipeReviews, recipes } from '../db/schema.js';
import { eq } from 'drizzle-orm';

export async function createReview(recipeId, { userId, rating, review }) {
  if (!rating || rating < 1 || rating > 5) {
    const err = new Error('rating must be 1..5');
    err.status = 400;
    throw err;
  }
  // ensure recipe exists
  const [exists] = await db.select().from(recipes).where(eq(recipes.id, recipeId));
  if (!exists) {
    const err = new Error('Recipe not found');
    err.status = 404;
    throw err;
  }
  const id = uuidv4();
  const [row] = await db.insert(recipeReviews).values({ id, recipeId, userId, rating, review }).returning();
  return row;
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
