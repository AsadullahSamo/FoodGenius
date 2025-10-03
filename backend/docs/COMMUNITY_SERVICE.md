```markdown
# Community Service

## Purpose
Community features: personalized activity feed, follow/unfollow, trending items, leaderboard, and per-recipe stats.

## Related Models
- `community_activity` — activity stream rows (review created, recipe shared, achievement earned, etc.).
- `user_following` — follower/following relationships.
- `recipe_reviews` — used for stats.
- `social_shares` — used for stats.

## Endpoints
Base path: `/community`

### GET /community/feed (Protected)
Returns activity from the authenticated user and those they follow (reverse-chronological).

Query params:
- `limit` (number, default 20)
- `offset` (number, default 0)

Response 200:
```
{ "success": true, "data": [ { "id": "uuid", "userId": "uuid", "activityType": "review_created", "resourceType": "recipe", "resourceId": "uuid", "metadata": {"reviewId": "uuid", "rating": 5}, "createdAt": "..." } ] }
```

### POST /community/follow (Protected)
Follow a user.

Body:
```
{ "userId": "<uuid-of-user-to-follow>" }
```

Response 201:
```
{ "success": true, "data": { "followerId": "uuid", "followingId": "uuid" } }
```

### POST /community/unfollow (Protected)
Unfollow a user.

Body:
```
{ "userId": "<uuid-of-user-to-unfollow>" }
```

Response 200:
```
{ "success": true }
```

### GET /community/trending
Returns a ranked list of recent activities using weighted scoring with time decay. Public.

Query params:
- `limit` (number, default 10)

Scoring (current defaults):
- review_created: base 5 + up to +2 based on rating
- recipe_shared: base 4 + engagement contribution (capped)
- helpful_vote_given: base 2
- achievement_earned: base 3

Time decay: exponential, half-life 12h (recent items score higher).

Caching: results cached in-memory for ~60s to reduce load.

Response 200: same activity shape as feed, plus `score`.

### GET /community/leaderboard
Aggregates user scores (weighted + decayed) over the last ~30 days; returns top users. Public.

Query params:
- `limit` (number, default 10)

Response 200:
```
{ "success": true, "data": [ { "userId": "uuid", "score": 42.35 } ] }
```

### GET /community/recipes/:id/stats
Returns review/share statistics for a recipe. Public.

Response 200:
```
{ "success": true, "data": { "reviewCount": 3, "averageRating": 4.67, "helpfulVotes": 2, "shareCount": 1 } }
```

## Notes
- Trending/leaderboard are read-scaled and lightly cached. Defaults can be tuned in service code.
- Activity is written by other services (e.g., on review create or social share create).
```
