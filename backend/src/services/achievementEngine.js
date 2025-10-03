import db from '../db/db.js';
import { userAchievements, socialShares, recipeReviews } from '../db/schema.js';
import { and, eq } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';

const SHARE_MILESTONES = [1, 5, 10, 25];
const REVIEW_MILESTONES = [1, 5, 10, 25];

async function hasAchievement(userId, achievementType) {
  const rows = await db.select().from(userAchievements).where(and(eq(userAchievements.userId, userId), eq(userAchievements.achievementType, achievementType)));
  return Array.isArray(rows) && rows.length > 0;
}

async function award(userId, { achievementType, milestoneReached, socialSharesCount = 0, challengeCompleted = false }) {
  const [row] = await db.insert(userAchievements).values({ id: uuidv4(), userId, achievementType, milestoneReached, socialSharesCount, challengeCompleted }).returning();
  return row || { id: uuidv4(), userId, achievementType, milestoneReached, socialSharesCount, challengeCompleted };
}

export async function checkAndAwardOnShare(userId) {
  try {
    const shares = await db.select().from(socialShares).where(eq(socialShares.userId, userId));
    const count = shares?.length || 0;
    if (count === 0) return null;
    // Check progressive milestones
    for (const m of SHARE_MILESTONES) {
      if (count >= m) {
        const key = m === 1 ? 'first_share' : `shares_${m}`;
        if (!(await hasAchievement(userId, key))) {
          return await award(userId, {
            achievementType: key,
            milestoneReached: m === 1 ? 'First social share' : `${m} social shares`,
            socialSharesCount: count,
          });
        }
      }
    }
    return null;
  } catch {
    return null;
  }
}

export async function checkAndAwardOnReview(userId) {
  try {
    const reviews = await db.select().from(recipeReviews).where(eq(recipeReviews.userId, userId));
    const count = reviews?.length || 0;
    if (count === 0) return null;
    for (const m of REVIEW_MILESTONES) {
      if (count >= m) {
        const key = m === 1 ? 'first_review' : `reviews_${m}`;
        if (!(await hasAchievement(userId, key))) {
          return await award(userId, {
            achievementType: key,
            milestoneReached: m === 1 ? 'First recipe review' : `${m} recipe reviews`,
          });
        }
      }
    }
    return null;
  } catch {
    return null;
  }
}