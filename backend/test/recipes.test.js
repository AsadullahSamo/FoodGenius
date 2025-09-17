import request from 'supertest';
import app from '../src/app.js';

let token;
let recipeId;

beforeAll(async () => {
  const email = `recipes+${Date.now()}@example.com`;
  const res = await request(app).post('/api/auth/register').send({ name: 'RecipesTest', email, password: 'password123' });
  token = res.body.data.token;
});

test('create and list recipe', async () => {
  const res = await request(app).post('/api/recipes').set('Authorization', `Bearer ${token}`).send({ title: 'Pasta', ingredients: ['noodles', 'sauce'] });
  expect(res.status).toBe(201);
  recipeId = res.body.data.id;
  const list = await request(app).get('/api/recipes');
  expect(list.status).toBe(200);
  const getRes = await request(app).get(`/api/recipes/${recipeId}`);
  expect(getRes.status).toBe(200);
});

test('recipe delete: owner can delete, other user forbidden', async () => {
  const emailA = `delA+${Date.now()}@example.com`;
  const emailB = `delB+${Date.now()}@example.com`;
  const pa = 'password123';
  const pb = 'password123';
  const regA = await request(app).post('/api/auth/register').send({ name: 'A', email: emailA, password: pa });
  const tokenA = regA.body.data.token;
  const regB = await request(app).post('/api/auth/register').send({ name: 'B', email: emailB, password: pb });
  const tokenB = regB.body.data.token;

  const r = await request(app).post('/api/recipes').set('Authorization', `Bearer ${tokenA}`).send({ title: 'ToDelete', ingredients: [] });
  expect(r.status).toBe(201);
  const id = r.body.data.id;

  // forbidden for B
  const delB = await request(app).delete(`/api/recipes/${id}`).set('Authorization', `Bearer ${tokenB}`);
  expect(delB.status).toBe(403);

  // allowed for A
  const delA = await request(app).delete(`/api/recipes/${id}`).set('Authorization', `Bearer ${tokenA}`);
  expect(delA.status).toBe(200);
});

test('update recipe persists changes', async () => {
  const email = `updrec+${Date.now()}@example.com`;
  const reg = await request(app).post('/api/auth/register').send({ name: 'UpdRec', email, password: 'password123' });
  const tokenLocal = reg.body.data.token;
  const r = await request(app).post('/api/recipes').set('Authorization', `Bearer ${tokenLocal}`).send({ title: 'OldTitle', ingredients: [] });
  expect(r.status).toBe(201);
  const id = r.body.data.id;
  const u = await request(app).put(`/api/recipes/${id}`).set('Authorization', `Bearer ${tokenLocal}`).send({ title: 'NewTitle' });
  expect(u.status).toBe(200);
  const get = await request(app).get(`/api/recipes/${id}`);
  expect(get.status).toBe(200);
  expect(get.body.data.title).toBe('NewTitle');
});
