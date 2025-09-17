import { v4 as uuidv4 } from 'uuid';
import db from '../db/db.js';
import { socialShares } from '../db/schema.js';
import { eq } from 'drizzle-orm';

export async function createShare({ userId, recipeId, mealPlanId, contentType, caption, platformsShared }) {
  const id = uuidv4();
  const [row] = await db.insert(socialShares).values({ id, userId, recipeId, mealPlanId, contentType, caption, platformsShared: JSON.stringify(platformsShared || [] ) }).returning();
  return row;
}

export async function listShares({ userId, limit = 20, offset = 0 } = {}) {
  const rows = await db.select().from(socialShares).where(eq(socialShares.userId, userId)).limit(limit).offset(offset);
  return rows;
}
