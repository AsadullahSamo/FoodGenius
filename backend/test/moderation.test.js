import request from 'supertest';
import app from '../src/app.js';

describe('Content Moderation', () => {
  let token;
  let reviewId;
  const prev = process.env.ENABLE_MOD_ROLES;

  beforeAll(async () => {
    process.env.ENABLE_MOD_ROLES = 'false'; // allow without admin for tests
    const email = `mod+${Date.now()}@example.com`;
    const reg = await request(app).post('/api/auth/register').send({ name: 'ModUser', email, password: 'password123' });
    token = reg.body.data.token;
    const r = await request(app).post('/api/recipes').set('Authorization', `Bearer ${token}`).send({ title: 'M-Recipe', ingredients: [] });
    const recipeId = r.body.data.id;
    const rv = await request(app).post(`/api/recipes/${recipeId}/reviews`).set('Authorization', `Bearer ${token}`).send({ rating: 5, comment: 'This is fine' });
    reviewId = rv.body.data.id;
  });

  afterAll(() => { process.env.ENABLE_MOD_ROLES = prev; });

  test('POST /api/moderation/reviews/:id/moderate works', async () => {
    const res = await request(app).post(`/api/moderation/reviews/${reviewId}/moderate`).set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body?.success).toBe(true);
  });

  test('POST /api/moderation/bulk works', async () => {
    const res = await request(app).post('/api/moderation/bulk').set('Authorization', `Bearer ${token}`).send();
    expect(res.status).toBe(200);
    expect(res.body?.success).toBe(true);
    expect(Array.isArray(res.body?.data)).toBe(true);
  });
});
