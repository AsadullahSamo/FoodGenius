```markdown
# Reviews Service

## Purpose
Provides endpoints for creating, listing and deleting user reviews attached to recipes. Reviews are lightweight, user-owned records used for feedback and social signals.

## Related Model
`reviews`

| Field | Type | Notes |
|-------|------|-------|
| id | text | UUID |
| recipeId | text | Associated recipe id |
| userId | text | Author user id |
| rating | integer | 1-5 star scale |
| comment | text | Optional textual feedback |
| createdAt | timestamp | Auto-set |

## Endpoints
Base path: routes attach reviews under recipes, see `/recipes/:id/reviews` (protected to create) and `/reviews/:reviewId` for delete.

### POST /recipes/:id/reviews (Protected)
Create a review for a recipe.

Input (JSON body): `{ rating: number, comment?: string }`

Response 201:
```
{ "success": true, "message": "Review created", "data": { "id": "uuid", "recipeId": "uuid", "rating": 5, "comment": "Great!" } }
```

Errors:
- 400 validation failure (rating missing or out of range)
- 401 unauthorized

### GET /recipes/:id/reviews
List reviews for a recipe (public).

Response 200:
```
{ "success": true, "data": [ { "id": "uuid", "userId": "uuid", "rating": 4, "comment": "Nice" } ] }
```

### DELETE /reviews/:reviewId (Protected)
Delete a review (ownership required).

Response 200:
```
{ "success": true, "message": "Review deleted" }
```

## Service & Controller mapping
- Controller: `src/controllers/reviewsController.js`
- Service: `src/services/reviewsService.js`
- Route hooks: `src/routes/recipes.js` (for create/list) and `src/routes/reviews.js` (for delete)

## Notes
- Ownership check: deletes should only succeed if `req.user.sub` matches `review.userId`.
- Pagination: `GET /recipes/:id/reviews` may accept `limit`/`offset` if datasets grow large.

```
