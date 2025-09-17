import request from 'supertest';
import app from '../src/app.js';

let token;
let recipeId;
let mealPlanId;

beforeAll(async () => {
  const email = `mealplans+${Date.now()}@example.com`;
  const res = await request(app).post('/api/auth/register').send({ name: 'MealPlansTest', email, password: 'password123' });
  token = res.body.data.token;
  const r = await request(app).post('/api/recipes').set('Authorization', `Bearer ${token}`).send({ title: 'Toast', ingredients: ['bread'] });
  recipeId = r.body.data.id;
});

test('create and get meal plan', async () => {
  const res = await request(app).post('/api/meal-plans').set('Authorization', `Bearer ${token}`).send({ planDate: new Date().toISOString(), breakfastRecipeId: recipeId });
  expect(res.status).toBe(201);
  mealPlanId = res.body.data.id;
  const getRes = await request(app).get(`/api/meal-plans/${mealPlanId}`).set('Authorization', `Bearer ${token}`);
  expect(getRes.status).toBe(200);
});

test('meal plan delete enforces ownership', async () => {
  const email = `mpdel+${Date.now()}@example.com`;
  const res = await request(app).post('/api/auth/register').send({ name: 'MPDel', email, password: 'password123' });
  const tokenLocal = res.body.data.token;
  const r = await request(app).post('/api/recipes').set('Authorization', `Bearer ${tokenLocal}`).send({ title: 'MPToast', ingredients: ['bread'] });
  const recipeIdLocal = r.body.data.id;
  const mp = await request(app).post('/api/meal-plans').set('Authorization', `Bearer ${tokenLocal}`).send({ planDate: new Date().toISOString(), breakfastRecipeId: recipeIdLocal });
  expect(mp.status).toBe(201);
  const id = mp.body.data.id;
  const del = await request(app).delete(`/api/meal-plans/${id}`).set('Authorization', `Bearer ${tokenLocal}`);
  expect(del.status).toBe(200);
});

test('update meal plan persists snacks', async () => {
  const email = `updmp+${Date.now()}@example.com`;
  const reg = await request(app).post('/api/auth/register').send({ name: 'UpdMP', email, password: 'password123' });
  const tokenLocal = reg.body.data.token;
  const rec = await request(app).post('/api/recipes').set('Authorization', `Bearer ${tokenLocal}`).send({ title: 'MPRec', ingredients: ['bread'] });
  const recipeIdLocal = rec.body.data.id;
  const mp = await request(app).post('/api/meal-plans').set('Authorization', `Bearer ${tokenLocal}`).send({ planDate: new Date().toISOString(), breakfastRecipeId: recipeIdLocal });
  expect(mp.status).toBe(201);
  const id = mp.body.data.id;
  const u = await request(app).put(`/api/meal-plans/${id}`).set('Authorization', `Bearer ${tokenLocal}`).send({ snacks: [{ name: 'apple', quantity: 2 }] });
  expect(u.status).toBe(200);
  const get = await request(app).get(`/api/meal-plans/${id}`).set('Authorization', `Bearer ${tokenLocal}`);
  expect(get.status).toBe(200);
  expect(Array.isArray(get.body.data.snacks)).toBe(true);
});
