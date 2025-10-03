import request from 'supertest';
import { randomUUID } from 'crypto';
import app from '../src/app.js';

let token;
let recipeId;
let reviewId;

beforeAll(async () => {
  const email = `reviews+${Date.now()}@example.com`;
  const reg = await request(app).post('/api/auth/register').send({ name: 'ReviewsUser', email, password: 'password123' });
  token = reg.body.data.token;
  const r = await request(app).post('/api/recipes').set('Authorization', `Bearer ${token}`).send({ title: 'R-1', ingredients: [] });
  recipeId = r.body.data.id;
});

test('create review, list, update, helpful vote, delete', async () => {
  const create = await request(app)
    .post(`/api/recipes/${recipeId}/reviews`)
    .set('Authorization', `Bearer ${token}`)
    .send({ rating: 5, comment: 'Great!' });
  expect(create.status).toBe(201);
  reviewId = create.body.data.id;

  const list = await request(app).get(`/api/recipes/${recipeId}/reviews`);
  expect(list.status).toBe(200);
  expect(Array.isArray(list.body.data)).toBe(true);

  const upd = await request(app)
    .put(`/api/reviews/${reviewId}`)
    .set('Authorization', `Bearer ${token}`)
    .send({ rating: 4, comment: 'Still good' });
  expect(upd.status).toBe(200);

  const vote = await request(app)
    .post(`/api/reviews/${reviewId}/helpful`)
    .set('Authorization', `Bearer ${token}`)
    .send({ isHelpful: true });
  expect(vote.status).toBe(200);

  const del = await request(app)
    .delete(`/api/reviews/${reviewId}`)
    .set('Authorization', `Bearer ${token}`);
  expect(del.status).toBe(200);
});

test('helpful vote for missing review returns 404', async () => {
  const res = await request(app)
    .post(`/api/reviews/${randomUUID()}/helpful`)
    .set('Authorization', `Bearer ${token}`)
    .send({ isHelpful: true });
  expect(res.status).toBe(404);
});