import crypto from 'crypto';
import db from '../db/db.js';
import { ingredientImpacts, nutritionTracking } from '../db/schema.js';
import { and, gte, lte, eq } from 'drizzle-orm';

// Minimal heuristic parser and calculator

function hashKey(s) {
  return crypto.createHash('sha256').update(s).digest('hex');
}

export async function parseMeals({ userId, trackingDate, meals = [], context = {} } = {}) {
  // Simple deterministic parser: split by commas, try to identify ingredient tokens
  const results = [];
  let totals = { calories: 0, protein_g: 0, fat_g: 0, carbs_g: 0, micros: {}, sustainability: { carbon_g: 0, score: 0 }, estimated_cost: 0 };

  for (const text of meals) {
    const parsed = simpleParse(text);
    // Lookup ingredient impacts for sustainability (best-effort)
    let co2 = 0;
    for (const ing of parsed.ingredientList) {
      try {
        const rows = await db.select().from(ingredientImpacts).where(ing.name && ing.name.length ? ingredientImpacts.ingredient_name.eq(ing.name.toLowerCase()) : ingredientImpacts.ingredient_name.eq(''));
        if (rows && rows.length) {
          // assume co2_per_unit is per unit; multiply by quantity if available
          const val = Number(rows[0].co2_per_unit || 0);
          co2 += val * (ing.amount || 1);
        }
      } catch (e) {
        // ignore DB lookup errors; continue with best-effort
      }
    }

    // Very small heuristic nutrition estimates (placeholder)
    const nutrition = { calories: 200, protein_g: 10, fat_g: 8, carbs_g: 25, micros: {} };

    const sustainability = { carbon_g: co2, water_liters: null, score: co2 > 0 ? Math.min(1, co2 / 1000) : 0 };
    const estimated_cost = 0;

    totals.calories += nutrition.calories;
    totals.protein_g += nutrition.protein_g;
    totals.fat_g += nutrition.fat_g;
    totals.carbs_g += nutrition.carbs_g;
    totals.sustainability.carbon_g += sustainability.carbon_g;
    totals.estimated_cost += estimated_cost;

    results.push({ text, parsed, nutrition, sustainability, estimated_cost });
  }

  return { trackingDate, meals: results, totals };
}

function simpleParse(text) {
  // crude parser: find tokens like '1 cup', 'medium', etc. This is a stub to be replaced with better parsing/AI.
  const ingredientList = [];
  const tokens = text.split(/,| and | & /i).map(t => t.trim()).filter(Boolean);
  for (const t of tokens) {
    // try to extract leading amount
    const m = t.match(/^([0-9/.]+)\s*(cup|cups|tbsp|tsp|g|kg|oz|ml|l|piece|slice|pcs|unit)?\s*(.*)$/i);
    if (m) {
      const amount = Number(m[1]) || 1;
      const unit = (m[2] || '').toLowerCase();
      const name = (m[3] || '').toLowerCase();
      ingredientList.push({ name: name || t.toLowerCase(), amount, unit });
    } else {
      // fallback: use whole token as ingredient name
      ingredientList.push({ name: t.toLowerCase(), amount: 1, unit: null });
    }
  }
  return { ingredientList, servings: 1 };
}

export async function mockReport({ userId, from, to }) {
  // Aggregate nutritionTracking.aiCalculatedNutrition.totals across date range when present
  const where = [];
  if (userId) where.push(eq(nutritionTracking.userId, userId));
  if (from) where.push(gte(nutritionTracking.trackingDate, new Date(from)));
  if (to) where.push(lte(nutritionTracking.trackingDate, new Date(to)));

  let rows = [];
  try {
    rows = await db.select().from(nutritionTracking).where(where.length ? and(...where) : undefined);
  } catch (_) {
    rows = [];
  }
  const totals = { calories: 0, protein_g: 0, fat_g: 0, carbs_g: 0, sustainability: { carbon_g: 0, score: 0 }, estimated_cost: 0 };
  for (const r of rows) {
    const ai = r.aiCalculatedNutrition;
    if (ai && ai.totals) {
      totals.calories += ai.totals.calories || 0;
      totals.protein_g += ai.totals.protein_g || 0;
      totals.fat_g += ai.totals.fat_g || 0;
      totals.carbs_g += ai.totals.carbs_g || 0;
      totals.sustainability.carbon_g += (ai.totals.sustainability && ai.totals.sustainability.carbon_g) || 0;
      totals.estimated_cost += ai.totals.estimated_cost || 0;
    }
  }
  return {
    from: from || null,
    to: to || null,
    totals,
    entriesAnalyzed: rows.length,
    notes: 'Mock report. Values aggregated from stored AI-calculated entries when available.'
  };
}

export async function mockSuggestions({ userId, date }) {
  // Deterministic mock suggestions based on weekday and basic calorie target if present
  const weekday = new Date(date || Date.now()).getDay();
  const suggestions = [
    'Add a serving of seasonal vegetables',
    'Swap red meat with legumes once this week',
    'Consider a yogurt snack to boost protein',
  ];
  return {
    date: date || new Date().toISOString().slice(0, 10),
    suggestions,
    rationale: 'Mock suggestions for demo; no external AI used.',
    weekday,
  };
}

export async function mockPatterns({ userId, from, to }) {
  // Very simple trend: compute average calories per day and a naive meal count
  const where = [];
  if (userId) where.push(eq(nutritionTracking.userId, userId));
  if (from) where.push(gte(nutritionTracking.trackingDate, new Date(from)));
  if (to) where.push(lte(nutritionTracking.trackingDate, new Date(to)));
  let rows = [];
  try {
    rows = await db.select().from(nutritionTracking).where(where.length ? and(...where) : undefined);
  } catch (_) {
    rows = [];
  }
  let days = new Set();
  let totalCalories = 0;
  let mealCount = 0;
  for (const r of rows) {
    const day = r.trackingDate ? String(r.trackingDate) : null;
    if (day) days.add(day);
    const ai = r.aiCalculatedNutrition;
    if (ai && ai.totals) {
      totalCalories += ai.totals.calories || 0;
    }
    const meals = (ai && Array.isArray(ai.meals)) ? ai.meals.length : 0;
    mealCount += meals;
  }
  const dayCount = days.size || 1;
  const avgCaloriesPerDay = Math.round(totalCalories / dayCount);
  const avgMealsPerDay = Number((mealCount / dayCount).toFixed(1));
  return {
    from: from || null,
    to: to || null,
    averages: { caloriesPerDay: avgCaloriesPerDay, mealsPerDay: avgMealsPerDay },
    notes: 'Mock patterns. For demo only.'
  };
}

export async function mockCalorieGuard({ userId, date }) {
  // Compare mock total vs user target (if available); suggest simple swaps
  let target = 2000; // default
  try {
    // In a future version, load user.dailyCalorieTarget from users table
  } catch (_) {}
  const report = await mockReport({ userId, from: date, to: date });
  const total = report.totals.calories || 0;
  const overBy = Math.max(0, total - target);
  const underBy = Math.max(0, target - total);
  const suggestions = overBy > 0
    ? ['Reduce portion by 20%', 'Swap sugary drink for water', 'Replace fried item with baked version']
    : ['Add a fruit snack', 'Include a yogurt for protein', 'Consider nuts for healthy fats'];
  return { date: date || null, target, total, overBy, underBy, suggestions, note: 'Mock calorie guard.' };
}

export async function mockDeficiencies({ userId, from, to }) {
  // Very naive heuristic: if avg protein < 50g/day, suggest protein-rich meals; similarly for iron/vitamin C (not actually computed here)
  const pat = await mockPatterns({ userId, from, to });
  const lowProtein = (pat.averages && pat.averages.caloriesPerDay) ? pat.averages.caloriesPerDay < 1600 : false;
  const suggestions = [];
  if (lowProtein) suggestions.push('Add lentil curry (dal)', 'Include yogurt or paneer', 'Consider grilled chicken or beans');
  suggestions.push('Add citrus fruit for Vitamin C');
  return { from: pat.from, to: pat.to, possibleDeficiencies: ['protein', 'vitamin_c'], suggestions, note: 'Mock deficiencies (heuristic only).' };
}
