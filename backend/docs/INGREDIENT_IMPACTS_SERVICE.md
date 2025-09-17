# Ingredient Impacts Service

## Purpose
Manages CRUD for ingredient CO2 impact factors used in sustainability scoring. Publicly readable; modifications require auth.

## Related Model
`ingredient_impacts`

| Field | Type | Notes |
|-------|------|-------|
| id | text | UUID |
| ingredientName | text | Ingredient (lowercase recommended) |
| co2PerUnit | numeric | Emissions factor per `unit` (kg CO2) |
| unit | text | Unit label (default `unit`) |
| createdAt | timestamp | Auto-set |

## Endpoints
Base path: `/ingredient-impacts`

### GET /ingredient-impacts
List impacts (public).

#### Query Params
| Param | Type | Default | Description |
|-------|------|---------|-------------|
| limit | number | 100 | Max rows |
| offset | number | 0 | Pagination offset |

#### Response 200
```
{
  "success": true,
  "data": [ { "id": "uuid", "ingredientName": "beef", "co2PerUnit": "27.0", "unit": "unit" } ]
}
```

### GET /ingredient-impacts/:name
Retrieve single impact by ingredient name (public).

#### Response 200
```
{
  "success": true,
  "data": { "id": "uuid", "ingredientName": "beef", "co2PerUnit": "27.0", "unit": "unit" }
}
```

#### Errors
- 404 Not found

### POST /ingredient-impacts (Protected)
Create an impact factor.

#### Auth
`Authorization: Bearer <jwt>`

#### Input (JSON Body)
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| ingredientName | string | yes | Ingredient key |
| co2PerUnit | number/string | yes | Emission factor |
| unit | string | no | Unit label (default `unit`) |

#### Response 201
```
{
  "success": true,
  "data": { "id": "uuid", "ingredientName": "quinoa", "co2PerUnit": "1.5", "unit": "kg" }
}
```

### PATCH /ingredient-impacts/:id (Protected)
Partial update of impact factor.

#### Response 200
```
{ "success": true, "data": { "id": "uuid", "ingredientName": "quinoa", "co2PerUnit": "1.4", "unit": "kg" } }
```

#### Errors
- 404 Not found

### DELETE /ingredient-impacts/:id (Protected)
Delete impact record.

#### Response 200
```
{ "success": true }
```

## Service Functions
| Function | Purpose | Input |
|----------|---------|-------|
| createImpact | Insert new impact row & refresh cache | { ingredientName, co2PerUnit, unit } |
| listImpacts | List impacts | { limit, offset } |
| getImpactByName | Get single impact by name | name |
| updateImpact | Partial update by id | id, { ingredientName?, co2PerUnit?, unit? } |
| deleteImpact | Remove impact | id |

## Controller Mapping
- Controller File: `src/controllers/ingredientImpactsController.js`
- Handlers:
  - `createImpact` -> calls `service.createImpact` returns 201.
  - `listImpacts` -> calls `service.listImpacts` returns 200.
  - `getImpact` -> calls `service.getImpactByName` (404 if null).
  - `updateImpact` -> calls `service.updateImpact` (404 if null).
  - `deleteImpact` -> calls `service.deleteImpact` returns success true.
- Routes: `src/routes/ingredientImpacts.js`
  - Public: `GET /ingredient-impacts`, `GET /ingredient-impacts/:name`
  - Protected: `POST /ingredient-impacts`, `PATCH /ingredient-impacts/:id`, `DELETE /ingredient-impacts/:id`
