import crypto from 'crypto';
import db from '../db/db.js';
import { communityActivity, userFollowing, users } from '../db/schema.js';
import { and, desc, eq, inArray, gt } from 'drizzle-orm';
import { recipeReviews, socialShares } from '../db/schema.js';
import { getTrendingCache, setTrendingCache, getLeaderboardCache, setLeaderboardCache } from './communityCache.js';

// Configurable weights/decay via env
const HALF_LIFE_HOURS = Number(process.env.COMMUNITY_HALF_LIFE_HOURS || 12);
const CACHE_TTL_MS = Number(process.env.COMMUNITY_CACHE_TTL_MS || 60_000);
const LOOKBACK_TRENDING_DAYS = Number(process.env.COMMUNITY_TRENDING_LOOKBACK_DAYS || 14);
const LOOKBACK_LEADERBOARD_DAYS = Number(process.env.COMMUNITY_LEADERBOARD_LOOKBACK_DAYS || 30);
const W_REVIEW_BASE = Number(process.env.COMMUNITY_W_REVIEW_BASE || 5);
const W_REVIEW_RATING_FACTOR = Number(process.env.COMMUNITY_W_REVIEW_RATING_FACTOR || 0.4); // 0..2 extra
const W_SHARE_BASE = Number(process.env.COMMUNITY_W_SHARE_BASE || 4);
const W_SHARE_ENGAGE = Number(process.env.COMMUNITY_W_SHARE_ENGAGE || 0.1);
const W_HELPFUL = Number(process.env.COMMUNITY_W_HELPFUL || 2);
const W_ACHIEVEMENT = Number(process.env.COMMUNITY_W_ACHIEVEMENT || 3);
const SHARE_ENGAGE_CAP = Number(process.env.COMMUNITY_SHARE_ENGAGE_CAP || 50);

// Recency decay helper using half-life model (hours)
function decayByAge(createdAt, halfLifeHours = HALF_LIFE_HOURS) {
  try {
    const t = new Date(createdAt).getTime();
    const hours = Math.max(0, (Date.now() - t) / (1000 * 60 * 60));
    const lambda = Math.log(2) / halfLifeHours; // decay so that score halves every halfLifeHours
    return Math.exp(-lambda * hours);
  } catch {
    return 1; // if malformed date, no decay
  }
}

// Weighted score for activities
function scoreActivity(a) {
  const type = a.activityType;
  const meta = a.metadata || {};
  let base = 1;
  switch (type) {
    case 'review_created': {
      const rating = Number((meta && meta.rating) || 0);
      // Base + up to +2 for rating quality
      base = W_REVIEW_BASE + Math.max(0, Math.min(5, rating)) * W_REVIEW_RATING_FACTOR;
      // Helpful votes signal passthrough if provided on activity metadata
      if (typeof meta.helpfulnessVotes === 'number') {
        base += Math.min(10, meta.helpfulnessVotes) * 0.1;
      }
      break;
    }
    case 'recipe_shared': {
      const engagement = Number((meta && (meta.engagementCount || meta.engagement || 0)));
      base = W_SHARE_BASE + Math.min(SHARE_ENGAGE_CAP, engagement) * W_SHARE_ENGAGE;
      break;
    }
    case 'helpful_vote_given': {
      base = W_HELPFUL;
      break;
    }
    case 'achievement_earned': {
      base = W_ACHIEVEMENT;
      break;
    }
    default:
      base = 1;
  }
  const decay = decayByAge(a.createdAt);
  return base * decay;
}

export async function getFeed(userId, { limit = 20, offset = 0 } = {}) {
  // Get list of user IDs the current user follows (plus self)
  const followingRows = await db
    .select({ followingId: userFollowing.followingId })
    .from(userFollowing)
    .where(eq(userFollowing.followerId, userId));
  const followingIds = followingRows.map(r => r.followingId);
  const ids = [...new Set([userId, ...followingIds])];
  let q = db.select().from(communityActivity);
  if (ids.length) {
    q = q.where(inArray(communityActivity.userId, ids));
  }
  // Some test stubs may not support orderBy
  if (q.orderBy) q = q.orderBy(desc(communityActivity.createdAt));
  if (q.limit) q = q.limit(limit);
  if (q.offset) q = q.offset(offset);
  const rows = await q;
  return rows;
}

export async function followUser(followerId, followingId) {
  if (followerId === followingId) {
    const err = new Error('Cannot follow yourself');
    err.status = 400;
    throw err;
  }
  // upsert-like: try insert; if unique violation, just return ok
  try {
    const [row] = await db.insert(userFollowing).values({ id: crypto.randomUUID(), followerId, followingId }).returning();
    return row;
  } catch (e) {
    return { followerId, followingId };
  }
}

export async function unfollowUser(followerId, followingId) {
  const res = await db
    .delete(userFollowing)
    .where(and(eq(userFollowing.followerId, followerId), eq(userFollowing.followingId, followingId)));
  return res;
}

export async function getRecipeStats(recipeId) {
  const reviews = await db.select().from(recipeReviews).where(eq(recipeReviews.recipeId, recipeId));
  const count = reviews.length;
  const avgRating = count ? (reviews.reduce((s, r) => s + (r.rating || 0), 0) / count) : 0;
  const helpful = reviews.reduce((s, r) => s + (r.helpfulnessVotes || 0), 0);
  const shares = await db.select().from(socialShares).where(eq(socialShares.recipeId, recipeId));
  return { reviewCount: count, averageRating: Number(avgRating.toFixed(2)), helpfulVotes: helpful, shareCount: shares.length };
}

export async function getTrending({ limit = 10 } = {}) {
  const now = Date.now();
  const cache = getTrendingCache();
  if (cache.data && cache.expiresAt > now) {
    return cache.data.slice(0, limit);
  }
  // Look back a configurable window and cap rows for perf
  const since = new Date(Date.now() - LOOKBACK_TRENDING_DAYS * 24 * 60 * 60 * 1000);
  let q = db.select().from(communityActivity);
  if (q.where) q = q.where(gt(communityActivity.createdAt, since));
  if (q.orderBy) q = q.orderBy(desc(communityActivity.createdAt));
  if (q.limit) q = q.limit(1000);
  const rows = await q;
  const scored = (rows || []).map(r => ({ ...r, score: scoreActivity(r) }));
  scored.sort((a, b) => (b.score || 0) - (a.score || 0));
  setTrendingCache({ data: scored, expiresAt: now + CACHE_TTL_MS });
  return scored.slice(0, limit);
}

export async function getLeaderboard({ limit = 10 } = {}) {
  const now = Date.now();
  const cache = getLeaderboardCache();
  if (cache.data && cache.expiresAt > now) {
    return cache.data.slice(0, limit);
  }
  // Aggregate weighted scores per user over a rolling window
  const since = new Date(Date.now() - LOOKBACK_LEADERBOARD_DAYS * 24 * 60 * 60 * 1000);
  let q = db.select().from(communityActivity);
  if (q.where) q = q.where(gt(communityActivity.createdAt, since));
  if (q.orderBy) q = q.orderBy(desc(communityActivity.createdAt));
  if (q.limit) q = q.limit(2000);
  const rows = await q;
  const totals = new Map();
  for (const r of rows || []) {
    const s = scoreActivity(r);
    totals.set(r.userId, (totals.get(r.userId) || 0) + s);
  }
  const arr = Array.from(totals.entries()).map(([userId, score]) => ({ userId, score: Math.round(score * 100) / 100 }));
  arr.sort((a, b) => b.score - a.score);
  // Enrich with user display names
  const top = arr.slice(0, limit);
  const ids = top.map(e => e.userId);
  let nameRows = [];
  if (ids.length) {
    try {
      nameRows = await db.select({ id: users.id, name: users.name }).from(users).where(inArray(users.id, ids));
    } catch {
      nameRows = [];
    }
  }
  const nameMap = new Map((nameRows || []).map(r => [r.id, r.name]));
  const result = top.map(e => ({ ...e, displayName: nameMap.get(e.userId) || undefined }));
  setLeaderboardCache({ data: result, expiresAt: now + CACHE_TTL_MS });
  return result;
}