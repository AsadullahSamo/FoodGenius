import request from 'supertest';
import app from '../src/app.js';

let token;

beforeAll(async () => {
  const email = `nutrition+${Date.now()}@example.com`;
  const res = await request(app).post('/api/auth/register').send({ name: 'NutritionTest', email, password: 'password123' });
  token = res.body.data.token;
});

test('create nutrition entry and list', async () => {
  const res = await request(app).post('/api/nutrition').set('Authorization', `Bearer ${token}`).send({ trackingDate: new Date().toISOString(), caloriesConsumed: 2000 });
  expect(res.status).toBe(201);
  const list = await request(app).get('/api/nutrition').set('Authorization', `Bearer ${token}`);
  expect(list.status).toBe(200);
});

test('create then delete nutrition entry (separate user)', async () => {
  const email = `ndel+${Date.now()}@example.com`;
  const res = await request(app).post('/api/auth/register').send({ name: 'NDel', email, password: 'password123' });
  const tokenLocal = res.body.data.token;
  const create = await request(app).post('/api/nutrition').set('Authorization', `Bearer ${tokenLocal}`).send({ trackingDate: new Date().toISOString(), caloriesConsumed: 1800 });
  expect(create.status).toBe(201);
  const id = create.body.data.id;
  const del = await request(app).delete(`/api/nutrition/${id}`).set('Authorization', `Bearer ${tokenLocal}`);
  expect(del.status).toBe(200);
  const get = await request(app).get(`/api/nutrition/${id}`).set('Authorization', `Bearer ${tokenLocal}`);
  expect(get.status).toBe(404);
});
