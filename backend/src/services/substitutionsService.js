import db from '../db/db.js';
import { ingredientSubstitutions } from '../db/schema.js';
import { inArray } from 'drizzle-orm';

export async function listSubstitutionsForRegion(region) {
  // if region is falsy, return global and all rows without region
  const rows = await db.select().from(ingredientSubstitutions).all();
  // filter by region match or global
  const key = String(region || 'global').toLowerCase().replace(/\s+/g, '_');
  return rows.filter(r => !r.region || String(r.region).toLowerCase().replace(/\s+/g,'_') === key || String(r.region).toLowerCase().replace(/\s+/g,'_') === 'global');
}

export function applySubstitutions(ingredients, substitutions) {
  if (!Array.isArray(ingredients)) return ingredients;
  const out = ingredients.map(ing => {
    let name = String(ing.name || ing || 'ingredient');
    for (const s of substitutions) {
      try {
        const patt = new RegExp(s.matchPattern, 'i');
        if (patt.test(name)) {
          name = name.replace(patt, s.replaceWith);
        }
      } catch (_e) {
        // fallback: substring match
        if (String(name).toLowerCase().includes(String(s.matchPattern).toLowerCase())) {
          name = String(name).toLowerCase().replace(String(s.matchPattern).toLowerCase(), s.replaceWith);
        }
      }
    }
    return { ...ing, name };
  });
  return out;
}

export default { listSubstitutionsForRegion, applySubstitutions };
