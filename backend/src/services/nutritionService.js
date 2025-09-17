import { v4 as uuidv4 } from 'uuid';
import db from '../db/db.js';
import { nutritionTracking } from '../db/schema.js';
import { eq } from 'drizzle-orm';
import { getRowUserId } from '../utils/dbUtils.js';

export async function createEntry({ userId, trackingDate, caloriesConsumed, mealsLogged }) {
  if (!trackingDate) {
    const err = new Error('trackingDate is required');
    err.status = 400;
    throw err;
  }
  if (!(trackingDate instanceof Date)) {
    trackingDate = new Date(trackingDate);
  }
  const id = uuidv4();
  const [row] = await db.insert(nutritionTracking).values({ id, userId, trackingDate, caloriesConsumed, mealsLogged: JSON.stringify(mealsLogged || []) }).returning();
  return row;
}

export async function listEntries({ userId, limit = 20, offset = 0 } = {}) {
  const rows = await db.select().from(nutritionTracking).where(eq(nutritionTracking.userId, userId)).limit(limit).offset(offset);
  return rows;
}

export async function getEntry(id, userId) {
  const [row] = await db.select().from(nutritionTracking).where(eq(nutritionTracking.id, id)).where(eq(nutritionTracking.userId, userId));
  return row || null;
}

export async function deleteEntry(id, userId) {
  const [existing] = await db.select().from(nutritionTracking).where(eq(nutritionTracking.id, id));
  if (!existing) {
    const err = new Error('Entry not found');
    err.status = 404;
    throw err;
  }
  const owner = getRowUserId(existing);
  if (owner !== userId) {
    const err = new Error('Forbidden');
    err.status = 403;
    throw err;
  }
  await db.delete(nutritionTracking).where(eq(nutritionTracking.id, id));
  return true;
}
