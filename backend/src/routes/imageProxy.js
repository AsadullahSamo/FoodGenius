import express from 'express';
import fetch from 'node-fetch';

const router = express.Router();

router.get('/proxy-image', async (req, res) => {
  const imageUrl = req.query.url;
  if (!imageUrl) return res.status(400).send('Missing image URL');

  try {
    const response = await fetch(imageUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 ' +
                      '(KHTML, like Gecko) Chrome/115.0.0.0 Safari/537.36',
        'Referer': 'https://pixabay.com/'
      },
      redirect: 'follow',
    });

    if (!response.ok) {
      console.error(`Proxy fetch failed: ${response.status} ${response.statusText}`);
      return res.status(404).send('Image not found');
    }

    const contentType = response.headers.get('content-type');
    if (!contentType || !contentType.startsWith('image')) {
      console.error('Proxy fetch returned non-image content');
      return res.status(400).send('Invalid image');
    }

    res.set('Content-Type', contentType);
    res.set('Cache-Control', 'public, max-age=86400');

    response.body.pipe(res);

  } catch (error) {
    console.error('Proxy fetch error:', error);
    res.status(500).send('Internal Server Error');
  }
});

export default router;
