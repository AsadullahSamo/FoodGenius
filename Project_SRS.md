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
- Recipe optimization for locally available ingredients specific to user's region (Sindh, KPK, etc.).  
- Nutritional analysis and balance recommendations personalized to user's weight, height, and health goals.  
- **Cultural Integration**: All meal plans automatically incorporate regional cuisines based on user's area and origin.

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

- Web Application: React.js with Vite  
- State Management: **zustand**  
- Styling: Tailwind CSS  
- HTTP Client: Axios

### 4.2 Backend

- API Server: Node.js with Express.js  
- Authentication: JWT (JSON Web Tokens)  
- Password Hashing: bcrypt  
- File Upload: Direct S3 upload with AWS SDK

### 4.3 Database & Storage

- Primary Database: Neon PostgreSQL (serverless)  
- Image Storage: Amazon S3  
- Environment: AWS EC2 (for Node.js server hosting)

### 4.4 External APIs

- User-Generated Content: Users input their own recipes and nutrition data  
- Social Media: Web Share API + URL sharing (fallback mechanism)

### 4.5 AI/ML Services

- Recommendation Engine: TensorFlow.js (client-side collaborative filtering), pattern recognition and analysis, calorie and other important metrics calculations and weekly/monthly nutritional pattern and reports.
- Gemini API (secondary) for cultural intelligence, complex culture aware context-based and user's profile based meal suggestions, complex nutritional advice, budget-friendly recommendations

### 4.6 Deployment

- Frontend Hosting: Vercel (Recommended and preferred) or Netlify  
- Backend Hosting: AWS EC2 with PM2 process manager

---

## 5. Database Schema (PostgreSQL Tables)

### 5.1 Users Table

- **PK**: `id` (SERIAL)  
- Attributes: `email`, `name`, `password_hash`, `dietary_preferences`, `health_conditions`, `cultural_preferences`, `sustainability_goals`, `weight`, `height`, `age`, `gender`, `origin_region` (Asian), `area_region` (Sindh, KPK, etc.), `health_goals`, `daily_calorie_target`, `profile_completed`, `created_at`

**Note**: `origin_region` and `area_region` automatically determine cultural meal preferences for AI meal planning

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

- TensorFlow.js Collaborative Filtering: Client-side recommendation engine using user preferences and ratings  
- Custom Scoring Algorithms: Sustainability scoring based on predefined ingredient impact values  
- Pattern Recognition: User preference learning from meal selection history using TensorFlow.js

### 8.2 Nutrition AI Insights

- **Hybrid AI Approach**: TensorFlow.js (primary) for privacy-focused calculations + Gemini API (secondary) for cultural intelligence  
- **Weekly/Monthly Pattern Analysis**: Comprehensive weekly/monthly nutrition trend identification and progress reports  
- **Cultural Intelligence**: AI considers user's origin (Asian) and area (Sindh, KPK) for culturally appropriate meal suggestions  
- **Simplified Input Processing**: AI converts simple meal descriptions to detailed nutritional breakdowns  
- **Calorie Management**: Intelligent suggestions for portion adjustments when daily targets are exceeded  
- **Personalized Recommendations**: Based on user's weight, height, activity level, and regional food preferences  
- **Budget-Conscious Suggestions**: AI factors budget constraints into nutrition and meal planning recommendations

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
- S3 bucket encryption for social sharing images using pre-signed URLs  
- Proper CORS configuration and API rate limiting

### 10.2 Social Media Privacy

- User control over what content gets shared publicly  
- Privacy settings for achievement visibility  
- Secure integration with social media platforms via Web Share API