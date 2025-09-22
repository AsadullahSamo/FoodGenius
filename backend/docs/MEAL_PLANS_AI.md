```markdown
# Meal Plans AI (Experimental)

## Purpose
This module exposes experimental AI-assisted endpoints for recommending or auto-generating meal plans. Current implementation provides mocked responses for UI development and testing. These endpoints are not wired to a production LLM and should be treated as experimental.

## Endpoints
Base path: `/meal-plans/ai` (protected)

### POST /meal-plans/ai/recommendations
Input (JSON): `{ userId?: string, preferences?: object, dateRange?: { from?: string, to?: string } }`

Response (mock):
```
{ "success": true, "data": [ { "planDate": "2025-09-18", "breakfastRecipeId": "...", "lunchRecipeId": "..." } ] }
```

### POST /meal-plans/ai/auto-generate
Generates a full meal plan for a date or date-range.

Input: `{ userId?: string, targetDate: string, preferences?: object }`

Response (mock): returns a generated plan object. When productionizing, replace mock with LLM/AI orchestration and ensure rate limiting, input sanitization, and cost controls.

## Notes
- Because these are mocked, the payload shapes may change when connecting to a real AI backend. Keep API contracts versioned.
- If you want, I can add a small adapter to convert these endpoints to call a configured LLM client (OpenAI/Azure/Local) behind a feature flag.

```
