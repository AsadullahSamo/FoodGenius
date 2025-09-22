```markdown
# Nutrition AI (Experimental)

## Purpose
Experimental endpoints for parsing free-text meal descriptions into structured nutrition entries and suggestions. Currently implemented as mocks to help frontend integration and tests.

## Endpoints
Base path: `/nutrition/ai` (protected)

### POST /nutrition/ai/parse
Input: `{ text: string }` — free text describing meals or ingredients.

Response (mock):
```
{ "success": true, "data": [ { "food": "scrambled eggs", "servings": 1, "estimatedCalories": 200 } ] }
```

### GET /nutrition/ai/report
Returns a mocked nutrition report for demonstration.

## Notes
- These endpoints are suitable for UI prototyping. When connecting to a real parsing model, sanitize inputs, apply rate-limiting and quota controls, and consider local caching for repeated requests.

```
