````markdown
# Ingredient Substitutions Service

## Purpose
Provides a small, versionable knowledge base of ingredient substitutions used for cultural optimization and recipe adaptation. Rules can be scoped to regions and may include unit-aware hints.

## Related Model
`ingredient_substitutions` (see `src/db/schema.js`)

| Field | Type | Notes |
|-------|------|-------|
| id | text | UUID |
| match_pattern | text | Regex or substring used to match ingredient names |
| replace_with | text | Replacement ingredient name |
| region | text | Optional region key (e.g., `indian`, `mediterranean`) |
| unit_aware | boolean | Whether substitution requires unit conversions/ratio adjustments |
| notes | text | Admin notes |
| created_at | timestamp | Auto-set |

## Endpoints
Base path: `/substitutions` (protected)

### GET /substitutions
List substitution rules.

### POST /substitutions
Create a rule. Body: `{ matchPattern, replaceWith, region?, unitAware?, notes? }`.

### PUT /substitutions/:id
Update a rule.

### DELETE /substitutions/:id
Delete a rule.

## Service
- `src/services/substitutionsService.js` contains helpers to list substitutions for a region and to apply them to a recipe ingredient list.
- Substitutions are applied using regular expressions first, with a substring fallback.

## Migration & Seeding
- Migration SQL: `migrations/1707000000000_create_ingredient_substitutions.sql`
- Example seed script: `scripts/seed_ingredient_substitutions.js`

## Notes & Next Steps
- Current substitutions are simple name-based mappings. Future improvements:
  - Record version/provenance when optimizations are persisted.
  - Add unit-aware ratio adjustments (for weight/volume differences).
  - Provide an admin UI for managing rules.

````
