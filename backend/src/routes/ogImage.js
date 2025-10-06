import express from 'express';
import path from 'path';
import fs from 'fs';
import { getOrCreateCachedImage } from '../services/imageCacheService.js';

const router = express.Router();
const ROOT = process.cwd();
const OG_DIR = path.join(ROOT, 'uploads', 'og');

// Fetch-and-cache by source URL and return a stable, cacheable URL under /og-image/file/:name
router.get('/fetch', async (req, res) => {
  const url = req.query.url;
  if (!url || typeof url !== 'string') return res.status(400).json({ success: false, message: 'Missing url' });
  try {
    const { filename } = await getOrCreateCachedImage(url);
    // Point clients (including OG scrapers) to the file endpoint which is same-origin and cache-friendly
    const fileUrl = `${req.protocol}://${req.get('host')}/og-image/file/${filename}`;
    return res.json({ success: true, url: fileUrl });
  } catch (err) {
    return res.status(502).json({ success: false, message: err.message || 'Failed to cache image' });
  }
});

// Serve a cached image by filename
router.get('/file/:name', async (req, res) => {
  const name = req.params.name;
  const fp = path.join(OG_DIR, name);
  try {
    if (!fs.existsSync(fp)) return res.status(404).send('Not found');
    const stream = fs.createReadStream(fp);
    // naive content type based on extension
    const lc = name.toLowerCase();
    const ct = lc.endsWith('.png') ? 'image/png' : lc.endsWith('.webp') ? 'image/webp' : lc.endsWith('.gif') ? 'image/gif' : 'image/jpeg';
    res.set('Content-Type', ct);
    res.set('Cache-Control', 'public, max-age=2592000, immutable'); // 30 days
    stream.pipe(res);
  } catch (err) {
    return res.status(500).send('Server error');
  }
});

export default router;
