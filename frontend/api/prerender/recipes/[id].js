export default async function handler(req, res) {
  try {
    const { id } = req.query || {};
    if (!id) {
      res.status(400).send('Missing recipe id');
      return;
    }

    const siteOrigin = process.env.SITE_ORIGIN || 'https://affordable-meals.vercel.app';
    const apiBase = process.env.API_URL || process.env.VITE_API_URL || 'https://affordablemeals.onrender.com/api';
    if (!apiBase) {
      // If API base is not configured, return a minimal fallback with site defaults
      const fallbackHtml = buildHtml({
        siteOrigin,
        url: `${siteOrigin}/recipes/${id}`,
        title: 'AffordableMeals - Discover Sustainable Recipes',
        description: 'Discover delicious and sustainable recipes with nutrition information and eco-friendly cooking tips.',
        image: `${siteOrigin}/AffordableMeals.png`,
        fbAppId: process.env.VITE_FB_APP_ID || process.env.FB_APP_ID,
      });
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.setHeader('X-OG-Source', 'prerender-fallback');
      res.setHeader('X-Recipe-Found', 'false');
      res.status(200).send(fallbackHtml);
      return;
    }

    let recipeRes = await fetch(`${apiBase.replace(/\/$/, '')}/recipes/${id}`, { headers: { 'Content-Type': 'application/json' } });
    if (!recipeRes.ok) {
      // Retry once in case of backend cold start
      await new Promise(r => setTimeout(r, 1500));
      recipeRes = await fetch(`${apiBase.replace(/\/$/, '')}/recipes/${id}`, { headers: { 'Content-Type': 'application/json' } });
    }
    if (!recipeRes.ok) {
      // Graceful fallback if API fails
      const fallbackHtml = buildHtml({
        siteOrigin,
        url: `${siteOrigin}/recipes/${id}`,
        title: 'AffordableMeals - Discover Sustainable Recipes',
        description: 'Discover delicious and sustainable recipes with nutrition information and eco-friendly cooking tips.',
        image: `${siteOrigin}/AffordableMeals.png`,
        fbAppId: process.env.VITE_FB_APP_ID || process.env.FB_APP_ID,
      });
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.status(200).send(fallbackHtml);
      return;
    }

    const data = await recipeRes.json();
    const recipe = (data && (data.data?.data || data.data || data.recipe || data)) || null;

    const title = recipe?.title || 'AffordableMeals - Delicious Recipe';
    const description = recipe?.description ||
      (recipe?.instructions ? `Check out this delicious ${title}! ${String(recipe.instructions).substring(0, 100)}...` : 'Discover delicious and sustainable recipes.');

    const rawImage = recipe?.imageUrl || null;
    const image = toAbsoluteUrl(rawImage, siteOrigin) || `${siteOrigin}/AffordableMeals.png`;

    const html = buildHtml({
      siteOrigin,
      url: `${siteOrigin}/recipes/${id}`,
      title,
      description,
      image: `${siteOrigin}/api/og2/recipes/${id}`,
      fbAppId: process.env.VITE_FB_APP_ID || process.env.FB_APP_ID,
    });

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('X-OG-Source', 'prerender');
    res.setHeader('X-Recipe-Found', String(Boolean(recipe)));
    res.status(200).send(html);
  } catch (err) {
    const siteOrigin = process.env.SITE_ORIGIN || 'https://affordable-meals.vercel.app';
    const html = buildHtml({
      siteOrigin,
      url: `${siteOrigin}${(req && req.url) || ''}`,
      title: 'AffordableMeals - Discover Sustainable Recipes',
      description: 'Discover delicious and sustainable recipes with nutrition information and eco-friendly cooking tips.',
      image: `${siteOrigin}/api/og2/recipes/${(req && req.query && req.query.id) || ''}`,
      fbAppId: process.env.VITE_FB_APP_ID || process.env.FB_APP_ID,
    });
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.status(200).send(html);
  }
}

function toAbsoluteUrl(url, origin) {
  if (!url) return null;
  if (/^https?:\/\//i.test(url)) return url;
  if (url.startsWith('/')) return `${origin}${url}`;
  return `${origin}/${url}`;
}

function escapeHtml(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildHtml({ siteOrigin, url, title, description, image, fbAppId }) {
  const esc = escapeHtml;
  const tags = [
    `<meta property=\"og:site_name\" content=\"AffordableMeals\" />`,
    `<meta property=\"og:title\" content=\"${esc(title)}\" />`,
    `<meta property=\"og:description\" content=\"${esc(description)}\" />`,
    `<meta property=\"og:image\" content=\"${esc(image)}\" />`,
    `<meta property=\"og:image:width\" content=\"1200\" />`,
    `<meta property=\"og:image:height\" content=\"630\" />`,
    `<meta property=\"og:image:alt\" content=\"${esc(title)}\" />`,
    `<meta property=\"og:type\" content=\"article\" />`,
    `<meta property=\"og:url\" content=\"${esc(url)}\" />`,
    `<meta property=\"og:locale\" content=\"en_US\" />`,
    `<meta name=\"twitter:card\" content=\"summary_large_image\" />`,
    `<meta name=\"twitter:title\" content=\"${esc(title)}\" />`,
    `<meta name=\"twitter:description\" content=\"${esc(description)}\" />`,
    `<meta name=\"twitter:image\" content=\"${esc(image)}\" />`
  ];
  if (fbAppId) tags.push(`<meta property="fb:app_id" content="${esc(fbAppId)}" />`);

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${esc(title)} | AffordableMeals</title>
  <link rel="canonical" href="${esc(url)}" />
  ${tags.join('\n  ')}
  <meta name="robots" content="index, follow" />
</head>
<body>
  <noscript>
    <meta http-equiv="refresh" content="0; url=${esc(url)}" />
  </noscript>
  <script>
    // For non-bots that somehow hit this endpoint, redirect to SPA route
    if (typeof navigator !== 'undefined') {
      var ua = navigator.userAgent || '';
      var isBot = /(bot|crawler|spider|facebookexternalhit|facebot|twitterbot|linkedinbot|slackbot|pinterest|discordbot|whatsapp|telegram|embedly|quora link preview|vkShare|W3C_Validator|redditbot|Applebot|bingbot|Googlebot|DuckDuckBot)/i.test(ua);
      if (!isBot) { window.location.replace('${esc(url)}'); }
    }
  </script>
</body>
</html>`;
}
