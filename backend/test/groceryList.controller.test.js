import { jest } from '@jest/globals';

describe('mealPlansGroceryController', () => {
  beforeEach(() => {
    jest.resetModules();
  });

  test('returns aggregated items for a single plan id', async () => {
    // Prepare a DB mock where the first .where() call returns plan rows and subsequent calls return recipe rows
    const planRows = [{ id: 'plan-1', breakfastRecipeId: 'r1', snacks: JSON.stringify([{ name: 'apple', quantity: 2 }]) }];
    const recipesMock = [{ id: 'r1', ingredients: JSON.stringify([{ name: 'rice', quantity: 1 }, { name: 'chicken', quantity: 1 }]) }];
    let callCount = 0;
    await jest.unstable_mockModule('../src/db/db.js', () => ({ default: {
      select: () => ({ from: () => ({ where: async () => { callCount += 1; return callCount === 1 ? planRows : recipesMock; } }) })
    } }));

    const ctrl = await import('../src/controllers/mealPlansGroceryController.js');

    const req = { params: { id: 'plan-1' }, query: {} };
    const json = jest.fn();
    const res = { json, status: () => ({ json }), setHeader: jest.fn(), send: jest.fn() };

    await ctrl.getGroceryList(req, res, jest.fn());

    expect(json).toHaveBeenCalled();
    const payload = json.mock.calls[0][0];
    expect(payload.success).toBe(true);
    expect(payload.data.items.length).toBeGreaterThan(0);
  });

  test('returns CSV when format=csv', async () => {
    jest.resetModules();
    // mock plan and recipe as before
    await jest.unstable_mockModule('../src/db/db.js', () => ({ default: { select: () => ({ from: () => ({ where: async () => [{ id: 'plan-1', breakfastRecipeId: 'r1', snacks: JSON.stringify([]) }] }) }) } }));
    const recipesMock = [{ id: 'r1', ingredients: JSON.stringify([{ name: 'rice', quantity: 1 }]) }];
    const db = (await import('../src/db/db.js')).default;
    db.select = () => ({ from: () => ({ where: async () => recipesMock }) });

    const ctrl = await import('../src/controllers/mealPlansGroceryController.js');
    const req = { params: { id: 'plan-1' }, query: { format: 'csv' } };
    const send = jest.fn();
    const res = { setHeader: jest.fn(), send, status: () => ({ json: jest.fn() }) };

    await ctrl.getGroceryList(req, res, jest.fn());
    expect(res.setHeader).toHaveBeenCalledWith('Content-Type', 'text/csv');
    expect(send).toHaveBeenCalled();
    const csv = send.mock.calls[0][0];
    expect(csv.includes('name,totalQuantity')).toBe(true);
  });
});
