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
  console.log(`📥 OG Share route hit for recipe ID: ${recipeId}`);

  let recipe = null;
  let imageUrl = `${VITE_APP_URL}/fallback-image.jpg`; // Fallback image if all else fails

  try {
    // Step 1: Fetch recipe safely
    const recipeRes = await fetch(`${BACKEND_API_URL}/${recipeId}`);
    const recipeText = await recipeRes.text();

    if (!recipeRes.ok) {
      console.warn(`⚠️ Recipe fetch failed (${recipeRes.status}): ${recipeText}`);
    } else {
      try {
        recipe = JSON.parse(recipeText);
        console.log('✅ Recipe fetched:', recipe.title);
      } catch (parseErr) {
        console.warn('⚠️ Failed to parse recipe JSON:', parseErr.message);
      }
    }

    // Step 2: Fetch image if recipe exists
    if (recipe?.title) {
      const pixabayUrl = `https://pixabay.com/api/?key=${PIXABAY_API_KEY}&q=${encodeURIComponent(recipe.title)}&image_type=photo`;

      try {
        const pixabayRes = await fetch(pixabayUrl);
        const pixabayJson = await pixabayRes.json();

        if (pixabayJson.hits && pixabayJson.hits.length > 0) {
          imageUrl = pixabayJson.hits[0].largeImageURL;
          console.log('🖼 Image found:', imageUrl);
        } else {
          console.warn('⚠️ No Pixabay image found for recipe');
        }
      } catch (pixabayErr) {
        console.warn('⚠️ Pixabay fetch failed:', pixabayErr.message);
      }
    }

    // Step 3: Generate HTML (with or without recipe)
    const title = recipe?.title || 'Recipe not found';
    const description = recipe?.description || 'This recipe may have been removed or is unavailable.';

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
