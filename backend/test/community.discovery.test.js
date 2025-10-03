import request from 'supertest';
import app from '../src/app.js';

describe('Community discovery endpoints', () => {
  let token;
  let recipeId;

  beforeAll(async () => {
    const email = `discovery+${Date.now()}@example.com`;
    const reg = await request(app).post('/api/auth/register').send({ name: 'DUser', email, password: 'password123' });
    token = reg.body.data.token;
    const r = await request(app).post('/api/recipes').set('Authorization', `Bearer ${token}`).send({ title: 'D-Recipe', ingredients: [] });
    recipeId = r.body.data.id;
    await request(app).post(`/api/recipes/${recipeId}/reviews`).set('Authorization', `Bearer ${token}`).send({ rating: 5, comment: 'Great' });
  });

  test('GET /api/community/recipes/:id/stats returns stats', async () => {
    const res = await request(app).get(`/api/community/recipes/${recipeId}/stats`);
    expect(res.status).toBe(200);
    expect(res.body?.data).toHaveProperty('reviewCount');
  });

    test('GET /api/community/trending returns items', async () => {
    const res = await request(app).get('/api/community/trending');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body?.data)).toBe(true);
  });

  test('GET /api/community/leaderboard returns entries', async () => {
    const res = await request(app).get('/api/community/leaderboard');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body?.data)).toBe(true);
  });
});
