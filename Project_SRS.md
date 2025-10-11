# Smart Meal Planning App - Software Requirements Specification


## Problem Statement

Access to nutritious, affordable, and culturally appropriate meals is a global challenge. Many individuals struggle with poor diet quality due to limited awareness of balanced nutrition, rising food prices, and lack of tools to optimize local ingredients. At the same time, food production and consumption patterns contribute significantly to environmental degradation, with unsustainable dietary practices increasing carbon footprints. Communities often lack platforms for sharing knowledge, recipes, and practices that promote healthier and more sustainable eating. Without data-driven insights, individuals face difficulty in aligning their food choices with personal health goals, sustainability practices, and the broader goal of reducing hunger and malnutrition worldwide.

---


## 1. Project Overview

A comprehensive meal planning application that provides intelligent meal suggestions, sustainability tracking, community sharing, and AI-powered nutrition insights.

---

## 2. Core Features

### 2.1 Smart Meal Planning

- AI-powered meal suggestions based on dietary preferences, health conditions, budget, and **automatic cultural preferences from user's origin/area**.  
- Weekly/monthly meal planning with automatic grocery list generation.  
- Recipe optimization for locally available ingredients specific to user's region.  
- Nutritional analysis and balance recommendations personalized to user's weight, height, and health goals.  
- **Cultural Integration**: Searchable Country (origin_region) and Locale/City (area_region) selectors ensure accurate cultural context.  
- **Currency-Aware Budgeting**: Users choose their preferred currency; budgets and costs are displayed and processed in that currency.

### 2.2 Sustainability Scoring

- Carbon footprint calculation for recipes and ingredients.  
- Comparative environmental analysis between meal options.  
- Monthly sustainability reports and improvement suggestions.

### 2.3 Community Sharing

- Social media sharing buttons for meal plans, recipes, and sustainability achievements.  
- Share cooking successes and completed meals on Facebook, Instagram, Twitter.  
- Achievement badges and milestone sharing to encourage community engagement.  
- Recipe rating and review system with social sharing capabilities.

### 2.4 Nutrition Tracking & AI Insights

- **Simplified User Input**: Users describe meals in simple terms; AI handles complex nutritional calculations.  
- Daily calorie tracking with visual analytics and progress indicators.  
- AI pattern analysis for eating habits and health correlations.  
- **Weekly/Monthly Reports**: Comprehensive nutrition pattern analysis and progress tracking.  
- Personalized nutrition recommendations based on user profile (weight, height, origin, area, health goals).  
- **Calorie Management**: AI suggestions for portion control and alternatives when daily limits are exceeded.  
- Weekly nutrition progress reports and deficiency alerts with cultural meal suggestions.

---

## 3. Alignment with SDG 2

Our app’s features contribute directly to SDG 2 goals:

### 3.1 End Hunger & Achieve Food Security

By providing budget-sensitive meal plans and optimizing recipes for local availability, the app supports equitable access to nutritious food and reduces reliance on costly or inaccessible options.

### 3.2 Improve Nutrition

The app tracks dietary intake and provides AI-driven personalized nutrition insights, tackling malnutrition and deficiencies by encouraging balanced diets rich in essential macro and micronutrients.

### 3.3 Promote Sustainable Agriculture

Through sustainability scoring, carbon footprint comparisons, and ingredient optimization, the app promotes awareness of food sourcing and encourages dietary choices that support eco-friendly farming and consumption.

### 3.4 Community-driven Food Culture

The social sharing and recipe exchange system fosters knowledge sharing, cultural inclusivity, and collective progress toward healthier and more sustainable food systems.

## 4. Technology Stack

### 4.1 Frontend

- **Framework**: React 19 with TypeScript  
- **State Management**: Zustand 5  
- **Styling**: Tailwind CSS 3  
- **HTTP Client**: Axios 1.12  
- **Charts & Visualization**: Recharts 3  
- **Testing**: Vitest 3 + React Testing Library + Jest DOM

### 4.2 Backend

- **Runtime**: Node.js with Express 5  
- **Authentication**: JWT (jsonwebtoken 9)  
- **Password Hashing**: bcryptjs 2.4  
- **Security**: Helmet 7, CORS 2.8, Express Rate Limit 6.8  
- **Testing**: Jest 29 + Supertest 6  

### 4.3 Database & Storage

- **Primary Database**: Neon PostgreSQL (serverless, auto-scaling)  
- **ORM**: Drizzle ORM with PostgreSQL driver (pg 8.16)

### 4.4 External APIs

- **AI Provider**: Openrouter API (frontend integration)  
- **Recipe Images**: Pixabay API for food/recipe imagery  
- **Social Media Sharing**: Web Share API + URL sharing fallbacks  
- **Currency and country API**: Restcountries API to get all countries and currencies
- **CountriesNow API**: To get cities/areas/locales for each country


### 4.5 Deployment


- **Backend Hosting**: AWS EC2 with PM2 process manager or Render 
- **Frontend Hosting**: Vercel (preferred) or Netlify  
- **Database**: Neon PostgreSQL (external service, not AWS RDS)  

---

## 5. Database Schema (PostgreSQL Tables)

### 5.1 Users Table

- **PK**: `id` (SERIAL)  
- Attributes: `email`, `name`, `password_hash`, `dietary_preferences`, `health_conditions`, `sustainability_goal`, `weight`, `height`, `age`, `gender`, `origin_region` (country), `area_region` (city/locale), `daily_calorie_target`, `currency`, `profile_completed`, `created_at`

**Note**: `origin_region` and `area_region` are selected via searchable selectors and automatically determine cultural meal preferences for AI meal planning. `currency` is used across the app and in AI prompts for budget/cost values.

### 5.2 Recipes Table

- **PK**: `id` (SERIAL)  
- **FK**: `user_id` → `users(id)`  
- Attributes: `title`, `ingredients`, `instructions`, `prep_time`, `nutrition_info`, `sustainability_score`, `carbon_footprint`, `image_url`, `created_at`

### 5.3 Meal_Plans Table

- **PK**: `id` (SERIAL)  
- **FK**: `user_id` → `users(id)`, `breakfast_recipe_id` → `recipes(id)`, `lunch_recipe_id` → `recipes(id)`, `dinner_recipe_id` → `recipes(id)`  
- Attributes: `plan_date`, `snacks`, `total_nutrition`, `daily_sustainability_score`, `budget_allocated`, `estimated_cost`, `cultural_region_applied`, `created_at`

**Note**: All meal plans automatically use user's `area_region` and `origin_region` for culturally appropriate suggestions

### 5.4 Social_Shares Table

- **PK**: `id` (SERIAL)  
- **FK**: `user_id` → `users(id)`, `recipe_id` → `recipes(id)`, `meal_plan_id` → `meal_plans(id)`  
- Attributes: `content_type`, `caption`, `platforms_shared`, `engagement_stats`, `created_at`

### 5.5 Nutrition_Tracking Table

- **PK**: `id` (SERIAL)  
- **FK**: `user_id` → `users(id)`  
- Attributes: `tracking_date`, `meals_consumed` (simple meal descriptions), `estimated_calories`, `ai_calculated_nutrition` (JSON with detailed macros/micros), `sustainability_impact`, `budget_used`, `created_at`

**User Experience**: Users input simple meal descriptions (e.g., "chicken biryani, medium portion"). AI automatically calculates detailed nutrition, sustainability scores, and budget estimates.

### 5.6 User_Achievements Table

- **PK**: `id` (SERIAL)  
- **FK**: `user_id` → `users(id)`  
- Attributes: `achievement_type`, `milestone_reached`, `social_shares_count`, `challenge_completed`, `achieved_at`

---

## 6. Application Screens

### 6.1 Authentication Flow (2 screens)

1. Login/Register Screen: Email/password authentication  
2. Onboarding Screen: Dietary preferences, health goals, sustainability targets

### 6.2 Main Application (6 screens)

1. Dashboard: Today’s meals, sustainability score, social activity  
2. Smart Meal Planning: AI recommendations, weekly calendar, sustainability-focused suggestions  
3. Recipe Discovery: Search with sustainability filters, environmental impact scores  
4. Social Sharing: Share meal plans, recipes, achievements on social media platforms  
5. Nutrition & AI Insights: Daily tracking, AI analysis, health pattern recognition  
6. Profile & Settings: User preferences, sustainability goals, app settings

### 6.3 Secondary Screens (4 screens)

1. Recipe Detail: Full recipe, nutrition info, detailed sustainability breakdown  
2. Share Content: Social media posting interface, platform selection, caption editing  
3. Nutrition Detail: Comprehensive nutrition analysis, AI recommendations  
4. Sustainability Dashboard: Monthly impact summary, carbon footprint tracking, achievement milestones

---

## 7. Key Integrations

- Social Media APIs: Web Share API with URL sharing fallbacks for Facebook, Instagram, Twitter  
- User-Generated Content: Users input their own recipes and nutrition data  
- Environmental Data: Custom sustainability database for carbon/water footprint calculations

---

## 8. AI/ML Implementation

### 8.1 Smart Meal Planning AI

- **AI Service**: Openrouter API with X-AI Grok-4-Fast model  
- **Cultural Intelligence**: AI considers user's origin_region and area_region for authentic meal suggestions  
- **Personalized Recommendations**: AI factors user's weight, height, age, gender, dietary preferences, health conditions, user-selected currency, and budget  
- **Comprehensive Recipe Generation**: AI generates detailed ingredients lists and step-by-step cooking instructions  
- **Nutritional Analysis**: Real-time calculation of calories, macros (protein, carbs, fat, fiber) per recipe  
- **Cost Estimation**: Budget-conscious meal planning with accurate cost estimates. All monetary values are generated and displayed in the user's currency  
- **Error Handling**: Robust fallback system with culturally appropriate default suggestions

### 8.2 Nutrition AI Insights

- **Frontend AI**: Openrouter and Groq integration for meal analysis and recommendations  
- **Simplified Input Processing**: Users describe meals in natural language; AI handles complex nutritional calculations  
- **Cultural Intelligence**: AI considers user's cultural background (origin_region + area_region) for appropriate suggestions  
- **Pattern Analysis**: Weekly/monthly nutrition trend identification and progress tracking  
- **Calorie Management**: Intelligent portion control suggestions when daily targets are exceeded  
- **Sustainability Scoring**: Custom algorithms using ingredient impact database for carbon footprint calculations

---

## 9. Performance & Scalability Requirements

### 9.1 Performance Targets

- Sustainability calculations: real-time  
- Fast loading, AI suggestions, and loading indicators

### 9.2 Scalability Considerations

- Neon PostgreSQL auto-scaling for database load  
- EC2 horizontal scaling for API server when needed  
- Client-side caching for frequently accessed data

---

## 10. Security & Privacy

### 10.1 Data Protection

- JWT-based secure authentication 
- Proper CORS configuration and API rate limiting

### 10.3 Feature Flags & Environment

- `ENFORCE_AI_RECIPES`: when `true`, restricts reviews/shares to AI-linked recipes (best-effort; provenance tightening planned)
- `ENABLE_MOD_ROLES`: when `true`, moderation endpoints require admin role or id in `ADMIN_USER_IDS`
- `ADMIN_USER_IDS`: comma-separated list of user ids allowed to moderate content
*** End Patch

### 10.2 Social Media Privacy

- User control over what content gets shared publicly  
- Privacy settings for achievement visibility  
- Secure integration with social media platforms via Web Share API