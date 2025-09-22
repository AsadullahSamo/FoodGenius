import * as svc from '../services/sustainabilityService.js';
import db from '../db/db.js';
import { recipes } from '../db/schema.js';
import { and, gte, lte, inArray } from 'drizzle-orm';

export async function getMockReport(req, res, next) {
  try {
    const { from, to } = req.query;
    // Deterministic mock: compute a simple aggregate carbon footprint for all recipes (or 0 if DB not reachable)
    let rows = [];
    try {
      rows = await db.select().from(recipes);
    } catch (_) {
      rows = [];
    }
    let totalCarbon = 0;
    for (const r of rows) {
      const ings = Array.isArray(r.ingredients) ? r.ingredients : (r.ingredients ? JSON.parse(r.ingredients) : []);
      const { carbonFootprint } = svc.scoreRecipe(ings);
      totalCarbon += carbonFootprint;
    }
    const avgDailyScore = Math.max(0, Math.round(Math.max(0, 100 - totalCarbon / Math.max(1, rows.length))))
    return res.json({ success: true, data: { from: from || null, to: to || null, totalCarbon, avgDailyScore, note: 'Mock sustainability report' } });
  } catch (err) {
    next(err);
  }
}

export async function getMockSuggestions(req, res, next) {
  try {
    const { from, to } = req.query;
    const suggestions = [
      'Swap beef with beans once this week',
      'Add seasonal vegetables to reduce footprint',
      'Prefer baked over fried to cut oil use'
    ];
    return res.json({ success: true, data: { from: from || null, to: to || null, suggestions, note: 'Mock sustainability suggestions' } });
  } catch (err) {
    next(err);
  }
}

// Compare sustainability impacts across multiple recipe IDs
export async function compareRecipes(req, res, next) {
  try {
    const { recipeIds } = req.query;
    if (!recipeIds) {
      return res.status(400).json({ success: false, message: 'recipeIds query parameter is required (comma-separated)' });
    }
    const ids = String(recipeIds)
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (ids.length === 0) {
      return res.status(400).json({ success: false, message: 'No valid recipe IDs provided' });
    }

    let rows = [];
    try {
      rows = await db.select().from(recipes).where(inArray(recipes.id, ids));
    } catch (_) {
      rows = [];
    }
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'No recipes found for provided IDs' });
    }

    // Compute impacts
    const scored = rows.map((r) => {
      const ings = Array.isArray(r.ingredients) ? r.ingredients : (r.ingredients ? JSON.parse(r.ingredients) : []);
      const { carbonFootprint, sustainabilityScore } = svc.scoreRecipe(ings);
      return { id: r.id, title: r.title, impact: { carbonFootprint, sustainabilityScore } };
    });

    // Normalize carbon footprint (lower is better)
    const minC = Math.min(...scored.map((s) => Number(s.impact.carbonFootprint || 0)));
    const maxC = Math.max(...scored.map((s) => Number(s.impact.carbonFootprint || 0)));
    const compared = scored.map((s) => {
      const value = Number(s.impact.carbonFootprint || 0);
      const norm = maxC === minC ? 1 : (maxC - value) / (maxC - minC);
      return { ...s, normalized: { overall: Number(norm.toFixed(3)) } };
    });

    const ranking = [...compared]
      .sort((a, b) => b.normalized.overall - a.normalized.overall)
      .map((r, idx) => ({ rank: idx + 1, id: r.id, title: r.title, score: r.normalized.overall }));

    return res.json({ success: true, data: { compared, ranking, metric: 'carbonFootprint' } });
  } catch (err) {
    next(err);
  }
}
