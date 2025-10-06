import dotenv from 'dotenv';
import express from 'express';
import prerender from 'prerender-node'
import sharePreviewRoutes from './routes/sharePreview.js';
import proxyImageRouter from './routes/imageProxy.js';
import ogImageRoutes from './routes/ogImage.js';
// ensure env vars are loaded when app is imported in tests
dotenv.config();
import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import authRoutes from './routes/auth.js';
import recipesRoutes from './routes/recipes.js';
import mealPlansRoutes from './routes/mealPlans.js';
import socialSharesRoutes from './routes/socialShares.js';
import nutritionRoutes from './routes/nutrition.js';
import nutritionAIRoutes from './routes/nutritionAI.js';
import achievementsRoutes from './routes/achievements.js';
import ingredientImpactsRoutes from './routes/ingredientImpacts.js';
import mealPlansAIRoutes from './routes/mealPlansAI.js';
import sustainabilityRoutes from './routes/sustainability.js';
import reviewsRoutes from './routes/reviews.js';
import substitutionsRoutes from './routes/substitutions.js';
import communityRoutes from './routes/community.js';
import moderationRoutes from './routes/moderation.js';
import errorHandler from './middleware/errorHandler.js';

const app = express();
// app.use(
//   prerender.set('prerenderToken', 'R9jZZCV8k7P5zfOdMx19')
// );
app.get('/robots.txt', (req, res) => {
  res.type('text/plain');
  res.send(`User-agent: facebookexternalhit
Allow: /

User-agent: *
Allow: /
`);
});

app.use((req, res, next) => {
  const ua = req.get('User-Agent') || '';
  if (
    (ua.includes('facebookexternalhit') || ua.includes('Facebot') || ua.includes('Twitterbot')) &&
    !req.url.startsWith('/share')
  ) {
    prerender(req, res, next);
  } else {
    next();
  }
});

app.use(helmet());
app.use(express.json({ limit: '10kb' }));

const corsOrigin = process.env.CORS_ORIGIN || '*';
app.use(cors({ origin: corsOrigin }));

const parsedWindowMs = Number(process.env.RATE_LIMIT_WINDOW_MS);
const parsedMax = Number(process.env.RATE_LIMIT_MAX);
const MAX_SAFE_WINDOW_MS = 2 ** 31 - 1; // Node timers clamp to signed 32-bit integers
const DEFAULT_WINDOW_MS = 15 * 60 * 1000;
const DEFAULT_MAX = 100;

const limiter = rateLimit({
  // make rate limit parameters configurable so tests can override via env
  windowMs: Number.isFinite(parsedWindowMs) && parsedWindowMs > 0
    ? Math.min(parsedWindowMs, MAX_SAFE_WINDOW_MS)
    : DEFAULT_WINDOW_MS,
  max: Number.isFinite(parsedMax) && parsedMax > 0 ? parsedMax : DEFAULT_MAX,
  standardHeaders: true,
  legacyHeaders: false,
});
app.use(limiter);

app.use('/api/auth', authRoutes);
app.use('/api/recipes', recipesRoutes);
app.use('/api/meal-plans', mealPlansRoutes);
app.use('/api/social-shares', socialSharesRoutes);
app.use('/api/nutrition', nutritionRoutes);
app.use('/api/nutrition/ai', nutritionAIRoutes);
app.use('/api/achievements', achievementsRoutes);
app.use('/api/ingredient-impacts', ingredientImpactsRoutes);
app.use('/api/meal-plans/ai', mealPlansAIRoutes);
app.use('/api/sustainability', sustainabilityRoutes);
app.use('/api/reviews', reviewsRoutes);
app.use('/api/substitutions', substitutionsRoutes);
app.use('/api/community', communityRoutes);
app.use('/api/moderation', moderationRoutes);
app.use('/share', sharePreviewRoutes);
app.use('/og-image', ogImageRoutes);
app.use('/', proxyImageRouter);


app.get('/health', (req, res) => res.json({ status: 'ok' }));

app.use(errorHandler);

export default app;
