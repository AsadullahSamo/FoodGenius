import express from 'express';
import fetch from 'node-fetch';

const router = express.Router();

const VITE_APP_URL = 'https://affordable-meals.vercel.app';
const BACKEND_API_URL = 'https://affordablemeals.onrender.com/api/recipes';

const escapeHtml = (str = '') =>
  str.replace(/&/g, '&amp;')
     .replace(/</g, '&lt;')
     .replace(/>/g, '&gt;')
     .replace(/"/g, '&quot;')
     .replace(/'/g, '&#039;');

router.get('/:id', async (req, res) => {
  const recipeId = req.params.id;
  console.log(`📥 OG Share route hit for recipe ID: ${recipeId}`);

  let recipe = null;
  let imageUrl = `${VITE_APP_URL}/fallback-image.jpg`; // Default fallback image

  try {
    // Step 1: Fetch recipe data from your backend API
    const recipeUrl = `${BACKEND_API_URL}/${recipeId}`;
    console.log(`📡 Fetching recipe from: ${recipeUrl}`);

    const recipeRes = await fetch(recipeUrl);
    const recipeText = await recipeRes.text();

    console.log('📨 Raw response from recipe API:', recipeText);

    if (!recipeRes.ok) {
      console.warn(`⚠️ Recipe fetch failed (${recipeRes.status}): ${recipeText}`);
    } else {
      const parsed = JSON.parse(recipeText);
      console.log('📦 Parsed recipe response:', parsed);

      recipe = parsed?.data;
      if (!recipe) {
        throw new Error('Missing `data` in response');
      }

      console.log('✅ Recipe fetched:', recipe.title);

      // Step 2: Use stored image URL from recipe if available
      if (recipe.imageUrl) {
        imageUrl = recipe.imageUrl;
        console.log('🖼 Using stored image URL from DB:', imageUrl);
      } else {
        console.warn('⚠️ No stored image URL found, using fallback image');
      }
    }

    // Step 3: Generate OG HTML for sharing
    const title = recipe?.title || 'Recipe not found';
    const description = recipe?.instructions?.slice(0, 150) || 'This recipe may have been removed or is unavailable.';

    const ogHtml = `
      <!DOCTYPE html>
      <html lang="en">
        <head>
          <meta charset="UTF-8" />
          <title>${escapeHtml(title)}</title>
          <meta property="og:title" content="${escapeHtml(title)}" />
          <meta property="og:description" content="${escapeHtml(description)}" />
          <meta property="og:image" content="${imageUrl}" />
          <meta property="og:type" content="article" />
          <meta property="og:url" content="${VITE_APP_URL}/recipes/${recipeId}" />
          ${
            recipe
              ? `<meta http-equiv="refresh" content="0; url=${VITE_APP_URL}/recipes/${recipeId}" />`
              : ''
          }
        </head>
        <body>
          ${
            recipe
              ? `<p>Redirecting to <a href="${VITE_APP_URL}/recipes/${recipeId}">recipe page</a>...</p>`
              : `<h1>Recipe not found</h1><p>This recipe may not exist or is unavailable.</p>`
          }
        </body>
      </html>
    `;

    res.set('Content-Type', 'text/html');
    res.send(ogHtml);
  } catch (err) {
    console.error('❌ Unexpected error in OG route:', err);
    res.status(500).send(`Error generating share preview: ${err.message}`);
  }
});

export default router;
