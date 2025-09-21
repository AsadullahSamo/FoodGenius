#!/usr/bin/env node

import { v4 as uuidv4 } from 'uuid';
import db from '../src/db/db.js';
import { mealPlans, recipes, users } from '../src/db/schema.js';
import { eq } from 'drizzle-orm';

console.log('🚀 Starting meal plans population script...');

async function populateMealPlans() {
  try {
    // Get test user or create one if needed
    let testUser = null;
    const existingUsers = await db.select().from(users).limit(1);
    
    if (existingUsers && existingUsers.length > 0) {
      testUser = existingUsers[0];
      console.log(`🧑‍💻 Using existing user: ${testUser.name} (${testUser.id})`);
    } else {
      const newTestUser = {
        id: uuidv4(),
        name: 'Test User',
        email: 'test@example.com',
        passwordHash: '$2b$10$XmNcT.XBBzWAujCt3ovvB.AxEeJJbEY3WZRuCCAPxsA58OXGC0qVi', // 'password123'
        dietaryPreferences: { vegetarian: false, vegan: false, glutenFree: false },
        healthConditions: [],
        culturalPreferences: [],
        sustainabilityGoals: { reduceCarbonFootprint: true, reduceWaste: true },
        createdAt: new Date()
      };
      
      try {
        await db.insert(users).values(newTestUser);
        testUser = newTestUser;
        console.log(`🧑‍💻 Created new test user: Test User (${testUser.id})`);
      } catch (error) {
        console.error('❌ Failed to create test user:', error.message);
        process.exit(1);
      }
    }
    
    if (!testUser || !testUser.id) {
      console.error('❌ Could not determine a user ID for meal plans');
      process.exit(1);
    }
    
    const allRecipes = await db.select().from(recipes);
    
    if (allRecipes.length === 0) {
      console.log('❌ No recipes found in database. Please populate recipes first.');
      process.exit(1);
    }
    
    console.log(`📊 Found ${allRecipes.length} recipes. Creating 30 meal plans over the past month...`);
    
    const mealPlansData = [];
    const today = new Date();
    
    for (let i = 0; i < 30; i++) {
      const planDate = new Date(today);
      planDate.setDate(today.getDate() - i);
      
      const breakfastRecipes = allRecipes.filter(r => r.nutritionInfo.calories && r.nutritionInfo.calories < 400);
      const lunchRecipes = allRecipes.filter(r => r.nutritionInfo.calories && r.nutritionInfo.calories >= 400 && r.nutritionInfo.calories < 700);
      const dinnerRecipes = allRecipes.filter(r => r.nutritionInfo.calories && r.nutritionInfo.calories >= 300);
      
      const selectedBreakfast = breakfastRecipes[Math.floor(Math.random() * breakfastRecipes.length)];
      const selectedLunch = lunchRecipes[Math.floor(Math.random() * lunchRecipes.length)];
      const selectedDinner = dinnerRecipes[Math.floor(Math.random() * dinnerRecipes.length)];
      
      const selectedRecipes = [selectedBreakfast, selectedLunch, selectedDinner].filter(Boolean);
      const avgSustainabilityScore = selectedRecipes.reduce((sum, recipe) => sum + Number(recipe.sustainabilityScore || 0), 0) / selectedRecipes.length;
      const totalCalories = selectedRecipes.reduce((sum, recipe) => sum + Number(recipe.nutritionInfo.calories || 0), 0);
      const totalProtein = selectedRecipes.reduce((sum, recipe) => sum + Number(recipe.nutritionInfo.protein || 0), 0);
      const totalCarbs = selectedRecipes.reduce((sum, recipe) => sum + Number(recipe.nutritionInfo.carbs || 0), 0);
      const totalFat = selectedRecipes.reduce((sum, recipe) => sum + Number(recipe.nutritionInfo.fat || 0), 0);
      
      const mealPlan = {
        id: uuidv4(),
        userId: testUser.id,
        planDate: planDate,
        breakfastRecipeId: selectedBreakfast?.id || null,
        lunchRecipeId: selectedLunch?.id || null,
        dinnerRecipeId: selectedDinner?.id || null,
        snacks: [],
        totalNutrition: {
          calories: Math.round(totalCalories),
          protein: Math.round(totalProtein),
          carbs: Math.round(totalCarbs),
          fat: Math.round(totalFat)
        },
        dailySustainabilityScore: Math.round(avgSustainabilityScore),
        createdAt: new Date(planDate.getTime() + Math.random() * 24 * 60 * 60 * 1000)
      };
      
      mealPlansData.push(mealPlan);
    }
    
    let successCount = 0;
    let errorCount = 0;
    
    for (const mealPlan of mealPlansData) {
      try {
        await db.insert(mealPlans).values(mealPlan);
        console.log(`✅ ${mealPlan.planDate.toISOString().split('T')[0]} (Score: ${mealPlan.dailySustainabilityScore})`);
        successCount++;
      } catch (error) {
        console.error(`❌ Failed to insert meal plan for ${mealPlan.planDate.toISOString().split('T')[0]}:`, error.message);
        errorCount++;
      }
    }
    
    console.log('\n🎉 Meal plans population completed!');
    console.log(`✅ Successfully inserted: ${successCount} meal plans`);
    console.log(`❌ Failed insertions: ${errorCount} meal plans`);
    
    if (successCount > 0) {
      console.log('\n📈 Meal Plan Summary:');
      console.log(`👤 All meal plans assigned to user: ${testUser.name} (${testUser.id})`);
      console.log('📅 Created 30 days of meal plans going back from today');
      console.log('🍳 Each plan includes breakfast, lunch, and dinner');
      console.log('📊 Sustainability scores calculated from recipe combinations');
      console.log('🥗 Total nutrition aggregated from selected recipes');
      console.log('\n🚀 Ready to test your dashboard and sustainability trends!');
    }
    
    process.exit(0);
    
  } catch (error) {
    console.error('💥 Fatal error during meal plans population:', error);
    process.exit(1);
  }
}

populateMealPlans();
