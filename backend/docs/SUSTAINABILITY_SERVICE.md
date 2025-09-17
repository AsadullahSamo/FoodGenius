# Sustainability Service

## Purpose
Provides scoring utilities for recipes and meal plans based on ingredient CO2 impact factors. Maintains an in-memory cache of impact values sourced from `ingredient_impacts` with fallback defaults.

## Related Models
- `ingredient_impacts` (for dynamic factors)
- Consumes `recipes` (ingredients arrays) indirectly

## Key Concepts
- Each ingredient is mapped to a CO2 impact (kg CO2 per unit). If not in DB, a default or generic value is used.
- Recipe carbon footprint = sum(impact * quantity) over ingredients.
- Sustainability score = `max(0, 100 - carbonFootprint)` (bounded 0-100, integer rounded).
- Meal plan sustainability aggregates recipe footprints and applies same formula.

## Functions (No Direct Routes)
| Function | Purpose | Input | Output |
|----------|---------|-------|--------|
| scoreRecipe | Compute sustainabilityScore & carbonFootprint for recipe ingredients | ingredients[] ( [{ name, quantity }] ) | { sustainabilityScore, carbonFootprint } |
| scoreMealPlan | Aggregate footprints across provided recipe objects | mealPlan object (unused presently), recipes[] | { dailySustainabilityScore, carbonFootprint } |
| refreshImpactCache | Reload impacts from DB into cache | none | void |

## Internal Behavior
- On startup attempts to load all ingredient impacts into memory.
- Cache fallback ensures service still scores even if DB unavailable, using DEFAULT_IMPACT constants.
- Substring matching allows flexible ingredient naming (e.g., "beef steak" matches `beef`).

## Sample Usage
```js
import { scoreRecipe } from '../services/sustainabilityService.js';
const { sustainabilityScore, carbonFootprint } = scoreRecipe([
  { name: 'beef', quantity: 1 },
  { name: 'tomato', quantity: 2 }
]);
// Example output: { sustainabilityScore: 72, carbonFootprint: 28 }
```

## Sample Meal Plan Scoring
```js
import { scoreMealPlan } from '../services/sustainabilityService.js';
const recipes = [ { ingredients: [{ name: 'beans', quantity: 1 }] }, { ingredients: [{ name: 'rice', quantity: 1 }] } ];
const res = await scoreMealPlan({}, recipes); // { dailySustainabilityScore: 95, carbonFootprint: 5 }
```

## Error Handling
Functions are pure/stateless aside from cache and do not throw for missing impacts; they degrade gracefully.

## Controller Mapping
This utility layer has no dedicated controller or direct REST endpoints. It is invoked internally by `recipesService` and `mealPlansService` and indirectly kept updated by `ingredientImpactsService` cache refresh calls.
