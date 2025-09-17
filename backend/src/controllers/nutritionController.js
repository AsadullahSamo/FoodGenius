import * as service from '../services/nutritionService.js';

export async function createEntry(req, res, next) {
  try {
    const userId = req.user && req.user.sub;
    const payload = req.body;
    const row = await service.createEntry({ userId, ...payload });
    return res.status(201).json({ success: true, message: 'Entry created', data: row });
  } catch (err) {
    next(err);
  }
}

export async function listEntries(req, res, next) {
  try {
    const userId = req.user && req.user.sub;
    const { limit, offset } = req.query;
    const rows = await service.listEntries({ userId, limit: Number(limit) || 20, offset: Number(offset) || 0 });
    return res.json({ success: true, data: rows });
  } catch (err) {
    next(err);
  }
}

export async function getEntry(req, res, next) {
  try {
    const userId = req.user && req.user.sub;
    const { id } = req.params;
    const row = await service.getEntry(id, userId);
    if (!row) return res.status(404).json({ success: false, message: 'Not found' });
    return res.json({ success: true, data: row });
  } catch (err) {
    next(err);
  }
}

export async function deleteEntry(req, res, next) {
  try {
    const userId = req.user && req.user.sub;
    const { id } = req.params;
    await service.deleteEntry(id, userId);
    return res.json({ success: true, message: 'Entry deleted' });
  } catch (err) {
    next(err);
  }
}
