// Simple sustainability scoring service
// Ingredient impact default values (kg CO2 per unit) — used as fallback
const DEFAULT_IMPACT = {
  beef: 27.0,
  lamb: 39.2,
  pork: 12.1,
  chicken: 6.9,
  rice: 2.7,
  potato: 0.2,
  tomato: 1.1,
  lettuce: 0.5,
  beans: 2.0,
  milk: 3.2,
  egg: 4.8,
  fish: 6.1,
};

import db from '../db/db.js';

let impactCache = null; // { name -> co2_per_unit }

async function loadImpactsFromDb() {
  try {
    const res = await db.execute('SELECT ingredient_name, co2_per_unit FROM ingredient_impacts');
    const rows = res.rows || [];
    const map = {};
    for (const r of rows) {
      if (r.ingredient_name && r.co2_per_unit !== undefined) {
        map[String(r.ingredient_name).toLowerCase()] = Number(r.co2_per_unit);
      }
    }
    impactCache = map;
  } catch (err) {
    // if DB not available, leave cache null and fallback to DEFAULT_IMPACT
    impactCache = null;
  }
}

export async function refreshImpactCache() {
  impactCache = null;
  await loadImpactsFromDb();
}

function getImpactForName(name) {
  const keyName = (name || '').toLowerCase();
  if (impactCache) {
    // exact or substring match
    if (impactCache[keyName] !== undefined) return impactCache[keyName];
    const foundKey = Object.keys(impactCache).find(k => keyName.includes(k));
    if (foundKey) return impactCache[foundKey];
  }
  // fallback to DEFAULT_IMPACT
  const foundDef = Object.keys(DEFAULT_IMPACT).find(k => keyName.includes(k));
  return foundDef ? DEFAULT_IMPACT[foundDef] : 1.0;
}

export function scoreRecipe(ingredients = []) {
  // ingredients: array of { name, quantity }
  let sustainabilityScore = 0;
  let carbonFootprint = 0;

  for (const ing of ingredients) {
    const name = (ing.name || '').toLowerCase();
    const qty = Number(ing.quantity || 1);
    const impact = getImpactForName(name);
    carbonFootprint += impact * qty;
  }

  // sustainabilityScore: lower carbon -> higher score; normalize to 0-100
  sustainabilityScore = Math.max(0, Math.round(Math.max(0, 100 - carbonFootprint)));

  return { sustainabilityScore, carbonFootprint };
}

export async function scoreMealPlan(mealPlan = {}, recipes = []) {
  // mealPlan may include recipe ids; recipes is array of recipe objects with ingredients
  // Aggregate recipe footprints
  let totalCarbon = 0;
  for (const r of recipes) {
    const ingredients = r.ingredients || [];
    const parsed = Array.isArray(ingredients) ? ingredients : (ingredients ? JSON.parse(ingredients) : []);
    const { carbonFootprint } = scoreRecipe(parsed);
    totalCarbon += carbonFootprint;
  }
  const dailySustainabilityScore = Math.max(0, Math.round(Math.max(0, 100 - totalCarbon)));
  return { dailySustainabilityScore, carbonFootprint: totalCarbon };
}

// initialize cache asynchronously but don't block startup
loadImpactsFromDb().catch(() => {});

export default { scoreRecipe, scoreMealPlan, refreshImpactCache };
