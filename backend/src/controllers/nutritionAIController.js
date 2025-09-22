import * as service from '../services/nutritionAIService.js';
import { v4 as uuidv4 } from 'uuid';
import db from '../db/db.js';
import { nutritionTracking } from '../db/schema.js';

export async function parseMeals(req, res, next) {
  try {
    const userId = req.user && req.user.sub;
    const { trackingDate, meals, context } = req.body;
    const out = await service.parseMeals({ userId, trackingDate, meals, context });

    // persist a nutrition_tracking row (minimal)
    try {
      const id = uuidv4();
      await db
        .insert(nutritionTracking)
        .values({
          id,
          userId,
          trackingDate: trackingDate ? new Date(trackingDate) : new Date(),
          mealsLogged: meals || [],
          aiCalculatedNutrition: out,
          source: 'ai',
        })
        .returning();
    } catch (err) {
      // log and continue; do not fail the primary request
      console.error('Failed to persist nutrition_tracking:', err);
    }

    return res.json({ success: true, data: out });
  } catch (err) {
    next(err);
  }
}

export async function getMockReport(req, res, next) {
  try {
    const userId = req.user && req.user.sub;
    const { from, to } = req.query;
    // Basic deterministic mock: sum last N entries if present else return zeroed report
    const data = await service.mockReport({ userId, from, to });
    return res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function getMockSuggestions(req, res, next) {
  try {
    const userId = req.user && req.user.sub;
    const { date } = req.query;
    const data = await service.mockSuggestions({ userId, date });
    return res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function getMockPatterns(req, res, next) {
  try {
    const userId = req.user && req.user.sub;
    const { from, to } = req.query;
    const data = await service.mockPatterns({ userId, from, to });
    return res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function getMockCalorieGuard(req, res, next) {
  try {
    const userId = req.user && req.user.sub;
    const { date } = req.query;
    const data = await service.mockCalorieGuard({ userId, date });
    return res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function getMockDeficiencies(req, res, next) {
  try {
    const userId = req.user && req.user.sub;
    const { from, to } = req.query;
    const data = await service.mockDeficiencies({ userId, from, to });
    return res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}
