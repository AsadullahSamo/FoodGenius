import * as svc from '../services/reviewsService.js';

export async function create(req, res, next) {
  try {
    const userId = req.user && req.user.sub;
    const { id: recipeId } = req.params;
    const { rating, review } = req.body || {};
    const row = await svc.createReview(recipeId, { userId, rating: Number(rating), review });
    return res.status(201).json({ success: true, data: row });
  } catch (err) {
    next(err);
  }
}

export async function list(req, res, next) {
  try {
    const { id: recipeId } = req.params;
    const { limit, offset } = req.query;
    const rows = await svc.listReviews(recipeId, { limit: Number(limit) || 50, offset: Number(offset) || 0 });
    return res.json({ success: true, data: rows });
  } catch (err) {
    next(err);
  }
}

export async function remove(req, res, next) {
  try {
    const userId = req.user && req.user.sub;
    const { reviewId } = req.params;
    await svc.deleteReview(reviewId, userId);
    return res.json({ success: true });
  } catch (err) {
    next(err);
  }
}
