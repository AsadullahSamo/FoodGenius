import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import validator from 'validator';
import { v4 as uuidv4 } from 'uuid';
import db from '../db/db.js';
import { users } from '../db/schema.js';
import { eq } from 'drizzle-orm';

const JWT_SECRET = process.env.JWT_SECRET;
const JWT_EXPIRATION = process.env.JWT_EXPIRATION;

function formatUser(user) {
  return { id: user.id, name: user.name, email: user.email, createdAt: user.created_at || user.createdAt };
}

export async function register({ name, email, password }) {
  const errors = {};
  if (!name || name.trim().length === 0) errors.name = 'Name is required';
  if (!email || !validator.isEmail(email)) errors.email = 'Valid email is required';
  if (!password || password.length < 8) errors.password = 'Password must be at least 8 characters';
  if (Object.keys(errors).length) {
    const err = new Error('Validation failed');
    err.status = 400;
    err.errors = errors;
    throw err;
  }

  const existing = await db.select().from(users).where(eq(users.email, email));
  if (existing && existing.length) {
    const err = new Error('User with this email already exists');
    err.status = 409;
    throw err;
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const id = uuidv4();

  const [user] = await db.insert(users).values({ id, name, email, passwordHash }).returning();

  const token = jwt.sign({ sub: user.id, email: user.email }, JWT_SECRET, { expiresIn: JWT_EXPIRATION });

  return { user: formatUser(user), token };
}

export async function login({ email, password }) {
  const errors = {};
  if (!email || !validator.isEmail(email)) errors.email = 'Valid email is required';
  if (!password) errors.password = 'Password is required';
  if (Object.keys(errors).length) {
    const err = new Error('Validation failed');
    err.status = 400;
    err.errors = errors;
    throw err;
  }

  const [user] = await db.select().from(users).where(eq(users.email, email));
  if (!user) {
    const err = new Error('Invalid email or password');
    err.status = 401;
    throw err;
  }

  const matched = await bcrypt.compare(password, user.passwordHash);
  if (!matched) {
    const err = new Error('Invalid email or password');
    err.status = 401;
    throw err;
  }

  const token = jwt.sign({ sub: user.id, email: user.email }, JWT_SECRET, { expiresIn: JWT_EXPIRATION });

  return { user: formatUser(user), token };
}

export async function getProfile(userId) {
  const [user] = await db.select().from(users).where(eq(users.id, userId));
  if (!user) {
    const err = new Error('User not found');
    err.status = 404;
    throw err;
  }

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    createdAt: user.created_at || user.createdAt,
    weight: user.weight ? parseFloat(user.weight) : undefined,
    height: user.height ? parseFloat(user.height) : undefined,
    age: user.age,
    gender: user.gender,
    origin_region: user.originRegion,
    area_region: user.areaRegion,
    daily_calorie_target: user.dailyCalorieTarget,
    health_goals: user.healthGoals,
    dietary_preferences: user.dietaryPreferences,
    health_conditions: user.healthConditions,
    profile_completed: user.profileCompleted,
    cultural_preferences: user.culturalPreferences,
    sustainability_goals: user.sustainabilityGoals,
  };
}

export async function updateProfile(userId, { dietaryPreferences, culturalPreferences, healthConditions, sustainabilityGoals }) {
  // allow partial updates — use Drizzle schema property names (camelCase)
  const updates = {};
  if (dietaryPreferences !== undefined) updates.dietaryPreferences = dietaryPreferences;
  if (culturalPreferences !== undefined) updates.culturalPreferences = culturalPreferences;
  if (healthConditions !== undefined) updates.healthConditions = healthConditions;
  if (sustainabilityGoals !== undefined) updates.sustainabilityGoals = sustainabilityGoals;

  if (Object.keys(updates).length === 0) {
    const err = new Error('No valid fields to update');
    err.status = 400;
    throw err;
  }

  const [existing] = await db.select().from(users).where(eq(users.id, userId));
  if (!existing) {
    const err = new Error('User not found');
    err.status = 404;
    throw err;
  }

  const updatedRows = await db.update(users).set(updates).where(eq(users.id, userId)).returning();
  const updated = updatedRows[0];
  return {
    id: updated.id,
    name: updated.name,
    email: updated.email,
    createdAt: updated.created_at || updated.createdAt,
    dietaryPreferences: updated.dietaryPreferences || updated.dietary_preferences,
    culturalPreferences: updated.culturalPreferences || updated.cultural_preferences,
    healthConditions: updated.healthConditions || updated.health_conditions,
    sustainabilityGoals: updated.sustainabilityGoals || updated.sustainability_goals,
  };
}
