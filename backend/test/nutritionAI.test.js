import { jest } from '@jest/globals';
import request from 'supertest';

describe('Nutrition AI combined tests', () => {
  describe('nutritionAIService.parseMeals (unit)', () => {
    test('parses simple meal text into ingredient tokens and returns structured output', async () => {
      const { parseMeals } = await import('../src/services/nutritionAIService.js');
      const input = { userId: 'user-1', trackingDate: '2025-09-22', meals: ['1 cup rice, chicken', '2 eggs and bread'] };
      const out = await parseMeals(input);
      expect(out).toHaveProperty('trackingDate', input.trackingDate);
      expect(Array.isArray(out.meals)).toBe(true);
      expect(out.meals.length).toBe(2);
      expect(out.meals[0]).toHaveProperty('text', '1 cup rice, chicken');
      expect(out.meals[0]).toHaveProperty('parsed');
      expect(out.totals).toHaveProperty('calories');
    });

    test('handles empty meal list gracefully', async () => {
      const { parseMeals } = await import('../src/services/nutritionAIService.js');
      const out = await parseMeals({ userId: 'u', trackingDate: '2025-09-22', meals: [] });
      expect(out.meals).toEqual([]);
      expect(out.totals.calories).toBe(0);
    });
  });

  describe('nutritionAIController.parseMeals', () => {
    let controller;

    beforeAll(async () => {
      // reset module registry then mock service and db before importing controller
      jest.resetModules();
      await jest.unstable_mockModule('../src/services/nutritionAIService.js', () => ({
        parseMeals: jest.fn()
      }));
      await jest.unstable_mockModule('../src/db/db.js', () => ({
        default: { insert: jest.fn().mockReturnValue({ values: () => ({ returning: async () => [] }) }) }
      }));

      controller = await import('../src/controllers/nutritionAIController.js');
    });

    test('returns parsed data and persists tracking row', async () => {
      const service = await import('../src/services/nutritionAIService.js');
      const db = (await import('../src/db/db.js')).default;
      const mockOut = { trackingDate: '2025-09-22', meals: [], totals: { calories: 100 } };
      service.parseMeals.mockResolvedValue(mockOut);

      const req = { user: { sub: 'user-1' }, body: { trackingDate: '2025-09-22', meals: ['a'] } };
      const res = { json: jest.fn() };
      const next = jest.fn();

      await controller.parseMeals(req, res, next);

      expect(service.parseMeals).toHaveBeenCalled();
      expect(db.insert).toHaveBeenCalled();
      expect(res.json).toHaveBeenCalledWith({ success: true, data: mockOut });
    });

    test('continues even if persistence fails', async () => {
      const service = await import('../src/services/nutritionAIService.js');
      const dbModule = await import('../src/db/db.js');
      const db = dbModule.default;
      const mockOut = { trackingDate: '2025-09-22', meals: [], totals: { calories: 100 } };
      service.parseMeals.mockResolvedValue(mockOut);
      db.insert = jest.fn().mockImplementation(() => { throw new Error('db down'); });

      const req = { user: { sub: 'user-1' }, body: { trackingDate: '2025-09-22', meals: ['a'] } };
      const res = { json: jest.fn() };
      const next = jest.fn();

      await controller.parseMeals(req, res, next);

      expect(service.parseMeals).toHaveBeenCalled();
      expect(res.json).toHaveBeenCalledWith({ success: true, data: mockOut });
    });
  });

  describe('POST /api/nutrition/ai/parse (route)', () => {
    let app;

    beforeAll(async () => {
      jest.resetModules();
      await jest.unstable_mockModule('../src/middleware/authMiddleware.js', () => ({
        requireAuth: (req, res, next) => { req.user = { sub: 'test-user' }; next(); }
      }));
      await jest.unstable_mockModule('../src/services/nutritionAIService.js', () => ({
        parseMeals: jest.fn().mockResolvedValue({ trackingDate: '2025-09-22', meals: [], totals: { calories: 42 } })
      }));

      app = (await import('../src/app.js')).default;
    });

    test('returns parsed nutrition structure', async () => {
      const res = await request(app)
        .post('/api/nutrition/ai/parse')
        .send({ trackingDate: '2025-09-22', meals: ['1 cup rice'] })
        .set('Accept', 'application/json');

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('success', true);
      expect(res.body.data).toHaveProperty('totals');
      expect(res.body.data.totals.calories).toBe(42);
    });
  });
});
