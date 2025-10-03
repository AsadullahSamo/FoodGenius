import * as svc from '../services/contentModerationService.js';

export async function moderateReview(req, res, next) {
  try {
    const { reviewId } = req.params;
    const row = await svc.moderateReview(reviewId);
    return res.json({ success: true, data: row });
  } catch (err) { next(err); }
}

export async function bulkModerate(req, res, next) {
  try {
    const { limit } = req.query;
    const rows = await svc.bulkModerateRecent(Number(limit) || 100);
    return res.json({ success: true, data: rows });
  } catch (err) { next(err); }
}