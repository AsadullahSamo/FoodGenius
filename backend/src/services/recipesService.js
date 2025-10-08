import { v4 as uuidv4 } from 'uuid';
import db from '../db/db.js';
import { recipes } from '../db/schema.js';
import { eq, and } from 'drizzle-orm';
import { getRowUserId } from '../utils/dbUtils.js';
import { scoreRecipe } from './sustainabilityService.js';

export async function createRecipe({ userId, title, ingredients, instructions, prepTime, nutritionInfo, imageUrl, estimatedCost, communityVisibility = false }) {
  if (!title || title.trim().length === 0) {
    const err = new Error('Title is required');
    err.status = 400;
    throw err;
  }
  const id = uuidv4();
  const parsedIngredients = Array.isArray(ingredients) ? ingredients : (ingredients ? JSON.parse(ingredients) : []);
  const { sustainabilityScore, carbonFootprint } = scoreRecipe(parsedIngredients);
  const [row] = await db.insert(recipes).values({ id, userId, title, ingredients: parsedIngredients, instructions, prepTime, nutritionInfo: nutritionInfo || {}, imageUrl, sustainabilityScore, carbonFootprint, estimatedCost, communityVisibility }).returning();
  return row;
}

export async function listRecipes({ limit = 20, offset = 0, userId, communityOnly = false } = {}) {
  let query = db.select().from(recipes);
  
  if (userId) {
    query = query.where(and(eq(recipes.userId, userId), eq(recipes.communityVisibility, true)));
  } else {
    query = query.where(eq(recipes.communityVisibility, true));
  }
  
  const rows = await query.limit(limit).offset(offset);
  return rows;
}

export async function getRecipe(id) {
  const [row] = await db.select().from(recipes).where(eq(recipes.id, id));
  return row || null;
}

export async function updateRecipe(id, { userId, title, ingredients, instructions, prepTime, nutritionInfo, imageUrl, estimatedCost }) {
  const [existing] = await db.select().from(recipes).where(eq(recipes.id, id));
  if (!existing) {
    const err = new Error('Recipe not found');
    err.status = 404;
    throw err;
  }
  if (existing.userId !== userId) {
    const err = new Error('Forbidden');
    err.status = 403;
    throw err;
  }
  const updated = await db.update(recipes).set({ title, ingredients: JSON.stringify(ingredients || []), instructions, prepTime, nutritionInfo: JSON.stringify(nutritionInfo || {}), imageUrl, estimatedCost }).where(eq(recipes.id, id)).returning();
  return updated[0];
}

export async function deleteRecipe(id, userId) {
  const [existing] = await db.select().from(recipes).where(eq(recipes.id, id));
  if (!existing) {
    const err = new Error('Recipe not found');
    err.status = 404;
    throw err;
  }
  const owner = getRowUserId(existing);
  if (owner !== userId) {
    const err = new Error('Forbidden');
    err.status = 403;
    throw err;
  }
  await db.delete(recipes).where(eq(recipes.id, id));
  return true;
}
