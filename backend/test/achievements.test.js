import request from 'supertest';
import app from '../src/app.js';

let token;

beforeAll(async () => {
  const email = `achieve+${Date.now()}@example.com`;
  const res = await request(app).post('/api/auth/register').send({ name: 'AchieveTest', email, password: 'password123' });
  token = res.body.data.token;
});

test('award achievement and list', async () => {
  const res = await request(app).post('/api/achievements').set('Authorization', `Bearer ${token}`).send({ achievementType: 'first_recipe', milestoneReached: 'First recipe added' });
  expect(res.status).toBe(201);
  const list = await request(app).get('/api/achievements').set('Authorization', `Bearer ${token}`);
  expect(list.status).toBe(200);
});
