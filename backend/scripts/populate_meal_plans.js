#!/usr/bin/env node

import { v4 as uuidv4 } from 'uuid';
import db from '../src/db/db.js';
import { mealPlans, recipes, users } from '../src/db/schema.js';
import { eq } from 'drizzle-orm';

console.log('🚀 Enhanced Meal Plans Population Script Starting...');
console.log('📋 This script will create 30 days of meal plans with complete data');

async function populateEnhancedMealPlans() {
  try {
    // Get or create a test user
    let testUser = null;
    const existingUsers = await db.select().from(users).limit(1);
    
    if (existingUsers && existingUsers.length > 0) {
      testUser = existingUsers[0];
      console.log(`👤 Using existing user: ${testUser.name} (${testUser.id})`);
    } else {
      const newTestUser = {
        id: uuidv4(),
        name: 'Dashboard Test User',
        email: 'dashtest@affordablemeals.com',
        passwordHash: '$2b$10$XmNcT.XBBzWAujCt3ovvB.AxEeJJbEY3WZRuCCAPxsA58OXGC0qVi', // 'password123'
    dietaryPreferences: ['vegetarian', 'low-sodium'],
    healthConditions: [],
    // culturalPreferences removed from schema: use originRegion/areaRegion instead
    // sustainabilityGoals changed from JSON to a single numeric field `sustainability_goal`
    sustainabilityGoal: 75,
        originRegion: 'Mediterranean',
        areaRegion: 'Southern Europe',
        dailyCalorieTarget: 2000,
        profileCompleted: true,
        weight: 70,
        height: 175,
        age: 30,
        gender: 'male',
        createdAt: new Date()
      };
      
      try {
        // Insert user while mapping fields to the current schema shape (sustainabilityGoal numeric)
        await db.insert(users).values(newTestUser);
        testUser = newTestUser;
        console.log(`👤 Created test user: Dashboard Test User (${testUser.id})`);
      } catch (error) {
        console.error('❌ Failed to create test user:', error.message);
        process.exit(1);
      }
    }
    
    // Get all recipes
    const allRecipes = await db.select().from(recipes);
    
    if (allRecipes.length === 0) {
      console.log('❌ No recipes found. Run the recipe population script first.');
      console.log('💡 Try: node backend/scripts/populate_recipes.js');
      process.exit(1);
    }
    
    console.log(`🍽️ Found ${allRecipes.length} recipes`);
    
    // Filter recipes by meal type based on calories and characteristics
    const breakfastRecipes = allRecipes.filter(r => {
      const cal = Number(r.nutritionInfo?.calories || 0);
      return cal > 200 && cal < 500;
    });
    
    const lunchRecipes = allRecipes.filter(r => {
      const cal = Number(r.nutritionInfo?.calories || 0);
      return cal > 400 && cal < 800;
    });
    
    const dinnerRecipes = allRecipes.filter(r => {
      const cal = Number(r.nutritionInfo?.calories || 0);
      return cal > 500 && cal < 1000;
    });
    
    console.log(`📊 Recipe breakdown: ${breakfastRecipes.length} breakfast, ${lunchRecipes.length} lunch, ${dinnerRecipes.length} dinner`);
    
    // Clear existing meal plans for this user (optional - comment out if you want to keep existing data)
    try {
      await db.delete(mealPlans).where(eq(mealPlans.userId, testUser.id));
      console.log('🗑️ Cleared existing meal plans for user');
    } catch (error) {
      console.log('ℹ️ No existing meal plans to clear');
    }
    
    const mealPlansData = [];
    const today = new Date();
    const budgetOptions = [30, 40, 50, 60, 75, 100]; // Different budget levels
    const culturalRegions = ['Mediterranean', 'Asian', 'American', 'European', 'Latin American'];
    
    console.log('📅 Generating 30 days of meal plans...');
    
    for (let i = 0; i < 30; i++) {
      const planDate = new Date(today);
      planDate.setDate(today.getDate() - i);
      
      // Select random recipes for each meal
      const selectedBreakfast = breakfastRecipes[Math.floor(Math.random() * breakfastRecipes.length)];
      const selectedLunch = lunchRecipes[Math.floor(Math.random() * lunchRecipes.length)];
      const selectedDinner = dinnerRecipes[Math.floor(Math.random() * dinnerRecipes.length)];
      
      const selectedRecipes = [selectedBreakfast, selectedLunch, selectedDinner].filter(Boolean);
      
      // Calculate aggregated nutrition
      const totalCalories = selectedRecipes.reduce((sum, r) => sum + Number(r.nutritionInfo?.calories || 0), 0);
      const totalProtein = selectedRecipes.reduce((sum, r) => sum + Number(r.nutritionInfo?.protein || 0), 0);
      const totalCarbs = selectedRecipes.reduce((sum, r) => sum + Number(r.nutritionInfo?.carbohydrates || 0), 0);
      const totalFat = selectedRecipes.reduce((sum, r) => sum + Number(r.nutritionInfo?.fat || 0), 0);
      const totalFiber = selectedRecipes.reduce((sum, r) => sum + Number(r.nutritionInfo?.fiber || 0), 0);
      
      // Calculate sustainability score (average of all recipes)
      const avgSustainabilityScore = selectedRecipes.length > 0 
        ? selectedRecipes.reduce((sum, r) => sum + Number(r.sustainabilityScore || 50), 0) / selectedRecipes.length
        : 50;
      
      // Calculate costs
      const totalEstimatedCost = selectedRecipes.reduce((sum, r) => sum + Number(r.estimatedCost || 0), 0);
      const budgetAllocated = budgetOptions[Math.floor(Math.random() * budgetOptions.length)];
      
      // Add some variation to sustainability scores for better trend visualization
      const scoreVariation = (Math.random() - 0.5) * 20; // ±10 points variation
      const finalSustainabilityScore = Math.max(10, Math.min(100, Math.round(avgSustainabilityScore + scoreVariation)));
      
      const mealPlan = {
        id: uuidv4(),
        userId: testUser.id,
        planDate: planDate,
        breakfastRecipeId: selectedBreakfast?.id || null,
        lunchRecipeId: selectedLunch?.id || null,
        dinnerRecipeId: selectedDinner?.id || null,
        snacks: [
          { name: 'Apple', quantity: 1, unit: 'piece', calories: 95 },
          { name: 'Almonds', quantity: 28, unit: 'g', calories: 164 }
        ],
        totalNutrition: {
          calories: Math.round(totalCalories + 259), // Include snack calories
          protein: Math.round(totalProtein + 6),
          carbohydrates: Math.round(totalCarbs + 25),
          fat: Math.round(totalFat + 14),
          fiber: Math.round(totalFiber + 7),
          sodium: Math.round(Math.random() * 1500 + 500), // 500-2000mg
          sugar: Math.round(Math.random() * 50 + 20) // 20-70g
        },
        dailySustainabilityScore: finalSustainabilityScore,
        budgetAllocated: budgetAllocated,
        estimatedCost: Math.round((totalEstimatedCost + Math.random() * 5) * 100) / 100, // Add small variation
        culturalRegionApplied: culturalRegions[Math.floor(Math.random() * culturalRegions.length)],
        createdAt: new Date(planDate.getTime() + Math.random() * 24 * 60 * 60 * 1000) // Random time during the day
      };
      
      mealPlansData.push(mealPlan);
    }
    
    console.log('💾 Inserting meal plans into database...');
    
    let successCount = 0;
    let errorCount = 0;
    
    for (const [index, mealPlan] of mealPlansData.entries()) {
      try {
        await db.insert(mealPlans).values(mealPlan);
        
        const budgetStatus = mealPlan.estimatedCost > mealPlan.budgetAllocated ? '🔴' : '🟢';
        console.log(`${String(index + 1).padStart(2, '0')}. ${mealPlan.planDate.toISOString().split('T')[0]} | Score: ${String(mealPlan.dailySustainabilityScore).padStart(2)} | Budget: $${mealPlan.budgetAllocated} / Spent: $${mealPlan.estimatedCost} ${budgetStatus}`);
        
        successCount++;
      } catch (error) {
        console.error(`❌ Day ${index + 1} failed:`, error.message);
        errorCount++;
      }
    }
    
    console.log('\n🎉 Meal Plans Population Complete!');
    console.log(`✅ Successfully created: ${successCount} meal plans`);
    console.log(`❌ Failed: ${errorCount} meal plans`);
    
    if (successCount > 0) {
      console.log('\n📊 Summary of Generated Data:');
      console.log(`👤 User: ${testUser.name} (${testUser.id})`);
      console.log(`📅 Date range: ${mealPlansData[mealPlansData.length - 1].planDate.toISOString().split('T')[0]} to ${mealPlansData[0].planDate.toISOString().split('T')[0]}`);
      console.log(`🍽️ Meals per plan: 3 (breakfast, lunch, dinner) + 2 snacks`);
      console.log(`💰 Budget range: $${Math.min(...mealPlansData.map(p => p.budgetAllocated))} - $${Math.max(...mealPlansData.map(p => p.budgetAllocated))}`);
      console.log(`💸 Cost range: $${Math.min(...mealPlansData.map(p => p.estimatedCost)).toFixed(2)} - $${Math.max(...mealPlansData.map(p => p.estimatedCost)).toFixed(2)}`);
      console.log(`🌱 Sustainability range: ${Math.min(...mealPlansData.map(p => p.dailySustainabilityScore))} - ${Math.max(...mealPlansData.map(p => p.dailySustainabilityScore))}`);
      console.log(`🥗 Complete nutrition data for each plan`);
      console.log(`🌍 Cultural regions: ${[...new Set(mealPlansData.map(p => p.culturalRegionApplied))].join(', ')}`);
      
      console.log('\n🎯 What you can now test:');
      console.log('✅ Dashboard meal plan display with budget info');
      console.log('✅ Sustainability trend chart (30 days of data)');
      console.log('✅ Recipe details modal for saved recipes');
      console.log('✅ Budget vs actual cost comparison');
      console.log('✅ Complete nutrition analysis');
      
      console.log('\n🔗 Next steps:');
      console.log('1. Refresh your dashboard to see today\'s meal plan');
      console.log('2. Check the sustainability trend chart');
      console.log('3. Click on recipes to see detailed information');
      console.log('4. Test meal plan modification and saving');
    }
    
    process.exit(0);
    
  } catch (error) {
    console.error('💥 Fatal error during meal plans population:', error);
    console.error(error.stack);
    process.exit(1);
  }
}

// Handle script interruption
process.on('SIGINT', () => {
  console.log('\n⏹️ Script interrupted by user');
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\n⏹️ Script terminated');
  process.exit(0);
});

populateEnhancedMealPlans();
