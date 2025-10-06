import express from 'express';
import fetch from 'node-fetch';

const router = express.Router();

router.get('/', async (req, res) => {
  const imageUrl = req.query.url;

  if (!imageUrl) return res.status(400).send('Missing image URL');

  try {
    const response = await fetch(imageUrl);
    console.log('Proxy fetch status:', response.status);

    const contentType = response.headers.get('content-type');
    console.log('Proxy fetch content-type:', contentType);


    const arrayBuf = await response.arrayBuffer();
    const view = new Uint8Array(arrayBuf).slice(0, 20);
    console.log('First bytes of image buffer:', view);

    if (!contentType.startsWith('image/')) {
      return res.status(400).send('Invalid image content');
    }

    const imageBuffer = await response.arrayBuffer();

    res.set('Content-Type', contentType);
    res.set('Cache-Control', 'public, max-age=86400'); // Cache 1 day
    res.send(Buffer.from(imageBuffer));
  } catch (err) {
    console.error('Image proxy failed:', err);
    res.status(500).send('Proxy failed');
  }
});

export default router;
