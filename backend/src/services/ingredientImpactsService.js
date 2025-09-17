import { v4 as uuidv4 } from 'uuid';
import db from '../db/db.js';
import { eq } from 'drizzle-orm';
import { ingredientImpacts } from '../db/schema.js';
import { refreshImpactCache } from './sustainabilityService.js';

export async function createImpact({ ingredientName, co2PerUnit, unit = 'unit' }) {
  const id = uuidv4();
  const [row] = await db.insert(ingredientImpacts).values({ id, ingredientName, co2PerUnit, unit }).returning();
  try { await refreshImpactCache(); } catch (e) { /* ignore */ }
  return row;
}

export async function listImpacts({ limit = 100, offset = 0 } = {}) {
  const rows = await db.select().from(ingredientImpacts).orderBy(ingredientImpacts.ingredientName).limit(limit).offset(offset);
  return rows;
}

export async function getImpactByName(name) {
  const [row] = await db.select().from(ingredientImpacts).where(eq(ingredientImpacts.ingredientName, name)).limit(1);
  return row || null;
}

export async function updateImpact(id, { ingredientName, co2PerUnit, unit }) {
  const data = {};
  if (ingredientName !== undefined) data.ingredientName = ingredientName;
  if (co2PerUnit !== undefined) data.co2PerUnit = co2PerUnit;
  if (unit !== undefined) data.unit = unit;
  if (Object.keys(data).length === 0) return null;
  const [row] = await db.update(ingredientImpacts).set(data).where(eq(ingredientImpacts.id, id)).returning();
  try { await refreshImpactCache(); } catch (e) { /* ignore */ }
  return row || null;
}

export async function deleteImpact(id) {
  await db.delete(ingredientImpacts).where(eq(ingredientImpacts.id, id));
  try { await refreshImpactCache(); } catch (e) { /* ignore */ }
  return true;
}

export default { createImpact, listImpacts, getImpactByName, updateImpact, deleteImpact };
