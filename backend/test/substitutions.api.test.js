import request from 'supertest';
import { jest } from '@jest/globals';

describe('Substitutions API', () => {
  let app;

  beforeAll(async () => {
    jest.resetModules();
    await jest.unstable_mockModule('../src/middleware/authMiddleware.js', () => ({
      requireAuth: (req, res, next) => { req.user = { sub: 'test-user' }; next(); }
    }));

    // mock DB: simple in-memory array
  const rows = [];
  await jest.unstable_mockModule('../src/db/db.js', () => ({ default: { select: () => ({ from: () => ({ all: async () => rows, where: async () => rows }) }), insert: () => ({ values: (v) => ({ returning: async () => [v] }) }), update: () => ({ set: () => ({ returning: async () => [rows[0]] }) }), delete: () => ({ where: async () => true }) } }));

    app = (await import('../src/app.js')).default;
  });

  test('GET /api/substitutions returns 200', async () => {
    const res = await request(app).get('/api/substitutions');
    expect(res.status).toBe(200);
  });

  test('POST /api/substitutions validates and creates', async () => {
    const res = await request(app).post('/api/substitutions').send({ matchPattern: 'beef', replaceWith: 'paneer' });
    expect([201,200]).toContain(res.status);
    expect(res.body.success).toBe(true);
  });
});
