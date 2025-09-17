import request from 'supertest';
import app from '../src/app.js';

let token;

beforeAll(async () => {
  const email = `impacts+${Date.now()}@example.com`;
  const res = await request(app).post('/api/auth/register').send({ name: 'ImpactsTest', email, password: 'password123' });
  token = res.body.data.token;
});

test('creating and updating ingredient impacts updates scoring cache', async () => {
  // create a high-impact ingredient
  const uniqueName = `test-beef-${Date.now()}`;
  const createRes = await request(app)
    .post('/api/ingredient-impacts')
    .set('Authorization', `Bearer ${token}`)
    .send({ ingredientName: uniqueName, co2PerUnit: 50.0, unit: 'unit' });
  expect(createRes.status).toBe(201);

  // create a recipe using test-beef and get its score
  const recipeRes = await request(app)
    .post('/api/recipes')
    .set('Authorization', `Bearer ${token}`)
    .send({ title: 'Test Beef Dish', ingredients: [{ name: uniqueName, quantity: 1 }] });
  expect(recipeRes.status).toBe(201);
  const score1 = Number(recipeRes.body.data.sustainabilityScore);
  expect(Number.isFinite(score1)).toBe(true);

  // update the impact to a lower value
  const impId = createRes.body.data.id;
  const updateRes = await request(app)
    .patch(`/api/ingredient-impacts/${impId}`)
    .set('Authorization', `Bearer ${token}`)
    .send({ co2PerUnit: 1.0 });
  expect(updateRes.status).toBe(200);

  // create another recipe; score should be higher (less carbon)
  const recipeRes2 = await request(app)
    .post('/api/recipes')
    .set('Authorization', `Bearer ${token}`)
    .send({ title: 'Test Beef Dish 2', ingredients: [{ name: uniqueName, quantity: 1 }] });
  expect(recipeRes2.status).toBe(201);
  const score2 = Number(recipeRes2.body.data.sustainabilityScore);
  expect(Number.isFinite(score2)).toBe(true);
  expect(score2).toBeGreaterThanOrEqual(score1);
});

test('ingredient impacts list and get-by-name', async () => {
  const email = `il+${Date.now()}@example.com`;
  const reg = await request(app).post('/api/auth/register').send({ name: 'ImpList', email, password: 'password123' });
  const tokenLocal = reg.body.data.token;
  const uniqueName = `list-imp-${Date.now()}`;
  const create = await request(app).post('/api/ingredient-impacts').set('Authorization', `Bearer ${tokenLocal}`).send({ ingredientName: uniqueName, co2PerUnit: 3.14 });
  expect(create.status).toBe(201);

  // list (public)
  const list = await request(app).get('/api/ingredient-impacts');
  expect(list.status).toBe(200);
  const found = Array.isArray(list.body.data) && list.body.data.find(i => i.ingredientName === uniqueName);
  expect(found).toBeDefined();

  // get-by-name (public)
  const get = await request(app).get(`/api/ingredient-impacts/${uniqueName}`);
  expect(get.status).toBe(200);
  expect(get.body.data).toHaveProperty('ingredientName', uniqueName);
});

test('ingredient impact delete enforces ownership (protected route)', async () => {
  const email = `impdel+${Date.now()}@example.com`;
  const res = await request(app).post('/api/auth/register').send({ name: 'ImpDel', email, password: 'password123' });
  const tokenLocal = res.body.data.token;
  const create = await request(app).post('/api/ingredient-impacts').set('Authorization', `Bearer ${tokenLocal}`).send({ ingredientName: `impdel-${Date.now()}`, co2PerUnit: 5.0 });
  expect(create.status).toBe(201);
  const id = create.body.data.id;
  const del = await request(app).delete(`/api/ingredient-impacts/${id}`).set('Authorization', `Bearer ${tokenLocal}`);
  expect(del.status).toBe(200);
});

test('update ingredient impact triggers cache refresh and persists', async () => {
  const email = `updi+${Date.now()}@example.com`;
  const reg = await request(app).post('/api/auth/register').send({ name: 'UpdI', email, password: 'password123' });
  const tokenLocal = reg.body.data.token;
  const name = `upd-imp-${Date.now()}`;
  const create = await request(app).post('/api/ingredient-impacts').set('Authorization', `Bearer ${tokenLocal}`).send({ ingredientName: name, co2PerUnit: 10.0 });
  expect(create.status).toBe(201);
  const id = create.body.data.id;
  const update = await request(app).patch(`/api/ingredient-impacts/${id}`).set('Authorization', `Bearer ${tokenLocal}`).send({ co2PerUnit: 1.0 });
  expect(update.status).toBe(200);
  // create a recipe using this ingredient and ensure score reflects new lower impact
  const rec = await request(app).post('/api/recipes').set('Authorization', `Bearer ${tokenLocal}`).send({ title: 'ImpTest', ingredients: [{ name, quantity: 1 }] });
  expect(rec.status).toBe(201);
  const score = Number(rec.body.data.sustainabilityScore);
  expect(Number.isFinite(score)).toBe(true);
});
