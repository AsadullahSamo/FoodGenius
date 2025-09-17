import * as service from '../services/socialSharesService.js';

export async function createShare(req, res, next) {
  try {
    const userId = req.user && req.user.sub;
    const payload = req.body;
    const row = await service.createShare({ userId, ...payload });
    return res.status(201).json({ success: true, message: 'Share recorded', data: row });
  } catch (err) {
    next(err);
  }
}

export async function listShares(req, res, next) {
  try {
    const userId = req.user && req.user.sub;
    const { limit, offset } = req.query;
    const rows = await service.listShares({ userId, limit: Number(limit) || 20, offset: Number(offset) || 0 });
    return res.json({ success: true, data: rows });
  } catch (err) {
    next(err);
  }
}
