import request from 'supertest';
import { jest } from '@jest/globals';
import app from '../src/app.js';
import db from '../src/db/db.js';
import { users } from '../src/db/schema.js';
import pg from 'pg';
import { eq } from 'drizzle-orm';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

describe('Security tests', () => {
  test('Password is hashed in DB', async () => {
    const email = `hash+${Date.now()}@example.com`;
    const password = 'password123';
    const res = await request(app).post('/api/auth/register').send({ name: 'HashTest', email, password });
    expect(res.status).toBe(201);
  // query DB directly for the user using pg (drizzle select sometimes
  // returns different shapes in tests)
  const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
  const q = await pool.query('SELECT password_hash FROM users WHERE email = $1', [email]);
  const row = q.rows[0];
  await pool.end();
  expect(row).toBeDefined();
  expect(row.password_hash).toBeDefined();
  // ensure it's not stored as plain text
  expect(row.password_hash).not.toBe(password);
  // bcrypt compare should succeed
  const ok = await bcrypt.compare(password, row.password_hash);
  expect(ok).toBe(true);
  });

  test('JWT payload contains sub and email and invalid token rejected', async () => {
    const email = `jwt+${Date.now()}@example.com`;
    const password = 'password123';
    const reg = await request(app).post('/api/auth/register').send({ name: 'JWTTest', email, password });
    expect(reg.status).toBe(201);
    const token = reg.body.data.token;
    const payload = jwt.decode(token);
    expect(payload).toHaveProperty('sub');
    expect(payload).toHaveProperty('email');

  // Use invalid token on protected endpoint (POST /api/recipes requires auth)
  const bad = await request(app).post('/api/recipes').set('Authorization', `Bearer ${token}bad`).send({ title: 'X' });
  // invalid token should be treated as unauthorized by middleware
  expect(bad.status).toBe(401);
  });

  test('Forbidden when accessing another user\'s resource', async () => {
    // create user A and a recipe
    const emailA = `ownA+${Date.now()}@example.com`;
    const passA = 'password123';
    const regA = await request(app).post('/api/auth/register').send({ name: 'A', email: emailA, password: passA });
    const tokenA = regA.body.data.token;
    const recipeRes = await request(app).post('/api/recipes').set('Authorization', `Bearer ${tokenA}`).send({ title: 'Private', ingredients: [] });
    expect(recipeRes.status).toBe(201);
    const id = recipeRes.body.data.id;

    // create user B
    const emailB = `ownB+${Date.now()}@example.com`;
    const passB = 'password123';
    const regB = await request(app).post('/api/auth/register').send({ name: 'B', email: emailB, password: passB });
    const tokenB = regB.body.data.token;

    // Try to delete recipe A with B's token
    const del = await request(app).delete(`/api/recipes/${id}`).set('Authorization', `Bearer ${tokenB}`);
    expect(del.status).toBe(403);
  });

  test('Rate limiter returns 429 when exceeded', async () => {
    // Re-require the app with a small rate limit configured
    process.env.RATE_LIMIT_WINDOW_MS = '1000';
    process.env.RATE_LIMIT_MAX = '2';
    jest.resetModules();
    const appLimited = (await import('../src/app.js')).default;

    // Make three requests quickly to a public endpoint
    const p = [];
    for (let i = 0; i < 3; i++) p.push(request(appLimited).get('/health'));
    const results = await Promise.all(p);
    const statuses = results.map(r => r.status);
    // Expect at least one 429 when limit exceeded
    expect(statuses.includes(429)).toBe(true);
  });

  test('CORS preflight returns correct headers', async () => {
    jest.resetModules();
    const appCors = (await import('../src/app.js')).default;
    const res = await request(appCors).options('/api/auth/register').set('Origin', 'http://example.com').set('Access-Control-Request-Method', 'POST');
    // should include Access-Control-Allow-Origin header
    expect(res.headers['access-control-allow-origin']).toBeDefined();
  });
});
