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
  return { id: user.id, name: user.name, email: user.email, createdAt: user.created_at || user.createdAt, currency: user.currency };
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
    const err = new Error('No account found with that email address');
    err.status = 401;
    throw err;
  }

  const matched = await bcrypt.compare(password, user.passwordHash);
  if (!matched) {
    const err = new Error('Incorrect password');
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
    dietary_preferences: user.dietaryPreferences,
    health_conditions: user.healthConditions,
    profile_completed: user.profileCompleted,
    sustainability_goal: user.sustainabilityGoal,
    currency: user.currency || 'USD',
  };
}

export async function updateProfile(userId, payload) {
  // allow partial updates — accept many profile fields and map to Drizzle schema names
  const {
    name,
    dietaryPreferences,
    healthConditions,
    sustainabilityGoal,
    weight,
    height,
    age,
    gender,
    originRegion,
    areaRegion,
    dailyCalorieTarget,
    profileCompleted,
  } = payload;

  const updates = {};
  if (name !== undefined) updates.name = name;
  if (dietaryPreferences !== undefined) updates.dietaryPreferences = dietaryPreferences;
  if (healthConditions !== undefined) updates.healthConditions = healthConditions;
  if (sustainabilityGoal !== undefined) updates.sustainabilityGoal = sustainabilityGoal;
  if (weight !== undefined) updates.weight = weight;
  if (height !== undefined) updates.height = height;
  if (age !== undefined) updates.age = age;
  if (gender !== undefined) updates.gender = gender;
  if (originRegion !== undefined) updates.originRegion = originRegion;
  if (areaRegion !== undefined) updates.areaRegion = areaRegion;
  if (dailyCalorieTarget !== undefined) updates.dailyCalorieTarget = dailyCalorieTarget;
  if (profileCompleted !== undefined) updates.profileCompleted = profileCompleted;
  if (payload.currency !== undefined) updates.currency = payload.currency;

  // If caller provided at least one profile field but didn't explicitly set profileCompleted,
  // mark profile as completed.
  const profileFieldsProvided = [
    weight,
    height,
    age,
    gender,
    originRegion,
    areaRegion,
    dailyCalorieTarget,
    dietaryPreferences,
    healthConditions,
    sustainabilityGoal,
    name,
  ].some((v) => v !== undefined && v !== null && !(Array.isArray(v) && v.length === 0));

  if (profileFieldsProvided && updates.profileCompleted === undefined) {
    updates.profileCompleted = true;
  }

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
    healthConditions: updated.healthConditions || updated.health_conditions,
    sustainabilityGoal: updated.sustainabilityGoal || updated.sustainability_goal,
    weight: updated.weight !== undefined ? parseFloat(updated.weight) : undefined,
    height: updated.height !== undefined ? parseFloat(updated.height) : undefined,
    age: updated.age,
    gender: updated.gender,
    originRegion: updated.originRegion || updated.origin_region,
    areaRegion: updated.areaRegion || updated.area_region,
    dailyCalorieTarget: updated.dailyCalorieTarget || updated.daily_calorie_target,
    profileCompleted: updated.profileCompleted || updated.profile_completed,
  };
}

export async function changePassword(userId, { currentPassword, newPassword }) {
  if (!newPassword || newPassword.length < 8) {
    const err = new Error('New password must be at least 8 characters');
    err.status = 400;
    throw err;
  }
  const [user] = await db.select().from(users).where(eq(users.id, userId));
  if (!user) {
    const err = new Error('User not found');
    err.status = 404;
    throw err;
  }
  const matched = await bcrypt.compare(currentPassword || '', user.passwordHash);
  if (!matched) {
    const err = new Error('Current password is incorrect');
    err.status = 401;
    throw err;
  }
  const passwordHash = await bcrypt.hash(newPassword, 10);
  await db.update(users).set({ passwordHash }).where(eq(users.id, userId));
  return { success: true };
}

export async function deleteAccount(userId) {
  const [existing] = await db.select().from(users).where(eq(users.id, userId));
  if (!existing) {
    const err = new Error('User not found');
    err.status = 404;
    throw err;
  }
  await db.delete(users).where(eq(users.id, userId));
  return { success: true };
}

export async function getAllUsers({ limit = 100, offset = 0 } = {}) {
  const userRows = await db.select({
    id: users.id,
    name: users.name,
    createdAt: users.createdAt
  }).from(users).limit(limit).offset(offset);
  
  return userRows.map(user => ({
    id: user.id,
    name: user.name,
    createdAt: user.createdAt
  }));
}
