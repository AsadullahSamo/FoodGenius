import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import authRoutes from './routes/auth.js';
import recipesRoutes from './routes/recipes.js';
import mealPlansRoutes from './routes/mealPlans.js';
import socialSharesRoutes from './routes/socialShares.js';
import nutritionRoutes from './routes/nutrition.js';
import achievementsRoutes from './routes/achievements.js';
import ingredientImpactsRoutes from './routes/ingredientImpacts.js';
import errorHandler from './middleware/errorHandler.js';

const app = express();

app.use(helmet());
app.use(express.json({ limit: '10kb' }));

const corsOrigin = process.env.CORS_ORIGIN || '*';
app.use(cors({ origin: corsOrigin }));

const limiter = rateLimit({
  // make rate limit parameters configurable so tests can override via env
  windowMs: Number(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
  max: Number(process.env.RATE_LIMIT_MAX) || 100,
  standardHeaders: true,
  legacyHeaders: false,
});
app.use(limiter);

app.use('/api/auth', authRoutes);
app.use('/api/recipes', recipesRoutes);
app.use('/api/meal-plans', mealPlansRoutes);
app.use('/api/social-shares', socialSharesRoutes);
app.use('/api/nutrition', nutritionRoutes);
app.use('/api/achievements', achievementsRoutes);
app.use('/api/ingredient-impacts', ingredientImpactsRoutes);

app.get('/health', (req, res) => res.json({ status: 'ok' }));

app.use(errorHandler);

export default app;
