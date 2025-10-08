import * as recipesService from '../services/recipesService.js';
import * as substitutionsService from '../services/substitutionsService.js';
import db from '../db/db.js';
import { recipes, users } from '../db/schema.js';
import { eq } from 'drizzle-orm';

export async function createRecipe(req, res, next) {
  try {
    const userId = req.user && req.user.sub;
    const payload = req.body;
    const row = await recipesService.createRecipe({ userId, ...payload });
    return res.status(201).json({ success: true, message: 'Recipe created', data: row });
  } catch (err) {
    next(err);
  }
}

export async function listRecipes(req, res, next) {
  try {
    const { limit, offset, userId } = req.query;
    const rows = await recipesService.listRecipes({ 
      limit: Number(limit) || 20, 
      offset: Number(offset) || 0,
      userId: userId || undefined,
      communityOnly: !userId
    });
    return res.json({ success: true, data: rows });
  } catch (err) {
    next(err);
  }
}

export async function getRecipe(req, res, next) {
  try {
    const { id } = req.params;
    const row = await recipesService.getRecipe(id);
    if (!row) return res.status(404).json({ success: false, message: 'Not found' });
    return res.json({ success: true, data: row });
  } catch (err) {
    next(err);
  }
}

export async function updateRecipe(req, res, next) {
  try {
    const userId = req.user && req.user.sub;
    const { id } = req.params;
    const payload = req.body;
    const row = await recipesService.updateRecipe(id, { userId, ...payload });
    return res.json({ success: true, message: 'Recipe updated', data: row });
  } catch (err) {
    next(err);
  }
}

export async function deleteRecipe(req, res, next) {
  try {
    const userId = req.user && req.user.sub;
    const { id } = req.params;
    await recipesService.deleteRecipe(id, userId);
    return res.json({ success: true, message: 'Recipe deleted' });
  } catch (err) {
    next(err);
  }
}

// Mock cultural optimization based on user's originRegion/areaRegion
export async function optimizeRecipeByRegion(req, res, next) {
  try {
    const userId = req.user && req.user.sub;
    const { id } = req.params;
    const { targetRegion } = req.body || {};

    // Fetch recipe
    const [recipe] = await db.select().from(recipes).where(eq(recipes.id, id));
    if (!recipe) return res.status(404).json({ success: false, message: 'Recipe not found' });
    // Determine region
    let region = targetRegion;
    if (!region) {
      const [user] = await db.select().from(users).where(eq(users.id, userId));
      region = user?.areaRegion || user?.originRegion || 'global';
    }

    const ings = Array.isArray(recipe.ingredients) ? recipe.ingredients : (recipe.ingredients ? JSON.parse(recipe.ingredients) : []);
    // Fetch substitutions from DB for region
    const subs = await substitutionsService.listSubstitutionsForRegion(region);
    const optimizedIngredients = substitutionsService.applySubstitutions(ings, subs);

    // Return a transient optimized variant; do not persist by default
    const optimized = {
      ...recipe,
      title: `${recipe.title} (${regionKey} optimized)`,
      ingredients: optimizedIngredients,
      metadata: { optimizedFor: regionKey, note: 'Mock cultural optimization' },
    };
    return res.json({ success: true, data: optimized });
  } catch (err) {
    next(err);
  }
}
