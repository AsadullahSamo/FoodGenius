import request from 'supertest';
import app from '../src/app.js';

let token;
let recipeId;

beforeAll(async () => {
  const email = `shares+${Date.now()}@example.com`;
  const res = await request(app).post('/api/auth/register').send({ name: 'SharesTest', email, password: 'password123' });
  token = res.body.data.token;
  const r = await request(app).post('/api/recipes').set('Authorization', `Bearer ${token}`).send({ title: 'Salad', ingredients: ['lettuce'] });
  recipeId = r.body.data.id;
});

test('create social share and list', async () => {
  const res = await request(app).post('/api/social-shares').set('Authorization', `Bearer ${token}`).send({ recipeId, contentType: 'recipe', caption: 'Great!' });
  expect(res.status).toBe(201);
  const listRes = await request(app).get('/api/social-shares').set('Authorization', `Bearer ${token}`);
  expect(listRes.status).toBe(200);
});

test('social-share create and list works (separate flow)', async () => {
  const email = `ssdel+${Date.now()}@example.com`;
  const res = await request(app).post('/api/auth/register').send({ name: 'SSDel', email, password: 'password123' });
  const tokenLocal = res.body.data.token;
  const r = await request(app).post('/api/recipes').set('Authorization', `Bearer ${tokenLocal}`).send({ title: 'ShareMe', ingredients: ['lettuce'] });
  const recipeIdLocal = r.body.data.id;
  const s = await request(app).post('/api/social-shares').set('Authorization', `Bearer ${tokenLocal}`).send({ recipeId: recipeIdLocal, contentType: 'recipe' });
  expect(s.status).toBe(201);
  const list = await request(app).get('/api/social-shares').set('Authorization', `Bearer ${tokenLocal}`);
  expect(list.status).toBe(200);
});
