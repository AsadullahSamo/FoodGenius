import express from 'express';
import fetch from 'node-fetch';
import { getOrCreateCachedImage } from '../services/imageCacheService.js';

const router = express.Router();

router.get('/:id', async (req, res) => {
  const recipeId = req.params.id;
  console.log(`📥 OG Share route hit for recipe ID: ${recipeId}`);

  try {
    const baseUrl = `${req.protocol}://${req.get('host')}`;
    const apiUrl = `${baseUrl}/api/recipes/${recipeId}`;
    console.log(`📡 Fetching recipe from: ${apiUrl}`);

    const response = await fetch(apiUrl);
    if (!response.ok) {
      console.error(`Failed to fetch recipe: ${response.status} ${response.statusText}`);
      return res.status(404).send('Recipe not found');
    }

    const json = await response.json();
    if (!json.success || !json.data) {
      console.error('Recipe API response missing data');
      return res.status(404).send('Recipe not found');
    }

    const recipe = json.data;
    console.log(`✅ Recipe fetched: ${recipe.title}`);

    // Sanitize description (strip tags, limit length)
    const description = recipe.instructions
      ? recipe.instructions.replace(/(<([^>]+)>)/gi, '').slice(0, 150)
      : 'Delicious recipe from AffordableMeals';

    // Build first-party OG image as a direct, cache-stable URL that returns bytes (no JSON)
    let ogImageUrl = '';
    if (recipe.imageUrl) {
      try {
        const { filename } = await getOrCreateCachedImage(recipe.imageUrl);
        ogImageUrl = `${baseUrl}/og-image/file/${filename}`;
      } catch (e) {
        console.warn('Falling back to proxy-image for OG due to cache fetch failure:', e?.message);
        ogImageUrl = `${baseUrl}/proxy-image?url=${encodeURIComponent(recipe.imageUrl)}`;
      }
    }
    const html = `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8" />
        <meta property="og:title" content="${escapeHtml(recipe.title)}" />
        <meta property="og:description" content="${escapeHtml(description)}" />
        ${ogImageUrl ? `<meta property="og:image" content="${ogImageUrl}" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />` : ''}
        <meta property="og:url" content="${baseUrl}/share/${recipe.id}" />
        <meta property="og:type" content="website" />
        <meta name="twitter:card" content="summary_large_image" />
        <title>${escapeHtml(recipe.title)} - AffordableMeals</title>
      </head>
      <body>
        <h1>${escapeHtml(recipe.title)}</h1>
        <p>Sharing recipe...</p>
      </body>
      </html>
    `;

    res.set('Content-Type', 'text/html');
    return res.send(html);
  } catch (error) {
    console.error('Error generating OG share page:', error);
    return res.status(500).send('Internal Server Error');
  }
});

// Helper to escape HTML to avoid XSS
function escapeHtml(text) {
  if (!text) return '';
  return text
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export default router;
