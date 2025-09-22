import db from '../db/db.js';
import { ingredientSubstitutions } from '../db/schema.js';
import { v4 as uuidv4 } from 'uuid';
import { eq } from 'drizzle-orm';

export async function list(req, res, next) {
  try {
    const rows = await db.select().from(ingredientSubstitutions);
    return res.json({ success: true, data: rows });
  } catch (err) {
    next(err);
  }
}

export async function create(req, res, next) {
  try {
    const { matchPattern, replaceWith, region, unitAware, notes } = req.body || {};
    if (!matchPattern || !replaceWith) return res.status(400).json({ success: false, message: 'matchPattern and replaceWith required' });
    const id = uuidv4();
    const [row] = await db.insert(ingredientSubstitutions).values({ id, matchPattern, replaceWith, region, unitAware: !!unitAware, notes }).returning();
    return res.status(201).json({ success: true, data: row });
  } catch (err) {
    next(err);
  }
}

export async function update(req, res, next) {
  try {
    const { id } = req.params;
    const { matchPattern, replaceWith, region, unitAware, notes } = req.body || {};
    const [existing] = await db.select().from(ingredientSubstitutions).where(eq(ingredientSubstitutions.id, id));
    if (!existing) return res.status(404).json({ success: false, message: 'Not found' });
    const updated = await db.update(ingredientSubstitutions).set({ matchPattern, replaceWith, region, unitAware: !!unitAware, notes }).where(eq(ingredientSubstitutions.id, id)).returning();
    return res.json({ success: true, data: updated[0] });
  } catch (err) {
    next(err);
  }
}

export async function remove(req, res, next) {
  try {
    const { id } = req.params;
    await db.delete(ingredientSubstitutions).where(eq(ingredientSubstitutions.id, id));
    return res.json({ success: true, message: 'Deleted' });
  } catch (err) {
    next(err);
  }
}

export default { list, create, update, remove };
