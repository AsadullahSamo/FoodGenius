# Social Shares Service

## Purpose
Records user social sharing activity for recipes or meal plans. Enables tracking engagement and integration with achievements.

## Related Model
`social_shares`

| Field | Type | Notes |
|-------|------|-------|
| id | text | UUID |
| userId | text | Owner |
| recipeId | text | Recipe shared (nullable) |
| mealPlanId | text | Meal plan shared (nullable) |
| contentType | text | Type (e.g., "recipe", "meal_plan") |
| caption | text | User caption |
| platformsShared | json | Array of platform identifiers |
| engagementStats | json | Future stats (likes, etc.) |
| communityVisibility | boolean | Defaults true, whether to appear in community |
| achievementId | text | Optional related achievement id |
| createdAt | timestamp | Auto-set |

## Endpoints
Base path: `/social-shares` (all protected)

### POST /social-shares
Record a social share action.

#### Auth
`Authorization: Bearer <jwt>`

#### Input (JSON Body)
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| recipeId | string | no | Recipe id if sharing recipe |
| mealPlanId | string | no | Meal plan id if sharing plan |
| contentType | string | no | Content type key |
| caption | string | no | Share caption |
| platformsShared | array | no | Array of platforms (e.g. ["instagram"]) |

#### Response 201
```
{ "success": true, "message": "Share recorded", "data": { "id": "uuid", "recipeId": "...", "platformsShared": ["instagram"] } }
```

### GET /social-shares
List user share records.

#### Query Params
| Param | Type | Default | Description |
|-------|------|---------|-------------|
| limit | number | 20 | Page size |
| offset | number | 0 | Offset |

#### Response 200
```
{ "success": true, "data": [ { "id": "uuid", "contentType": "recipe" } ] }
```

## Service Functions
| Function | Purpose | Input |
|----------|---------|-------|
| createShare | Insert share record | { userId, recipeId, mealPlanId, contentType, caption, platformsShared, communityVisibility, achievementId } |
| listShares | List shares for user | { userId, limit, offset } |

## Controller Mapping
- Controller File: `src/controllers/socialSharesController.js`
- Handlers:
	- `createShare` -> service.createShare, returns 201.
	- `listShares` -> service.listShares.
- Routes: `src/routes/socialShares.js`
	- `POST /social-shares`
	- `GET /social-shares`

## Notes
- Creates a `community_activity` row on successful share (for feed/trending).
- Triggers achievement engine to check milestones (e.g., first share, 5/10/25 shares).

## Open Graph images and third‑party CDNs

Some CDNs (e.g., Pixabay) block social scrapers (Facebook, X/Twitter, LinkedIn) from fetching image URLs directly. To ensure reliable previews:

- Use the first‑party OG image fetcher: `/og-image/fetch?url=<encodedSourceUrl>`.
- This endpoint downloads the image with appropriate headers, stores a cached copy under `/uploads/og/`, and returns a stable same-origin file URL via `/og-image/file/:name`.
- The share preview HTML (`/share/:id`) sets `og:image` to the fetcher URL so platforms that follow redirects and scripts receive a resolvable, cacheable image.

Endpoints:
- `GET /og-image/fetch?url=<encoded>` → `{ success, url }` JSON with the first‑party image URL
- `GET /og-image/file/:name` → serves cached image with long‑term caching headers

Caveats:
- Max cached image size is limited (~5MB).
- Only image content types are cached.
