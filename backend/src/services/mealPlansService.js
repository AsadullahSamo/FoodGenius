import { v4 as uuidv4 } from 'uuid';
import db from '../db/db.js';
import { mealPlans } from '../db/schema.js';
import { eq } from 'drizzle-orm';
import { getRowUserId } from '../utils/dbUtils.js';
import { scoreMealPlan } from './sustainabilityService.js';

export async function createMealPlan({ userId, planDate, breakfastRecipeId, lunchRecipeId, dinnerRecipeId, snacks, totalNutrition, dailySustainabilityScore, culturalRegionApplied }) {
  if (!planDate) {
    const err = new Error('planDate is required');
    err.status = 400;
    throw err;
  }
  // ensure planDate is a Date for timestamp columns
  if (!(planDate instanceof Date)) {
    planDate = new Date(planDate);
  }
  const id = uuidv4();
  // if snacks or nutrition are provided as strings, ensure parsed; allow passing precomputed dailySustainabilityScore
  const parsedSnacks = Array.isArray(snacks) ? snacks : (snacks ? JSON.parse(snacks) : []);
  const parsedTotalNutrition = typeof totalNutrition === 'object' ? totalNutrition : (totalNutrition ? JSON.parse(totalNutrition) : {});
  // If dailySustainabilityScore not provided, try to compute from linked recipes (caller may pass recipe objects in totalNutrition._recipes)
  let computedScore = dailySustainabilityScore;
  let carbonFootprint = null;
  if (computedScore === undefined || computedScore === null) {
    // allow passing recipes via parsedTotalNutrition._recipes as array of recipe objects
    if (Array.isArray(parsedTotalNutrition._recipes)) {
      const res = await scoreMealPlan({}, parsedTotalNutrition._recipes);
      computedScore = res.dailySustainabilityScore;
      carbonFootprint = res.carbonFootprint;
    }
  }
  const [row] = await db.insert(mealPlans).values({ id, userId, planDate, breakfastRecipeId, lunchRecipeId, dinnerRecipeId, snacks: parsedSnacks, totalNutrition: parsedTotalNutrition, dailySustainabilityScore: computedScore, culturalRegionApplied, createdAt: new Date() }).returning();
  return row;
}

export async function listMealPlans({ userId, limit = 20, offset = 0 } = {}) {
  const rows = await db.select().from(mealPlans).where(eq(mealPlans.userId, userId)).limit(limit).offset(offset);
  return rows;
}

export async function getMealPlan(id, userId) {
  const [row] = await db.select().from(mealPlans).where(eq(mealPlans.id, id)).where(eq(mealPlans.userId, userId));
  return row || null;
}

export async function updateMealPlan(id, { userId, planDate, breakfastRecipeId, lunchRecipeId, dinnerRecipeId, snacks, totalNutrition, dailySustainabilityScore, culturalRegionApplied }) {
  const [existing] = await db.select().from(mealPlans).where(eq(mealPlans.id, id));
  if (!existing) {
    const err = new Error('Meal plan not found');
    err.status = 404;
    throw err;
  }
  const owner = getRowUserId(existing);
  if (owner !== userId) {
    const err = new Error('Forbidden');
    err.status = 403;
    throw err;
  }
  const updated = await db.update(mealPlans).set({ planDate, breakfastRecipeId, lunchRecipeId, dinnerRecipeId, snacks: JSON.stringify(snacks || []), totalNutrition: JSON.stringify(totalNutrition || {}), dailySustainabilityScore, culturalRegionApplied }).where(eq(mealPlans.id, id)).returning();
  return updated[0];
}

export async function deleteMealPlan(id, userId) {
  const [existing] = await db.select().from(mealPlans).where(eq(mealPlans.id, id));
  if (!existing) {
    const err = new Error('Meal plan not found');
    err.status = 404;
    throw err;
  }
  if (existing.userId !== userId) {
    const err = new Error('Forbidden');
    err.status = 403;
    throw err;
  }
  await db.delete(mealPlans).where(eq(mealPlans.id, id));
  return true;
}
