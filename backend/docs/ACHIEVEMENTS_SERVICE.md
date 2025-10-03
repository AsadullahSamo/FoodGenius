# Achievements Service

## Purpose
Records gamification achievements for users (milestones, social share counts, challenges) and lists their earned achievements.

## Related Model
`user_achievements`

| Field | Type | Notes |
|-------|------|-------|
| id | text | UUID |
| userId | text | Owner user id |
| achievementType | text | Category/type key |
| milestoneReached | text | Milestone description/key |
| socialSharesCount | integer | Number of social shares at award |
| challengeCompleted | boolean | Whether related challenge completed |
| achievedAt | timestamp | (Optional) when achieved |

## Endpoints
Base path: `/achievements` (all protected)

### POST /achievements
Awards a new achievement to the authenticated user.

#### Auth
`Authorization: Bearer <jwt>`

#### Input (JSON Body)
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| achievementType | string | no | Type identifier |
| milestoneReached | string | no | Milestone key/label |
| socialSharesCount | number | no | Count used at award |
| challengeCompleted | boolean | no | Challenge completion flag |

#### Response 201
```
{
  "success": true,
  "message": "Achievement awarded",
  "data": {
    "id": "uuid",
    "userId": "uuid",
    "achievementType": "streak",
    "milestoneReached": "7_day_streak",
    "socialSharesCount": 5,
    "challengeCompleted": true,
    "achievedAt": null
  }
}
```

### GET /achievements
Lists achievements for the authenticated user.

#### Query Params
| Param | Type | Default | Description |
|-------|------|---------|-------------|
| limit | number | 20 | Max rows |
| offset | number | 0 | Pagination offset |

#### Response 200
```
{
  "success": true,
  "data": [ { "id": "uuid", "achievementType": "streak", ... } ]
}
```

## Service Functions
| Function | Purpose | Input |
|----------|---------|-------|
| awardAchievement | Insert new achievement row | { userId, achievementType, milestoneReached, socialSharesCount, challengeCompleted } |
| listAchievements | Paginated list for user | { userId, limit, offset } |

## Auto-Award Engine
- File: `src/services/achievementEngine.js`
- Hooks invoked on share/review creation will auto-award milestones when thresholds are crossed.
- Current milestones:
  - Shares: 1 (first_share), 5, 10, 25
  - Reviews: 1 (first_review), 5, 10, 25

## Controller Mapping
- Controller File: `src/controllers/achievementsController.js`
- Handlers:
  - `awardAchievement` -> wraps `service.awardAchievement` and sets status 201.
  - `listAchievements` -> paginated list via `service.listAchievements`.
- Routes: `src/routes/achievements.js`
  - `POST /achievements` (protected) -> award achievement.
  - `GET /achievements` (protected) -> list achievements.
