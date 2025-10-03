import * as svc from '../services/communityService.js';

export async function feed(req, res, next) {
  try {
    const userId = req.user && req.user.sub;
    const { limit, offset } = req.query;
    const rows = await svc.getFeed(userId, { limit: Number(limit) || 20, offset: Number(offset) || 0 });
    return res.json({ success: true, data: rows });
  } catch (err) {
    next(err);
  }
}

export async function follow(req, res, next) {
  try {
    const followerId = req.user && req.user.sub;
    const { userId } = req.body || {};
    const row = await svc.followUser(followerId, userId);
    return res.status(201).json({ success: true, data: row });
  } catch (err) {
    next(err);
  }
}

export async function unfollow(req, res, next) {
  try {
    const followerId = req.user && req.user.sub;
    const { userId } = req.body || {};
    await svc.unfollowUser(followerId, userId);
    return res.json({ success: true });
  } catch (err) {
    next(err);
  }
}

export async function recipeStats(req, res, next) {
  try {
    const { id } = req.params;
    const data = await svc.getRecipeStats(id);
    return res.json({ success: true, data });
  } catch (err) { next(err); }
}

export async function trending(req, res, next) {
  try {
    const { limit } = req.query;
    const data = await svc.getTrending({ limit: Number(limit) || 10 });
    return res.json({ success: true, data });
  } catch (err) { next(err); }
}

export async function leaderboard(req, res, next) {
  try {
    const { limit } = req.query;
    const data = await svc.getLeaderboard({ limit: Number(limit) || 10 });
    return res.json({ success: true, data });
  } catch (err) { next(err); }
}