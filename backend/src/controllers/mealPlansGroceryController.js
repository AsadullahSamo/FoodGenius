import db from '../db/db.js';
import { mealPlans, recipes } from '../db/schema.js';
import { eq } from 'drizzle-orm';

function addToMap(map, name, qty) {
  const key = (name || '').toLowerCase();
  map[key] = (map[key] || 0) + (Number(qty) || 0);
}

export async function getGroceryList(req, res, next) {
  try {
    const { id } = req.params;
    const { from, to, days, format } = req.query;

    // If id is provided, fetch that single plan by id; otherwise support range by user and dates
    let plans = [];
    if (id) {
      const [plan] = await db.select().from(mealPlans).where(eq(mealPlans.id, id));
      if (!plan) return res.status(404).json({ success: false, message: 'Meal plan not found' });
      plans = [plan];
    } else {
      // fallback: fetch current user's plans within date window
      const userId = req.user && req.user.sub;
      if (!userId) return res.status(400).json({ success: false, message: 'User required for range queries' });
      let startDate = from ? new Date(from) : null;
      let endDate = to ? new Date(to) : null;
      if (!startDate && days) {
        startDate = new Date();
        startDate.setDate(startDate.getDate() - Number(days));
      }
      const q = db.select().from(mealPlans).where(eq(mealPlans.userId, userId));
      if (startDate) q.where(gte(mealPlans.planDate, startDate));
      if (endDate) q.where(lte(mealPlans.planDate, endDate));
      plans = await q;
    }

    const aggregate = {};
    for (const plan of plans) {
      const recipeIds = [plan.breakfastRecipeId, plan.lunchRecipeId, plan.dinnerRecipeId].filter(Boolean);
      for (const rId of recipeIds) {
        const [rec] = await db.select().from(recipes).where(eq(recipes.id, rId));
        if (!rec) continue;
        const ings = Array.isArray(rec.ingredients) ? rec.ingredients : (rec.ingredients ? JSON.parse(rec.ingredients) : []);
        for (const ing of ings) {
          addToMap(aggregate, ing.name || ing, ing.quantity || 1);
        }
      }
      // include snacks
      const snacks = Array.isArray(plan.snacks) ? plan.snacks : (plan.snacks ? JSON.parse(plan.snacks) : []);
      for (const s of snacks) {
        addToMap(aggregate, s.name || s, s.quantity || 1);
      }
    }

    const items = Object.entries(aggregate).map(([name, totalQuantity]) => ({ name, totalQuantity }));

    if (String(format || '').toLowerCase() === 'csv') {
      // build CSV
      const lines = ['name,totalQuantity'];
      for (const it of items) {
        lines.push(`${JSON.stringify(it.name)},${it.totalQuantity}`);
      }
      const csv = lines.join('\n');
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="grocery-list.csv"`);
      return res.send(csv);
    }

    return res.json({ success: true, data: { mealPlanCount: plans.length, items } });
  } catch (err) {
    next(err);
  }
}
