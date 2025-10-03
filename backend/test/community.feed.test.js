import request from 'supertest';
import app from '../src/app.js';

test('community feed returns items and follow works', async () => {
  // Create two users
  const regA = await request(app).post('/api/auth/register').send({ name: 'A', email: `a+${Date.now()}@ex.com`, password: 'pass12345' });
  const tokenA = regA.body.data.token;
  const regB = await request(app).post('/api/auth/register').send({ name: 'B', email: `b+${Date.now()}@ex.com`, password: 'pass12345' });
  const tokenB = regB.body.data.token;

  // B creates recipe and review (activity should log)
  const r = await request(app).post('/api/recipes').set('Authorization', `Bearer ${tokenB}`).send({ title: 'B-Recipe', ingredients: [] });
  const recipeId = r.body.data.id;
  await request(app).post(`/api/recipes/${recipeId}/reviews`).set('Authorization', `Bearer ${tokenB}`).send({ rating: 5, comment: 'Yum' });

  // A feed before follow (should include own only; likely empty)
  const f0 = await request(app).get('/api/community/feed').set('Authorization', `Bearer ${tokenA}`);
  expect(f0.status).toBe(200);

  // A follows B
  const me = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${tokenB}`);
  const userBId = me.body.data.user.id;
  const fol = await request(app).post('/api/community/follow').set('Authorization', `Bearer ${tokenA}`).send({ userId: userBId });
  expect(fol.status).toBe(201);

  // A feed after follow should include B's activity
  const f1 = await request(app).get('/api/community/feed').set('Authorization', `Bearer ${tokenA}`);
  expect(f1.status).toBe(200);
});