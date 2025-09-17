import { v4 as uuidv4 } from 'uuid';
import db from '../db/db.js';
import { userAchievements } from '../db/schema.js';
import { eq } from 'drizzle-orm';

export async function awardAchievement({ userId, achievementType, milestoneReached, socialSharesCount, challengeCompleted }) {
  const id = uuidv4();
  const [row] = await db.insert(userAchievements).values({ id, userId, achievementType, milestoneReached, socialSharesCount: socialSharesCount || 0, challengeCompleted: challengeCompleted || false }).returning();
  return row;
}

export async function listAchievements({ userId, limit = 20, offset = 0 } = {}) {
  const rows = await db.select().from(userAchievements).where(eq(userAchievements.userId, userId)).limit(limit).offset(offset);
  return rows;
}
