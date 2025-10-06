import crypto from 'crypto';
import path from 'path';
import fs from 'fs';
import { promises as fsp } from 'fs';
import fetch from 'node-fetch';

const ROOT = process.cwd();
const UPLOADS_DIR = path.join(ROOT, 'uploads');
const OG_DIR = path.join(UPLOADS_DIR, 'og');

function ensureDirsSync() {
  if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  if (!fs.existsSync(OG_DIR)) fs.mkdirSync(OG_DIR, { recursive: true });
}

function hashUrl(url) {
  return crypto.createHash('sha1').update(url).digest('hex');
}

function extFromContentType(ct) {
  if (!ct) return 'jpg';
  if (ct.includes('png')) return 'png';
  if (ct.includes('webp')) return 'webp';
  if (ct.includes('gif')) return 'gif';
  if (ct.includes('jpeg') || ct.includes('jpg')) return 'jpg';
  return 'jpg';
}

export async function getOrCreateCachedImage(url) {
  ensureDirsSync();
  const key = hashUrl(url);
  // Try any existing file with known extensions
  const exts = ['jpg', 'jpeg', 'png', 'webp', 'gif'];
  for (const ext of exts) {
    const candidate = path.join(OG_DIR, `${key}.${ext}`);
    try {
      const stat = await fsp.stat(candidate);
      if (stat.isFile() && stat.size > 0) {
        return { filename: path.basename(candidate), contentType: `image/${ext === 'jpg' ? 'jpeg' : ext}` };
      }
    } catch {}
  }

  // Fetch and cache
  const resp = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/115.0 Safari/537.36',
      'Referer': 'https://pixabay.com/'
    },
    redirect: 'follow',
  });
  if (!resp.ok) {
    throw new Error(`Failed to fetch image: ${resp.status}`);
  }
  const ct = resp.headers.get('content-type') || '';
  if (!ct.startsWith('image/')) {
    throw new Error('Unsupported content type for OG image');
  }
  const buf = Buffer.from(await resp.arrayBuffer());
  // Limit to ~5MB to avoid abuse
  if (buf.length > 5 * 1024 * 1024) {
    throw new Error('Image too large');
  }
  const ext = extFromContentType(ct);
  const dst = path.join(OG_DIR, `${key}.${ext}`);
  await fsp.writeFile(dst, buf);
  return { filename: path.basename(dst), contentType: ct };
}
