import * as service from '../services/mealPlansService.js';

export async function createMealPlan(req, res, next) {
  try {
    const userId = req.user && req.user.sub;
    const payload = req.body;
    const row = await service.createMealPlan({ userId, ...payload });
    return res.status(201).json({ success: true, message: 'Meal plan created', data: row });
  } catch (err) {
    next(err);
  }
}

export async function listMealPlans(req, res, next) {
  try {
    const userId = req.user && req.user.sub;
    const { limit, offset } = req.query;
    const rows = await service.listMealPlans({ userId, limit: Number(limit) || 20, offset: Number(offset) || 0 });
    return res.json({ success: true, data: rows });
  } catch (err) {
    next(err);
  }
}

export async function getMealPlan(req, res, next) {
  try {
    const userId = req.user && req.user.sub;
    const { id } = req.params;
    const row = await service.getMealPlan(id, userId);
    if (!row) return res.status(404).json({ success: false, message: 'Not found' });
    return res.json({ success: true, data: row });
  } catch (err) {
    next(err);
  }
}

export async function updateMealPlan(req, res, next) {
  try {
    const userId = req.user && req.user.sub;
    const { id } = req.params;
    const payload = req.body;
    const row = await service.updateMealPlan(id, { userId, ...payload });
    return res.json({ success: true, message: 'Meal plan updated', data: row });
  } catch (err) {
    next(err);
  }
}

export async function deleteMealPlan(req, res, next) {
  try {
    const userId = req.user && req.user.sub;
    const { id } = req.params;
    await service.deleteMealPlan(id, userId);
    return res.json({ success: true, message: 'Meal plan deleted' });
  } catch (err) {
    next(err);
  }
}
