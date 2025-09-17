import * as service from '../services/achievementsService.js';

export async function awardAchievement(req, res, next) {
  try {
    const userId = req.user && req.user.sub;
    const payload = req.body;
    const row = await service.awardAchievement({ userId, ...payload });
    return res.status(201).json({ success: true, message: 'Achievement awarded', data: row });
  } catch (err) {
    next(err);
  }
}

export async function listAchievements(req, res, next) {
  try {
    const userId = req.user && req.user.sub;
    const { limit, offset } = req.query;
    const rows = await service.listAchievements({ userId, limit: Number(limit) || 20, offset: Number(offset) || 0 });
    return res.json({ success: true, data: rows });
  } catch (err) {
    next(err);
  }
}
