import express from 'express';
import fetch from 'node-fetch';

const router = express.Router();

const VITE_APP_URL = 'https://affordable-meals.vercel.app';
const PIXABAY_API_KEY = process.env.PIXABAY_API_KEY;
const BACKEND_API_URL = 'https://affordablemeals.onrender.com/api/recipes';

const escapeHtml = (str = '') =>
  str.replace(/&/g, '&amp;')
     .replace(/</g, '&lt;')
     .replace(/>/g, '&gt;')
     .replace(/"/g, '&quot;')
     .replace(/'/g, '&#039;');

router.get('/:id', async (req, res) => {
  const recipeId = req.params.id;

  try {
    // Step 1: Fetch the recipe
    const recipeRes = await fetch(`${BACKEND_API_URL}/${recipeId}`);
    if (!recipeRes.ok) throw new Error('Failed to fetch recipe');
    const recipe = await recipeRes.json();

    // Step 2: Get image from Pixabay
    const pixabayRes = await fetch(
      `https://pixabay.com/api/?key=${PIXABAY_API_KEY}&q=${encodeURIComponent(recipe.title)}&image_type=photo`
    );
    const pixabayData = await pixabayRes.json();
    const imageUrl = pixabayData?.hits?.[0]?.largeImageURL || `${VITE_APP_URL}/fallback-image.jpg`;

    // Step 3: Construct OG HTML
    const ogHtml = `
      <!DOCTYPE html>
      <html lang="en">
        <head>
          <meta charset="UTF-8" />
          <title>${escapeHtml(recipe.title)}</title>
          <meta property="og:title" content="${escapeHtml(recipe.title)}" />
          <meta property="og:description" content="${escapeHtml(recipe.description || '')}" />
          <meta property="og:image" content="${imageUrl}" />
          <meta property="og:type" content="article" />
          <meta property="og:url" content="${VITE_APP_URL}/recipes/${recipeId}" />
          <meta http-equiv="refresh" content="0; url=${VITE_APP_URL}/recipes/${recipeId}" />
        </head>
        <body>
          <p>Redirecting to <a href="${VITE_APP_URL}/recipes/${recipeId}">recipe page</a>...</p>
        </body>
      </html>
    `;

    res.set('Content-Type', 'text/html');
    res.send(ogHtml);

  } catch (err) {
    console.error('Error generating OG share page:', err);
    res.status(500).send('Error generating share preview.');
  }
});

export default router;
