import { scoreRecipe, scoreMealPlan } from '../src/services/sustainabilityService.js';

test('scoreRecipe returns numeric scores and footprint', () => {
  const { sustainabilityScore, carbonFootprint } = scoreRecipe([{ name: 'beef', quantity: 1 }, { name: 'potato', quantity: 2 }]);
  expect(typeof sustainabilityScore).toBe('number');
  expect(typeof carbonFootprint).toBe('number');
  expect(carbonFootprint).toBeGreaterThanOrEqual(0);
});

test('scoreMealPlan aggregates recipe footprints', async () => {
  const recipes = [ { ingredients: [{ name: 'beef', quantity: 1 }] }, { ingredients: [{ name: 'potato', quantity: 2 }] } ];
  const res = await scoreMealPlan({}, recipes);
  expect(res).toHaveProperty('dailySustainabilityScore');
  expect(res).toHaveProperty('carbonFootprint');
});
