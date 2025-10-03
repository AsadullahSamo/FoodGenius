```markdown
# Content Moderation Service

## Purpose
Automated moderation for user-generated content (currently recipe reviews). Provides single-item and bulk moderation endpoints.

## Related Files
- Policy config: `src/config/moderationPolicies.js`
- Service: `src/services/contentModerationService.js`
- Controller: `src/controllers/contentModerationController.js`
- Routes: `src/routes/moderation.js`

## Endpoints
Base path: `/moderation` (Protected; optional admin gating)

### POST /moderation/reviews/:reviewId/moderate
Moderates a single review by applying policy checks (length, banned words). If violations found, marks `is_moderated=true` with reason.

Auth: `Authorization: Bearer <jwt>`
Role: When `ENABLE_MOD_ROLES=true`, requires admin: user role `admin` or id in `ADMIN_USER_IDS`.

Response 200:
```
{ "success": true, "data": { "id": "uuid", "isModerated": true, "moderationReason": "Contains banned term: ..." } }
```

### POST /moderation/bulk
Bulk-scan recent reviews and mark those with violations.

Query params:
- `limit` (number, default 100)

Auth/Role: same as above.

Response 200:
```
{ "success": true, "data": [ { "id": "uuid", "isModerated": true, ... } ] }
```

## Policy Configuration
`src/config/moderationPolicies.js`
```
{
  maxCommentLength: 500,
  bannedWords: ["hate", "kill", "racist"]
}
```
Function `checkTextForViolations(text)` returns `null` or a string reason.

## Environment Variables
- `ENABLE_MOD_ROLES` ("true" to enforce admin checks)
- `ADMIN_USER_IDS` (comma-separated user ids allowed for moderation)
```
