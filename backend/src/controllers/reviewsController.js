import * as svc from '../services/reviewsService.js';

export async function create(req, res, next) {
  try {
    const userId = req.user && req.user.sub;
    const { id: recipeId } = req.params;
    const { rating, review, comment } = req.body || {};
    // accept either `review` (legacy) or `comment`
    const text = typeof comment === 'string' ? comment : review;
  const { row, awardedAchievement } = await svc.createReview(recipeId, { userId, rating: Number(rating), comment: text });
  return res.status(201).json({ success: true, data: row, awardedAchievement });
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

export async function update(req, res, next) {
  try {
    const userId = req.user && req.user.sub;
    const { reviewId } = req.params;
    const { rating, review, comment } = req.body || {};
    const text = typeof comment === 'string' ? comment : review;
    const row = await svc.updateReview(reviewId, userId, { rating: rating != null ? Number(rating) : undefined, comment: text });
    return res.json({ success: true, data: row });
  } catch (err) {
    next(err);
  }
}

export async function markHelpful(req, res, next) {
  try {
    const userId = req.user && req.user.sub;
    const { reviewId } = req.params;
    const { isHelpful } = req.body || {};
    const row = await svc.voteReviewHelpful(reviewId, userId, Boolean(isHelpful !== false));
    return res.json({ success: true, data: row });
  } catch (err) {
    next(err);
  }
}
