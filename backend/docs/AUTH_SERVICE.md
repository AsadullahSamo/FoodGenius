# Auth Service

## Purpose
Handles user registration, authentication (login), and profile preference updates. Issues JWT tokens for authenticated sessions.

## Related Model
`users`

| Field | Type | Notes |
|-------|------|-------|
| id | text | UUID primary key |
| name | text | User's display name |
| email | text | Unique email |
| passwordHash | text | Bcrypt hash |
| dietaryPreferences | json | e.g. { diets: ["vegan"], allergies: ["peanut"] } |
| originRegion / areaRegion | json | Origin and area used for cultural meal preferences |
| healthConditions | json | Conditions influencing nutrition |
| sustainabilityGoal | numeric | User target sustainability score (single numeric value) |
| createdAt | timestamp | Auto-set |

## Endpoints
Base path: `/auth`

### POST /auth/register
Registers a new user.

#### Input (JSON Body)
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| name | string | yes | Display name |
| email | string | yes | Valid email address |
| password | string | yes | Min 8 chars |

#### Response 201
```
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "user": {
      "id": "uuid",
      "name": "Alice",
      "email": "alice@example.com",
      "createdAt": "2025-09-18T12:00:00.000Z",
      "profile_completed": false
    },
    "token": "<jwt>"
  }
}
```

#### Errors
- 400 Validation failed (missing/invalid fields)
- 409 Email already exists

### POST /auth/login
Authenticates an existing user and returns a JWT.

#### Input (JSON Body)
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| email | string | yes | Registered email |
| password | string | yes | Plain text password |

#### Response 200
```
{
  "success": true,
  "message": "Login successful",
  "data": {
    "user": {
      "id": "uuid",
      "name": "Alice",
      "email": "alice@example.com",
      "createdAt": "2025-09-18T12:00:00.000Z",
      "profile_completed": true
    },
    "token": "<jwt>"
  }
}
```

#### Errors
- 400 Validation failed
- 401 Invalid email or password

### PATCH /auth/profile (Protected)
Updates user profile preference fields. Partial updates allowed.

#### Auth
`Authorization: Bearer <jwt>`

#### Input (JSON Body - any subset)
| Field | Type | Description |
|-------|------|-------------|
| dietaryPreferences | object | Structured preferences |
| originRegion / areaRegion | object | Cultural region fields (origin_region, area_region) |
| healthConditions | object | Health metadata |
| sustainabilityGoal | number | Eco target (single numeric value, e.g. 75) |

#### Response 200
```
{
  "success": true,
  "message": "Profile updated",
  "data": {
    "id": "uuid",
    "name": "Alice",
    "email": "alice@example.com",
    "createdAt": "2025-09-18T12:00:00.000Z",
    "dietaryPreferences": {"diets":["vegan"]},
  /* culturalPreferences removed from schema; use origin_region and area_region */
    "healthConditions": {"conditions":["diabetes"]},
    "sustainabilityGoal": 2,
    "profileCompleted": true
  }
}
```

#### Errors
- 400 No valid fields to update
- 404 User not found

## Service Functions
| Function | Purpose | Input |
|----------|---------|-------|
| register | Create user and return JWT | { name, email, password } |
| login | Verify credentials and return JWT | { email, password } |
| updateProfile | Update preference JSON fields | userId, partial profile object |
| getProfile | Fetch current user profile | userId |

### Notes
- `profile_completed` is returned on auth responses to allow the frontend to decide whether onboarding/profile completion is required.
- Updating any profile field implicitly sets `profileCompleted` to true unless explicitly overridden in the payload.

## Controller Mapping
- Controller File: `src/controllers/authController.js`
- Exported Handlers:
  - `register(req,res)` -> calls `authService.register` and returns 201 with `{ user, token }`.
  - `login(req,res)` -> calls `authService.login` and returns 200 with `{ user, token }`.
  - `updateProfile(req,res)` -> extracts `req.user.sub` as `userId`, calls `authService.updateProfile` and returns 200.
- Route File: `src/routes/auth.js`
  - `POST /auth/register` -> `register`
  - `POST /auth/login` -> `login`
  - `PATCH /auth/profile` (protected) -> `updateProfile`
