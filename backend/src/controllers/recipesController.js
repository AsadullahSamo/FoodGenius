import * as recipesService from '../services/recipesService.js';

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
    const { limit, offset } = req.query;
    const rows = await recipesService.listRecipes({ limit: Number(limit) || 20, offset: Number(offset) || 0 });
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
