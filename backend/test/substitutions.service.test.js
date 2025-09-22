import { jest } from '@jest/globals';

describe('substitutionsService', () => {
  beforeEach(() => {
    jest.resetModules();
  });

  test('applySubstitutions replaces matching ingredient names using regex', async () => {
    const service = await import('../src/services/substitutionsService.js');
    const ingredients = [{ name: 'ground beef', quantity: 1 }, { name: 'butter', quantity: 1 }];
    const subs = [
      { matchPattern: 'beef', replaceWith: 'paneer' },
      { matchPattern: 'butter', replaceWith: 'ghee' }
    ];
    const out = service.applySubstitutions(ingredients, subs);
    expect(out.find(i => i.name.toLowerCase().includes('paneer'))).toBeTruthy();
    expect(out.find(i => i.name.toLowerCase().includes('ghee'))).toBeTruthy();
  });

  test('listSubstitutionsForRegion filters by region key', async () => {
    // mock db.select().from(...).all() to return sample rows
    await jest.unstable_mockModule('../src/db/db.js', () => ({ default: { select: () => ({ from: () => ({ all: async () => [
      { id: '1', matchPattern: 'beef', replaceWith: 'paneer', region: 'indian' },
      { id: '2', matchPattern: 'butter', replaceWith: 'olive oil', region: 'mediterranean' },
    ] }) }) } }));

    const svc = await import('../src/services/substitutionsService.js');
    const rows = await svc.listSubstitutionsForRegion('indian');
    expect(Array.isArray(rows)).toBe(true);
    expect(rows.some(r => r.region === 'indian')).toBe(true);
  });
});
