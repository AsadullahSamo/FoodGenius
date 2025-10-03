import request from 'supertest';
import app from '../src/app.js';

describe('Achievement milestones', () => {
  let token;
  let recipeId;

  beforeAll(async () => {
    const email = `ach+${Date.now()}@example.com`;
    const reg = await request(app).post('/api/auth/register').send({ name: 'AchUser', email, password: 'password123' });
    token = reg.body.data.token;
    const r = await request(app).post('/api/recipes').set('Authorization', `Bearer ${token}`).send({ title: 'A-Recipe', ingredients: [] });
    recipeId = r.body.data.id;
  });

  test('review milestones up to 5', async () => {
    // Due to unique(user_id, recipe_id), post reviews across 5 distinct recipes
    for (let i = 0; i < 5; i++) {
      const r = await request(app)
        .post('/api/recipes')
        .set('Authorization', `Bearer ${token}`)
        .send({ title: `A-Recipe-${i}`, ingredients: [] });
      const rid = r.body.data.id;
      await request(app)
        .post(`/api/recipes/${rid}/reviews`)
        .set('Authorization', `Bearer ${token}`)
        .send({ rating: 5, comment: `c${i}` });
    }
    // Allow a brief retry in case awarding happens after insert
    let types = [];
    for (let i = 0; i < 3; i++) {
      const list = await request(app).get('/api/achievements').set('Authorization', `Bearer ${token}`);
      expect(list.status).toBe(200);
      types = (list.body?.data || []).map((a) => a.achievementType);
      if (types.includes('reviews_5')) break;
    }
    expect(types).toEqual(expect.arrayContaining(['first_review', 'reviews_5']));
  });

  test('share milestones up to 5', async () => {
    for (let i = 0; i < 5; i++) {
      await request(app).post('/api/social-shares').set('Authorization', `Bearer ${token}`).send({ contentType: 'recipe', recipeId });
    }
    const list = await request(app).get('/api/achievements').set('Authorization', `Bearer ${token}`);
    expect(list.status).toBe(200);
    const types = (list.body?.data || []).map((a) => a.achievementType);
    expect(types).toEqual(expect.arrayContaining(['first_share', 'shares_5']));
  });
});
