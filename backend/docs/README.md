# Backend Documentation Index

This folder contains low-level, implementation-oriented documentation for each backend service in the AffordableMeals platform. Use it when developing, debugging, or extending the API.

## Contents
| Service | File | Summary |
|---------|------|---------|
| Auth | `AUTH_SERVICE.md` | User registration, login, profile updates (JWT based) |
| Achievements | `ACHIEVEMENTS_SERVICE.md` | User gamification records |
| Ingredient Impacts | `INGREDIENT_IMPACTS_SERVICE.md` | Sustainability emission factors CRUD |
| Recipes | `RECIPES_SERVICE.md` | Recipe CRUD + sustainability scoring |
| Substitutions | `SUBSTITUTIONS_SERVICE.md` | Ingredient substitution rules for cultural optimization |
| Meal Plans | `MEAL_PLANS_SERVICE.md` | Daily meal plan management & aggregated scoring |
| Nutrition Tracking | `NUTRITION_SERVICE.md` | Daily nutrition logs |
| Meal Plans AI (experimental) | `MEAL_PLANS_AI.md` | Mocked AI endpoints for recommendations & auto-generation |
| Nutrition AI (experimental) | `NUTRITION_AI.md` | Mocked nutrition parsing endpoints |
| Social Shares | `SOCIAL_SHARES_SERVICE.md` | Share records & integration hooks |
| Reviews | `REVIEWS_SERVICE.md` | Recipe reviews: create, list, delete |
| Community | `COMMUNITY_SERVICE.md` | Feed, follow, trending, leaderboard, recipe stats |
| Content Moderation | `CONTENT_MODERATION_SERVICE.md` | Review policy checks, single/bulk moderation |
| Sustainability Utilities | `SUSTAINABILITY_SERVICE.md` | Internal scoring helpers |

## Architecture Overview
The backend is an Express.js application using Drizzle ORM over PostgreSQL. It exposes modular route groups (each backed by controller + service layers) and a composable sustainability scoring module that uses cached ingredient impact factors.

Layering pattern:
1. Route -> Express router defines HTTP surface.
2. Controller -> Parses request, invokes service, shapes API response, handles try/catch.
3. Service -> Business logic, validation, DB access via Drizzle.
4. DB Layer -> `schema.js` defines tables; `db.js` provides Drizzle instance.
5. Utilities/Middleware -> Auth, error handling, scoring helpers.

## Conventions
- All JSON responses include: `success` (boolean). On success may include `message` and `data`.
- Error responses: `{ success: false, message: <string>, errors?: <fieldErrors> }`.
- UUIDs generated with `uuidv4()` in services.
- Pagination: `limit` & `offset` numeric query params (defaults vary per service, usually 20 / 0).
- Dates accepted as ISO strings (YYYY-MM-DD) for date columns.
- Arrays in some create/update endpoints can be provided as actual arrays or JSON strings (service normalizes).

## Authentication
- JWT-based. Acquire token via `POST /auth/login` or `POST /auth/register` response.
- Protected routes require header: `Authorization: Bearer <token>`.
- Middleware: `requireAuth` verifies signature using `JWT_SECRET` and attaches `req.user` payload `{ sub: userId, email }`.
- Token expiry governed by `JWT_EXPIRATION` (e.g., `24h`).

## Error Handling
Centralized `errorHandler` middleware:
- Uses `err.status` if present (otherwise 500).
- Development mode (`NODE_ENV=development`) logs stack traces.
- Handles Postgres unique constraint collisions (e.g., duplicate email) returning 409 with a user-friendly message.
- Validation errors attach `errors` object for field-level feedback.

Rate limiting:
- Global limiter configured in `app.js` using `express-rate-limit`. Defaults to a 15-minute window with a maximum of 100 requests per client (clamped to Node's 32-bit timer range). 429 responses indicate rate caps reached.
- Per-route overrides can be added where needed (e.g., AI endpoints) by mounting route-specific limiters before handlers.

### Common Status Codes
| Code | Meaning | Example Trigger |
|------|---------|-----------------|
| 200 | OK | Successful GET/DELETE/PUT/PATCH |
| 201 | Created | Resource creation (POST) |
| 400 | Bad Request | Missing required field (e.g., planDate) |
| 401 | Unauthorized | Missing/invalid JWT |
| 403 | Forbidden | Ownership mismatch on update/delete |
| 404 | Not Found | Resource id not present |
| 409 | Conflict | Duplicate email registration |
| 500 | Internal Error | Unhandled exception |

## Sustainability Scoring Summary
Refer to `SUSTAINABILITY_SERVICE.md` for deep details.
- Ingredient CO2 factors loaded from DB `ingredient_impacts` (cached) with fallback defaults.
- Recipe Score: `score = max(0, 100 - carbonFootprint)`.
- Meal Plan Score: Aggregates carbonFootprint of associated recipes, then same formula.
- Cache refresh triggered on ingredient impact create/update/delete.

## Data Models (Reference)
See `../src/db/schema.js` for canonical definitions. Highlights:
- `users`: stores auth and preference JSON columns.
- `recipes`: sustainability metrics + nutritionInfo JSON.
- `meal_plans`: links recipe IDs and aggregated nutrition.
- `nutrition_tracking`: per-day logging.
- `social_shares`: content sharing metadata.
- `user_achievements`: gamification progress.
- `ingredient_impacts`: emission factors for ingredients.
- `ingredient_substitutions`: substitution rules (migration: `migrations/1707000000000_create_ingredient_substitutions.sql` and seed script `scripts/seed_ingredient_substitutions.js`).

## Environment Variables
| Variable | Purpose | Example |
|----------|---------|---------|
| DATABASE_URL | Postgres connection string | postgresql://... |
| JWT_SECRET | JWT signing secret | your_jwt_secret |
| JWT_EXPIRATION | Token lifetime | 24h |
| CORS_ORIGIN | Allowed frontend origin | http://localhost:5173 |
| PORT | Server port | 4000 |

## Pagination Pattern
Clients may supply `?limit=<n>&offset=<n>`. Services default to protective limits (20 or 100). Always cast to `Number()` before use to avoid injection or type issues.

## Validation Patterns
- The auth service performs inline validation and throws aggregated error objects.
- Missing required fields produce `err.status = 400` with `errors` map.
- Ownership checks return 403 when `userId` mismatch.

## Adding a New Service
1. Define table in `schema.js` (if needed) and run migration.
2. Create service file with business logic + validations.
3. Create controller functions handling request/response.
4. Register route file in `app.js` or equivalent central router.
5. Add documentation: new `<SERVICE>_SERVICE.md` with Purpose, Endpoints, etc.
6. Update this README index table.

## Testing Notes
- Tests located in `backend/test/*.test.js` (unit/integration style per domain).
- For new services, add tests mirroring existing patterns (auth-protected flows, validation edge cases).

## Future Enhancements (Ideas)
- Generate OpenAPI/Swagger spec automatically from route metadata.
- Introduce role-based authorization for admin-only impact edits (currently any authenticated user can edit impacts).
- Add rate limiting middleware for auth + high-traffic endpoints.
- Implement soft-delete/audit trails for compliance.
- Add moderation audit logs to track who performed content actions and why.
- Provide GraphQL aggregation layer for complex meal/recipe queries.
- Extend sustainability model with water usage & land impact dimensions.

## Glossary
| Term | Definition |
|------|------------|
| Sustainability Score | Inverted carbon footprint metric (0-100) where higher = lower emissions |
| Carbon Footprint | Summed CO2 impact across ingredients or recipes |
| Impact Factor | CO2 per unit value for an ingredient |

## Contact & Ownership
This documentation should be maintained alongside code changes. When updating service logic (validation, new fields, response shapes), update its corresponding markdown file and this index if necessary.

---
_Last updated: 2025-10-03_
