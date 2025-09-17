import request from 'supertest';
import app from '../src/app.js';
import { v4 as uuidv4 } from 'uuid';

describe('Auth endpoints', () => {
  const unique = () => `test+${uuidv4()}@example.com`;

  test('Register new user (happy path)', async () => {
    const email = unique();
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Test User', email, password: 'password123' });
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveProperty('user');
    expect(res.body.data).toHaveProperty('token');
    expect(res.body.data.user.email).toBe(email);
  });

  test('Register with duplicate email returns 409', async () => {
    const email = unique();
    // first
    await request(app).post('/api/auth/register').send({ name: 'A', email, password: 'password123' });
    // second
    const res = await request(app).post('/api/auth/register').send({ name: 'B', email, password: 'password123' });
    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
    expect(res.body.message.toLowerCase()).toMatch(/exists|already/);
  });

  test('Login with valid credentials returns token', async () => {
    const email = unique();
    const password = 'password123';
    await request(app).post('/api/auth/register').send({ name: 'Login User', email, password });
    const res = await request(app).post('/api/auth/login').send({ email, password });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveProperty('token');
  });

  test('Login with invalid credentials returns 401', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'notfound@example.com', password: 'wrong' });
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  // Additional login edge cases (merged from auth.login_cases.test.js)
  test('Login with existing user but wrong password returns 401', async () => {
    const email = `wp+${Date.now()}@example.com`;
    const password = 'password123';
    await request(app).post('/api/auth/register').send({ name: 'WP', email, password });
    const res = await request(app).post('/api/auth/login').send({ email, password: 'wrongpass' });
    expect(res.status).toBe(401);
  });

  test('Login with non-existent user returns 401', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: `nope+${Date.now()}@example.com`, password: 'doesntmatter' });
    expect(res.status).toBe(401);
  });
});

describe('Auth validation', () => {
  test('Register missing name returns 400', async () => {
    const res = await request(app).post('/api/auth/register').send({ email: 'a@example.com', password: 'password123' });
    expect(res.status).toBe(400);
    expect(res.body.errors).toHaveProperty('name');
  });

  test('Register invalid email returns 400', async () => {
    const res = await request(app).post('/api/auth/register').send({ name: 'A', email: 'invalid', password: 'password123' });
    expect(res.status).toBe(400);
    expect(res.body.errors).toHaveProperty('email');
  });

  test('Register short password returns 400', async () => {
    const res = await request(app).post('/api/auth/register').send({ name: 'A', email: 'b@example.com', password: 'short' });
    expect(res.status).toBe(400);
    expect(res.body.errors).toHaveProperty('password');
  });
});

describe('Auth profile update', () => {
  let token;

  beforeAll(async () => {
    // register a new user
    const uniqueEmail = `profile+${Date.now()}@example.com`;
    const res = await request(app).post('/api/auth/register').send({ name: 'Profile User', email: uniqueEmail, password: 'password123' });
    token = res.body.data.token;
  });

  test('PATCH /api/auth/profile updates user preferences', async () => {
    const payload = {
      dietaryPreferences: { vegetarian: true, allergies: ['nuts'] },
      culturalPreferences: { cuisine: ['Indian'] },
      healthConditions: { diabetes: false },
      sustainabilityGoals: { reduce_meat: true }
    };

    const res = await request(app)
      .patch('/api/auth/profile')
      .set('Authorization', `Bearer ${token}`)
      .send(payload)
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveProperty('id');
    expect(res.body.data).toHaveProperty('dietaryPreferences');
    // stored as JSON/JSONB in DB; controller returns structured objects
    expect(typeof res.body.data.dietaryPreferences).toBe('object');
    expect(res.body.data.dietaryPreferences).toHaveProperty('vegetarian');
  });
});
