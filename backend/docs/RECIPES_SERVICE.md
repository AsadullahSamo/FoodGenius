# Recipes Service

## Purpose
Manages user-submitted recipes including sustainability scoring derived from ingredient impacts.

## Related Model
`recipes`

| Field | Type | Notes |
|-------|------|-------|
| id | text | UUID |
| userId | text | (nullable) author id |
| title | text | Required title |
| ingredients | json | Array of { name, quantity } |
| instructions | text | Preparation steps |
| prepTime | integer | Minutes |
| nutritionInfo | json | Macro/micro breakdown |
| sustainabilityScore | numeric | 0-100 (higher = greener) |
| carbonFootprint | numeric | Calculated footprint |
| imageUrl | text | Optional image |
| createdAt | timestamp | Auto-set |

## Endpoints
Base path: `/recipes`

### POST /recipes (Protected)
Create new recipe with auto sustainability scoring.

#### Input (JSON Body)
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| title | string | yes | Recipe title |
| ingredients | array | no | [{ name, quantity }] |
| instructions | string | no | Steps |
| prepTime | number | no | Minutes |
| nutritionInfo | object | no | Nutrition summary |
| imageUrl | string | no | Image link |

#### Response 201
```
{ "success": true, "message": "Recipe created", "data": { "id": "uuid", "title": "Veg Bowl", "sustainabilityScore": 88, ... } }
```

#### Errors
- 400 Title is required

### GET /recipes
List recipes (public).

#### Query Params
| Param | Type | Default | Description |
|-------|------|---------|-------------|
| limit | number | 20 | Page size |
| offset | number | 0 | Offset |

#### Response 200
```
{ "success": true, "data": [ { "id": "uuid", "title": "Veg Bowl" } ] }
```

### GET /recipes/:id
Retrieve single recipe.

#### Response 200
```
{ "success": true, "data": { "id": "uuid", "title": "Veg Bowl" } }
```

#### Errors
- 404 Not found

### PUT /recipes/:id (Protected)
Update recipe (ownership required).

#### Response 200
```
{ "success": true, "message": "Recipe updated", "data": { "id": "uuid", ... } }
```

#### Errors
- 403 Forbidden (not owner)
- 404 Recipe not found

### DELETE /recipes/:id (Protected)
Delete recipe (ownership required).

#### Response 200
```
{ "success": true, "message": "Recipe deleted" }
```

#### Errors
- 403 Forbidden
- 404 Recipe not found

## Service Functions
| Function | Purpose | Input |
|----------|---------|-------|
| createRecipe | Insert recipe & compute sustainability | { userId, title, ingredients, ... } |
| listRecipes | List recipes | { limit, offset } |
| getRecipe | Get recipe by id | id |
| updateRecipe | Update after ownership check | id, { userId, fields } |
| deleteRecipe | Delete after ownership check | id, userId |

## Controller Mapping
- Controller File: `src/controllers/recipesController.js`
- Handlers:
	- `createRecipe` -> service.createRecipe, returns 201.
	- `listRecipes` -> service.listRecipes.
	- `getRecipe` -> service.getRecipe (404 if null).
	- `updateRecipe` -> ownership check inside service, returns updated.
	- `deleteRecipe` -> service.deleteRecipe, returns success message.
- Routes: `src/routes/recipes.js`
	- `POST /recipes` (protected)
	- `GET /recipes` (public)
	- `GET /recipes/:id` (public)
	- `PUT /recipes/:id` (protected)
	- `DELETE /recipes/:id` (protected)

	### POST /recipes/:id/optimize (Protected)
	Create a transient optimized variant of a recipe using regional substitution rules. The API consults `ingredient_substitutions` and returns a non-persistent optimized recipe by default; persistence/versioning is not performed unless an explicit workflow persists the optimized variant.

	Input: `{ targetRegion?: string, persist?: boolean }`

	Response: optimized recipe object with `metadata.optimizedFor` and `metadata.note`.
