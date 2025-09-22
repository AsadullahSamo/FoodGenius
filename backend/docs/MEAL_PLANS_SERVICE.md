# Meal Plans Service

## Purpose
Creates and manages daily meal plans linking recipes and snack items; stores aggregated nutrition and a sustainability score.

## Related Model
`meal_plans`

| Field | Type | Notes |
|-------|------|-------|
| id | text | UUID |
| userId | text | Owner (required) |
| planDate | date | Date of plan |
| breakfastRecipeId | text | Optional recipe id |
| lunchRecipeId | text | Optional recipe id |
| dinnerRecipeId | text | Optional recipe id |
| snacks | json | Array of snack items |
| totalNutrition | json | Aggregate nutrient summary (+ optionally `_recipes`) |
| dailySustainabilityScore | numeric | Score 0-100 |
| culturalRegionApplied | text | Optional region key applied to this plan (e.g., `indian`) |
| createdAt | timestamp | Auto-set |

## Endpoints
Base path: `/meal-plans` (all protected)

### POST /meal-plans
Create a meal plan for a date.

#### Auth
`Authorization: Bearer <jwt>`

#### Input (JSON Body)
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| planDate | string/date | yes | ISO date (YYYY-MM-DD) |
| breakfastRecipeId | string | no | Recipe id |
| lunchRecipeId | string | no | Recipe id |
| dinnerRecipeId | string | no | Recipe id |
| snacks | array | no | Array of snack objects |
| totalNutrition | object | no | Precomputed nutrition summary; may include `_recipes` array for scoring |
| dailySustainabilityScore | number | no | Override computed score |
| culturalRegionApplied | string | no | Region key (e.g., `indian`) that was applied when generating this plan |

#### Response 201
```
{
  "success": true,
  "message": "Meal plan created",
  "data": { "id": "uuid", "userId": "uuid", "planDate": "2025-09-18", "dailySustainabilityScore": 82, ... }
}
```

#### Errors
- 400 planDate is required

### GET /meal-plans
List meal plans for user.

#### Query Params
| Param | Type | Default | Description |
|-------|------|---------|-------------|
| limit | number | 20 | Page size |
| offset | number | 0 | Offset |

#### Response 200
```
{ "success": true, "data": [ { "id": "uuid", "planDate": "2025-09-18" } ] }
```

### GET /meal-plans/:id
Get single meal plan.

#### Response 200
```
{ "success": true, "data": { "id": "uuid", "planDate": "2025-09-18", ... } }
```

#### Errors
- 404 Not found

### PUT /meal-plans/:id
Update meal plan (full/overwrite style for provided fields).

#### Response 200
```
{ "success": true, "message": "Meal plan updated", "data": { "id": "uuid", ... } }
```

#### Errors
- 403 Forbidden (not owner)
- 404 Meal plan not found

### DELETE /meal-plans/:id
Delete a meal plan.

#### Response 200
```
{ "success": true, "message": "Meal plan deleted" }
```

#### Errors
- 403 Forbidden (not owner)
- 404 Meal plan not found

## Service Functions
| Function | Purpose | Input |
|----------|---------|-------|
| createMealPlan | Insert plan, optionally compute sustainability score | { userId, planDate, ... } |
| listMealPlans | List user plans | { userId, limit, offset } |
| getMealPlan | Fetch by id (ensure ownership) | id, userId |
| updateMealPlan | Update after ownership check | id, { userId, fields } |
| deleteMealPlan | Delete after ownership check | id, userId |

## Controller Mapping
- Controller File: `src/controllers/mealPlansController.js`
- Handlers:
  - `createMealPlan` -> calls `service.createMealPlan` returns 201.
  - `listMealPlans` -> calls `service.listMealPlans`.
  - `getMealPlan` -> calls `service.getMealPlan` (404 if null).
  - `updateMealPlan` -> ownership enforcement in service; returns updated.
  - `deleteMealPlan` -> returns success message.
- Routes: `src/routes/mealPlans.js`
  - `POST /meal-plans`
  - `GET /meal-plans`
  - `GET /meal-plans/:id`
  - `GET /meal-plans/:id/grocery-list`
  - `GET /meal-plans/grocery-list` (range aggregation with query params `from`, `to`, `days`, and `format=csv`)
  - `PUT /meal-plans/:id`
  - `DELETE /meal-plans/:id`
