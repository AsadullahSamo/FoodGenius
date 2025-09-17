import * as service from '../services/ingredientImpactsService.js';

export async function createImpact(req, res, next) {
  try {
    const { ingredientName, co2PerUnit, unit } = req.body;
    const row = await service.createImpact({ ingredientName, co2PerUnit, unit });
    return res.status(201).json({ success: true, data: row });
  } catch (err) {
    next(err);
  }
}

export async function listImpacts(req, res, next) {
  try {
    const { limit, offset } = req.query;
    const rows = await service.listImpacts({ limit: Number(limit) || 100, offset: Number(offset) || 0 });
    return res.json({ success: true, data: rows });
  } catch (err) {
    next(err);
  }
}

export async function getImpact(req, res, next) {
  try {
    const { name } = req.params;
    const row = await service.getImpactByName(name);
    if (!row) return res.status(404).json({ success: false, message: 'Not found' });
    return res.json({ success: true, data: row });
  } catch (err) {
    next(err);
  }
}

export async function updateImpact(req, res, next) {
  try {
    const { id } = req.params;
    const row = await service.updateImpact(id, req.body);
    if (!row) return res.status(404).json({ success: false, message: 'Not found' });
    return res.json({ success: true, data: row });
  } catch (err) {
    next(err);
  }
}

export async function deleteImpact(req, res, next) {
  try {
    const { id } = req.params;
    await service.deleteImpact(id);
    return res.json({ success: true });
  } catch (err) {
    next(err);
  }
}
