# Nutrition Tracking Service

## Purpose
Logs daily nutrition tracking entries (calories, meals) for users and allows retrieval & deletion.

## Related Model
`nutrition_tracking`

| Field | Type | Notes |
|-------|------|-------|
| id | text | UUID |
| userId | text | Owner |
| trackingDate | date | Date of tracking |
| caloriesConsumed | numeric | Total calories |
| mealsLogged | json | Array of meals logged |
| createdAt | timestamp | Auto-set |

## Endpoints
Base path: `/nutrition` (all protected)

### POST /nutrition
Create a nutrition entry.

#### Auth
`Authorization: Bearer <jwt>`

#### Input (JSON Body)
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| trackingDate | string/date | yes | ISO date |
| caloriesConsumed | number | no | Total calories |
| mealsLogged | array | no | Meal objects array |

#### Response 201
```
{
  "success": true,
  "message": "Entry created",
  "data": { "id": "uuid", "trackingDate": "2025-09-18", "caloriesConsumed": 1800, ... }
}
```

#### Errors
- 400 trackingDate is required

### GET /nutrition
List nutrition entries.

#### Query Params
| Param | Type | Default | Description |
|-------|------|---------|-------------|
| limit | number | 20 | Page size |
| offset | number | 0 | Offset |

#### Response 200
```
{ "success": true, "data": [ { "id": "uuid", "trackingDate": "2025-09-18" } ] }
```

### GET /nutrition/:id
Get an entry.

#### Response 200
```
{ "success": true, "data": { "id": "uuid", "trackingDate": "2025-09-18", ... } }
```

#### Errors
- 404 Not found

### DELETE /nutrition/:id
Delete an entry.

#### Response 200
```
{ "success": true, "message": "Entry deleted" }
```

#### Errors
- 403 Forbidden (not owner)
- 404 Entry not found

## Service Functions
| Function | Purpose | Input |
|----------|---------|-------|
| createEntry | Insert nutrition record | { userId, trackingDate, caloriesConsumed, mealsLogged } |
| listEntries | List entries for user | { userId, limit, offset } |
| getEntry | Fetch entry after ownership check | id, userId |
| deleteEntry | Delete after ownership check | id, userId |

## Controller Mapping
- Controller File: `src/controllers/nutritionController.js`
- Handlers: `createEntry`, `listEntries`, `getEntry`, `deleteEntry` mapping 1:1 to service calls with ownership & 404 handling.
- Routes: `src/routes/nutrition.js`
  - `POST /nutrition`
  - `GET /nutrition`
  - `GET /nutrition/:id`
  - `DELETE /nutrition/:id`
