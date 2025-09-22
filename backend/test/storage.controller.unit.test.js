import { jest } from '@jest/globals';

describe('storageController placeholders', () => {
  test('getPresignedUrl returns 501', async () => {
    const ctrl = await import('../src/controllers/storageController.js');
    const req = {};
    const status = jest.fn(() => ({ json: jest.fn() }));
    const res = { status };
    const next = jest.fn();
    await ctrl.getPresignedUrl(req, res, next);
    expect(status).toHaveBeenCalledWith(501);
  });

  test('deleteObject returns 501', async () => {
    const ctrl = await import('../src/controllers/storageController.js');
    const req = {};
    const status = jest.fn(() => ({ json: jest.fn() }));
    const res = { status };
    const next = jest.fn();
    await ctrl.deleteObject(req, res, next);
    expect(status).toHaveBeenCalledWith(501);
  });
});
