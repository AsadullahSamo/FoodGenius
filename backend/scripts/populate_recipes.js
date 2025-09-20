#!/usr/bin/env node

import { v4 as uuidv4 } from 'uuid';
import db from '../src/db/db.js';
import { recipes } from '../src/db/schema.js';
import { scoreRecipe } from '../src/services/sustainabilityService.js';

console.log('🚀 Starting recipe population script...');

const recipeData = [
  // HIGH SUSTAINABILITY RECIPES (Plant-based, low carbon footprint)
  {
    id: 'recipe-001',
    title: 'Mediterranean Lentil Salad',
    ingredients: [{"name": "lentils", "quantity": 2}, {"name": "tomato", "quantity": 3}, {"name": "lettuce", "quantity": 1}, {"name": "olive oil", "quantity": 0.1}],
    instructions: 'Cook lentils until tender. Mix with chopped tomatoes and lettuce. Drizzle with olive oil.',
    prepTime: 15,
    nutritionInfo: {"calories": 350, "protein": 18, "carbs": 45, "fat": 8},
    imageUrl: 'https://images.unsplash.com/photo-1540189549336-e6e99c3679fe?w=400&h=300&fit=crop'
  },
  {
    id: 'recipe-002',
    title: 'Quinoa Veggie Bowl',
    ingredients: [{"name": "quinoa", "quantity": 1}, {"name": "beans", "quantity": 1}, {"name": "tomato", "quantity": 2}, {"name": "lettuce", "quantity": 1}],
    instructions: 'Cook quinoa. Steam vegetables. Combine with beans and serve.',
    prepTime: 20,
    nutritionInfo: {"calories": 380, "protein": 16, "carbs": 58, "fat": 6},
    imageUrl: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=400&h=300&fit=crop'
  },
  {
    id: 'recipe-003',
    title: 'Chickpea Curry',
    ingredients: [{"name": "beans", "quantity": 2}, {"name": "tomato", "quantity": 3}, {"name": "rice", "quantity": 1}, {"name": "onion", "quantity": 1}],
    instructions: 'Sauté onions, add tomatoes and chickpeas. Simmer with spices. Serve over rice.',
    prepTime: 25,
    nutritionInfo: {"calories": 420, "protein": 20, "carbs": 65, "fat": 8},
    imageUrl: 'https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=400&h=300&fit=crop'
  },
  {
    id: 'recipe-004',
    title: 'Vegetable Stir Fry',
    ingredients: [{"name": "broccoli", "quantity": 2}, {"name": "carrot", "quantity": 2}, {"name": "tofu", "quantity": 1}, {"name": "rice", "quantity": 1}],
    instructions: 'Heat oil in wok. Stir fry vegetables and tofu. Serve over rice.',
    prepTime: 12,
    nutritionInfo: {"calories": 320, "protein": 15, "carbs": 48, "fat": 7},
    imageUrl: 'https://images.unsplash.com/photo-1512058564366-18510be2db19?w=400&h=300&fit=crop'
  },
  {
    id: 'recipe-005',
    title: 'Sweet Potato Black Bean Tacos',
    ingredients: [{"name": "sweet potato", "quantity": 2}, {"name": "beans", "quantity": 1}, {"name": "lettuce", "quantity": 1}, {"name": "tomato", "quantity": 1}],
    instructions: 'Roast sweet potatoes. Warm beans. Assemble tacos with vegetables.',
    prepTime: 30,
    nutritionInfo: {"calories": 340, "protein": 12, "carbs": 58, "fat": 5},
    imageUrl: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ca4b?w=400&h=300&fit=crop'
  },
  {
    id: 'recipe-006',
    title: 'Mushroom Barley Risotto',
    ingredients: [{"name": "mushrooms", "quantity": 2}, {"name": "barley", "quantity": 1}, {"name": "onion", "quantity": 1}, {"name": "garlic", "quantity": 0.1}],
    instructions: 'Sauté mushrooms and onions. Add barley and broth. Simmer until creamy.',
    prepTime: 35,
    nutritionInfo: {"calories": 290, "protein": 10, "carbs": 52, "fat": 4},
    imageUrl: 'https://images.unsplash.com/photo-1565299507177-b0ac66763828?w=400&h=300&fit=crop'
  },
  {
    id: 'recipe-007',
    title: 'Spinach Lentil Soup',
    ingredients: [{"name": "lentils", "quantity": 1.5}, {"name": "spinach", "quantity": 2}, {"name": "carrot", "quantity": 1}, {"name": "onion", "quantity": 1}],
    instructions: 'Boil lentils with vegetables. Add spinach at the end. Season to taste.',
    prepTime: 25,
    nutritionInfo: {"calories": 280, "protein": 16, "carbs": 45, "fat": 3},
    imageUrl: 'https://images.unsplash.com/photo-1547592180-85f173990554?w=400&h=300&fit=crop'
  },
  {
    id: 'recipe-008',
    title: 'Cauliflower Rice Bowl',
    ingredients: [{"name": "cauliflower", "quantity": 1}, {"name": "beans", "quantity": 1}, {"name": "tomato", "quantity": 2}, {"name": "avocado", "quantity": 0.5}],
    instructions: 'Rice cauliflower in food processor. Steam and mix with beans and vegetables.',
    prepTime: 18,
    nutritionInfo: {"calories": 310, "protein": 14, "carbs": 35, "fat": 12},
    imageUrl: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=400&h=300&fit=crop'
  },

  // MEDIUM SUSTAINABILITY RECIPES (Mixed ingredients)
  {
    id: 'recipe-009',
    title: 'Chicken Veggie Stir Fry',
    ingredients: [{"name": "chicken", "quantity": 1}, {"name": "broccoli", "quantity": 1}, {"name": "carrot", "quantity": 1}, {"name": "rice", "quantity": 1}],
    instructions: 'Stir fry chicken until cooked. Add vegetables. Serve over rice.',
    prepTime: 15,
    nutritionInfo: {"calories": 450, "protein": 35, "carbs": 42, "fat": 12},
    imageUrl: 'https://images.unsplash.com/photo-1512058564366-18510be2db19?w=400&h=300&fit=crop'
  },
  {
    id: 'recipe-010',
    title: 'Fish Tacos',
    ingredients: [{"name": "fish", "quantity": 1}, {"name": "lettuce", "quantity": 1}, {"name": "tomato", "quantity": 1}, {"name": "avocado", "quantity": 0.5}],
    instructions: 'Grill fish with spices. Assemble tacos with fresh vegetables.',
    prepTime: 20,
    nutritionInfo: {"calories": 380, "protein": 28, "carbs": 25, "fat": 18},
    imageUrl: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ca4b?w=400&h=300&fit=crop'
  },
  {
    id: 'recipe-011',
    title: 'Chicken Caesar Salad',
    ingredients: [{"name": "chicken", "quantity": 1}, {"name": "lettuce", "quantity": 2}, {"name": "cheese", "quantity": 0.5}, {"name": "croutons", "quantity": 0.5}],
    instructions: 'Grill chicken breast. Toss lettuce with dressing, cheese, and croutons.',
    prepTime: 12,
    nutritionInfo: {"calories": 420, "protein": 32, "carbs": 18, "fat": 24},
    imageUrl: 'https://images.unsplash.com/photo-1540189549336-e6e99c3679fe?w=400&h=300&fit=crop'
  },
  {
    id: 'recipe-012',
    title: 'Turkey Meatballs with Pasta',
    ingredients: [{"name": "turkey", "quantity": 1}, {"name": "pasta", "quantity": 1}, {"name": "tomato", "quantity": 2}, {"name": "onion", "quantity": 0.5}],
    instructions: 'Form turkey into meatballs. Cook in tomato sauce. Serve over pasta.',
    prepTime: 30,
    nutritionInfo: {"calories": 480, "protein": 30, "carbs": 52, "fat": 15},
    imageUrl: 'https://images.unsplash.com/photo-1551782450-17144efb9c50?w=400&h=300&fit=crop'
  },
  {
    id: 'recipe-013',
    title: 'Salmon with Vegetables',
    ingredients: [{"name": "fish", "quantity": 1.5}, {"name": "broccoli", "quantity": 1}, {"name": "potato", "quantity": 2}, {"name": "olive oil", "quantity": 0.1}],
    instructions: 'Bake salmon with seasoning. Steam vegetables and roast potatoes.',
    prepTime: 25,
    nutritionInfo: {"calories": 520, "protein": 35, "carbs": 38, "fat": 22},
    imageUrl: 'https://images.unsplash.com/photo-1467003909585-2f8a72700288?w=400&h=300&fit=crop'
  },
  {
    id: 'recipe-014',
    title: 'Chicken and Rice',
    ingredients: [{"name": "chicken", "quantity": 1}, {"name": "rice", "quantity": 1}, {"name": "carrot", "quantity": 1}, {"name": "peas", "quantity": 0.5}],
    instructions: 'Cook chicken and rice together with vegetables. One-pot meal.',
    prepTime: 35,
    nutritionInfo: {"calories": 490, "protein": 32, "carbs": 55, "fat": 12},
    imageUrl: 'https://images.unsplash.com/photo-1586190848861-99aa4a171e90?w=400&h=300&fit=crop'
  },
  {
    id: 'recipe-015',
    title: 'Egg Fried Rice',
    ingredients: [{"name": "egg", "quantity": 2}, {"name": "rice", "quantity": 1.5}, {"name": "carrot", "quantity": 1}, {"name": "peas", "quantity": 0.5}],
    instructions: 'Scramble eggs. Fry rice with vegetables and eggs.',
    prepTime: 10,
    nutritionInfo: {"calories": 420, "protein": 18, "carbs": 58, "fat": 12},
    imageUrl: 'https://images.unsplash.com/photo-1512058564366-18510be2db19?w=400&h=300&fit=crop'
  },
  {
    id: 'recipe-016',
    title: 'Tuna Pasta Salad',
    ingredients: [{"name": "fish", "quantity": 1}, {"name": "pasta", "quantity": 1}, {"name": "tomato", "quantity": 2}, {"name": "olive oil", "quantity": 0.1}],
    instructions: 'Cook pasta. Mix with tuna, tomatoes, and dressing.',
    prepTime: 15,
    nutritionInfo: {"calories": 440, "protein": 28, "carbs": 48, "fat": 16},
    imageUrl: 'https://images.unsplash.com/photo-1551782450-17144efb9c50?w=400&h=300&fit=crop'
  },
  {
    id: 'recipe-017',
    title: 'Chicken Quesadillas',
    ingredients: [{"name": "chicken", "quantity": 1}, {"name": "cheese", "quantity": 1}, {"name": "tomato", "quantity": 1}, {"name": "onion", "quantity": 0.5}],
    instructions: 'Cook chicken with onions. Assemble quesadillas with cheese and tomatoes.',
    prepTime: 18,
    nutritionInfo: {"calories": 510, "protein": 35, "carbs": 32, "fat": 26},
    imageUrl: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ca4b?w=400&h=300&fit=crop'
  },

  // MEDIUM-LOW SUSTAINABILITY RECIPES (Some meat, moderate impact)
  {
    id: 'recipe-018',
    title: 'Pork Chops with Sweet Potato',
    ingredients: [{"name": "pork", "quantity": 1}, {"name": "sweet potato", "quantity": 2}, {"name": "broccoli", "quantity": 1}, {"name": "olive oil", "quantity": 0.1}],
    instructions: 'Pan-fry pork chops. Roast sweet potatoes. Steam broccoli.',
    prepTime: 28,
    nutritionInfo: {"calories": 580, "protein": 38, "carbs": 42, "fat": 24},
    imageUrl: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=400&h=300&fit=crop'
  },
  {
    id: 'recipe-019',
    title: 'Ham and Cheese Omelet',
    ingredients: [{"name": "pork", "quantity": 0.5}, {"name": "egg", "quantity": 3}, {"name": "cheese", "quantity": 0.5}, {"name": "milk", "quantity": 0.2}],
    instructions: 'Whisk eggs with milk. Cook omelet with ham and cheese filling.',
    prepTime: 8,
    nutritionInfo: {"calories": 480, "protein": 32, "carbs": 4, "fat": 36},
    imageUrl: 'https://images.unsplash.com/photo-1565299507177-b0ac66763828?w=400&h=300&fit=crop'
  },
  {
    id: 'recipe-020',
    title: 'Bacon Pasta Carbonara',
    ingredients: [{"name": "pork", "quantity": 0.8}, {"name": "pasta", "quantity": 1}, {"name": "egg", "quantity": 2}, {"name": "cheese", "quantity": 0.5}],
    instructions: 'Cook bacon until crispy. Toss hot pasta with eggs, cheese, and bacon.',
    prepTime: 15,
    nutritionInfo: {"calories": 620, "protein": 28, "carbs": 48, "fat": 34},
    imageUrl: 'https://images.unsplash.com/photo-1551782450-17144efb9c50?w=400&h=300&fit=crop'
  },
  {
    id: 'recipe-021',
    title: 'Pork Stir Fry',
    ingredients: [{"name": "pork", "quantity": 1}, {"name": "rice", "quantity": 1}, {"name": "broccoli", "quantity": 1}, {"name": "carrot", "quantity": 1}],
    instructions: 'Stir fry pork until cooked through. Add vegetables. Serve over rice.',
    prepTime: 16,
    nutritionInfo: {"calories": 540, "protein": 34, "carbs": 52, "fat": 18},
    imageUrl: 'https://images.unsplash.com/photo-1512058564366-18510be2db19?w=400&h=300&fit=crop'
  },
  {
    id: 'recipe-022',
    title: 'Sausage and Peppers',
    ingredients: [{"name": "pork", "quantity": 1.2}, {"name": "bell peppers", "quantity": 2}, {"name": "onion", "quantity": 1}, {"name": "rice", "quantity": 1}],
    instructions: 'Cook sausages. Sauté peppers and onions. Combine and serve over rice.',
    prepTime: 22,
    nutritionInfo: {"calories": 590, "protein": 28, "carbs": 48, "fat": 28},
    imageUrl: 'https://images.unsplash.com/photo-1586190848861-99aa4a171e90?w=400&h=300&fit=crop'
  },
  {
    id: 'recipe-023',
    title: 'Pork Tenderloin with Apples',
    ingredients: [{"name": "pork", "quantity": 1.5}, {"name": "apple", "quantity": 2}, {"name": "potato", "quantity": 2}, {"name": "onion", "quantity": 0.5}],
    instructions: 'Roast pork tenderloin with apples and onions. Serve with roasted potatoes.',
    prepTime: 45,
    nutritionInfo: {"calories": 520, "protein": 36, "carbs": 38, "fat": 20},
    imageUrl: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=400&h=300&fit=crop'
  },
  {
    id: 'recipe-024',
    title: 'Ham and Bean Soup',
    ingredients: [{"name": "pork", "quantity": 0.8}, {"name": "beans", "quantity": 2}, {"name": "carrot", "quantity": 2}, {"name": "onion", "quantity": 1}],
    instructions: 'Simmer ham bone with beans and vegetables for hearty soup.',
    prepTime: 90,
    nutritionInfo: {"calories": 380, "protein": 24, "carbs": 42, "fat": 10},
    imageUrl: 'https://images.unsplash.com/photo-1547592180-85f173990554?w=400&h=300&fit=crop'
  },

  // LOW SUSTAINABILITY RECIPES (High meat content, higher carbon footprint)
  {
    id: 'recipe-025',
    title: 'Classic Beef Burger',
    ingredients: [{"name": "beef", "quantity": 1}, {"name": "cheese", "quantity": 0.3}, {"name": "lettuce", "quantity": 0.5}, {"name": "tomato", "quantity": 0.5}],
    instructions: 'Grill beef patty. Assemble burger with cheese and vegetables.',
    prepTime: 12,
    nutritionInfo: {"calories": 680, "protein": 42, "carbs": 24, "fat": 45},
    imageUrl: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=400&h=300&fit=crop'
  },
  {
    id: 'recipe-026',
    title: 'Beef Stir Fry',
    ingredients: [{"name": "beef", "quantity": 1}, {"name": "rice", "quantity": 1}, {"name": "broccoli", "quantity": 1}, {"name": "soy sauce", "quantity": 0.1}],
    instructions: 'Stir fry beef strips with vegetables. Serve over rice.',
    prepTime: 14,
    nutritionInfo: {"calories": 620, "protein": 45, "carbs": 52, "fat": 22},
    imageUrl: 'https://images.unsplash.com/photo-1512058564366-18510be2db19?w=400&h=300&fit=crop'
  },
  {
    id: 'recipe-027',
    title: 'Beef Tacos',
    ingredients: [{"name": "beef", "quantity": 1}, {"name": "cheese", "quantity": 0.5}, {"name": "lettuce", "quantity": 1}, {"name": "tomato", "quantity": 1}],
    instructions: 'Season and cook ground beef. Assemble tacos with toppings.',
    prepTime: 18,
    nutritionInfo: {"calories": 560, "protein": 38, "carbs": 28, "fat": 32},
    imageUrl: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ca4b?w=400&h=300&fit=crop'
  },
  {
    id: 'recipe-028',
    title: 'Lamb Curry',
    ingredients: [{"name": "lamb", "quantity": 1}, {"name": "rice", "quantity": 1}, {"name": "tomato", "quantity": 2}, {"name": "onion", "quantity": 1}],
    instructions: 'Slow cook lamb with spices and tomatoes. Serve over rice.',
    prepTime: 120,
    nutritionInfo: {"calories": 720, "protein": 48, "carbs": 52, "fat": 32},
    imageUrl: 'https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=400&h=300&fit=crop'
  },
  {
    id: 'recipe-029',
    title: 'Beef Stroganoff',
    ingredients: [{"name": "beef", "quantity": 1}, {"name": "pasta", "quantity": 1}, {"name": "mushrooms", "quantity": 1}, {"name": "milk", "quantity": 0.5}],
    instructions: 'Cook beef with mushrooms in cream sauce. Serve over pasta.',
    prepTime: 25,
    nutritionInfo: {"calories": 650, "protein": 42, "carbs": 48, "fat": 28},
    imageUrl: 'https://images.unsplash.com/photo-1551782450-17144efb9c50?w=400&h=300&fit=crop'
  },
  {
    id: 'recipe-030',
    title: 'BBQ Ribs',
    ingredients: [{"name": "pork", "quantity": 2}, {"name": "potato", "quantity": 2}, {"name": "coleslaw", "quantity": 1}, {"name": "bbq sauce", "quantity": 0.2}],
    instructions: 'Slow cook ribs with BBQ sauce. Serve with sides.',
    prepTime: 180,
    nutritionInfo: {"calories": 780, "protein": 45, "carbs": 38, "fat": 48},
    imageUrl: 'https://images.unsplash.com/photo-1544025162-d76694265947?w=400&h=300&fit=crop'
  },
  {
    id: 'recipe-031',
    title: 'Steak Dinner',
    ingredients: [{"name": "beef", "quantity": 1.5}, {"name": "potato", "quantity": 2}, {"name": "broccoli", "quantity": 1}, {"name": "butter", "quantity": 0.1}],
    instructions: 'Grill steak to desired doneness. Serve with baked potato and steamed broccoli.',
    prepTime: 20,
    nutritionInfo: {"calories": 720, "protein": 52, "carbs": 35, "fat": 38},
    imageUrl: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=400&h=300&fit=crop'
  },
  {
    id: 'recipe-032',
    title: 'Lamb Chops with Mint',
    ingredients: [{"name": "lamb", "quantity": 1.2}, {"name": "potato", "quantity": 2}, {"name": "peas", "quantity": 1}, {"name": "mint", "quantity": 0.1}],
    instructions: 'Pan-sear lamb chops with mint sauce. Serve with roasted potatoes and peas.',
    prepTime: 22,
    nutritionInfo: {"calories": 680, "protein": 46, "carbs": 32, "fat": 36},
    imageUrl: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=400&h=300&fit=crop'
  },

  // ADDITIONAL VARIED RECIPES FOR TESTING (33-50)
  {
    id: 'recipe-033',
    title: 'Veggie Buddha Bowl',
    ingredients: [{"name": "quinoa", "quantity": 0.8}, {"name": "sweet potato", "quantity": 1}, {"name": "chickpeas", "quantity": 1}, {"name": "avocado", "quantity": 0.5}],
    instructions: 'Roast vegetables. Cook quinoa. Assemble bowl with all ingredients.',
    prepTime: 30,
    nutritionInfo: {"calories": 420, "protein": 16, "carbs": 58, "fat": 14},
    imageUrl: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=400&h=300&fit=crop'
  },
  {
    id: 'recipe-034',
    title: 'Chicken Teriyaki',
    ingredients: [{"name": "chicken", "quantity": 1}, {"name": "rice", "quantity": 1}, {"name": "broccoli", "quantity": 1}, {"name": "teriyaki sauce", "quantity": 0.1}],
    instructions: 'Marinate chicken in teriyaki sauce. Grill and serve with rice and vegetables.',
    prepTime: 25,
    nutritionInfo: {"calories": 480, "protein": 36, "carbs": 54, "fat": 10},
    imageUrl: 'https://images.unsplash.com/photo-1586190848861-99aa4a171e90?w=400&h=300&fit=crop'
  },
  {
    id: 'recipe-035',
    title: 'Mushroom Risotto',
    ingredients: [{"name": "mushrooms", "quantity": 2}, {"name": "rice", "quantity": 1}, {"name": "cheese", "quantity": 0.3}, {"name": "onion", "quantity": 0.5}],
    instructions: 'Sauté mushrooms and onions. Add rice and broth gradually until creamy.',
    prepTime: 40,
    nutritionInfo: {"calories": 420, "protein": 12, "carbs": 68, "fat": 12},
    imageUrl: 'https://images.unsplash.com/photo-1565299507177-b0ac66763828?w=400&h=300&fit=crop'
  },
  {
    id: 'recipe-036',
    title: 'Fish and Chips',
    ingredients: [{"name": "fish", "quantity": 1.5}, {"name": "potato", "quantity": 3}, {"name": "peas", "quantity": 0.5}, {"name": "oil", "quantity": 0.3}],
    instructions: 'Beer batter and fry fish. Make chips from potatoes. Serve with mushy peas.',
    prepTime: 35,
    nutritionInfo: {"calories": 720, "protein": 32, "carbs": 68, "fat": 32},
    imageUrl: 'https://images.unsplash.com/photo-1467003909585-2f8a72700288?w=400&h=300&fit=crop'
  },
  {
    id: 'recipe-037',
    title: 'Breakfast Burrito',
    ingredients: [{"name": "egg", "quantity": 2}, {"name": "cheese", "quantity": 0.5}, {"name": "potato", "quantity": 1}, {"name": "sausage", "quantity": 0.5}],
    instructions: 'Scramble eggs. Cook sausage and potatoes. Wrap in tortilla with cheese.',
    prepTime: 15,
    nutritionInfo: {"calories": 520, "protein": 28, "carbs": 38, "fat": 28},
    imageUrl: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ca4b?w=400&h=300&fit=crop'
  },
  {
    id: 'recipe-038',
    title: 'Caprese Salad',
    ingredients: [{"name": "tomato", "quantity": 3}, {"name": "mozzarella", "quantity": 0.8}, {"name": "basil", "quantity": 0.1}, {"name": "olive oil", "quantity": 0.1}],
    instructions: 'Slice tomatoes and mozzarella. Arrange with basil leaves and drizzle with oil.',
    prepTime: 5,
    nutritionInfo: {"calories": 320, "protein": 18, "carbs": 12, "fat": 24},
    imageUrl: 'https://images.unsplash.com/photo-1540189549336-e6e99c3679fe?w=400&h=300&fit=crop'
  },
  {
    id: 'recipe-039',
    title: 'Turkey Club Sandwich',
    ingredients: [{"name": "turkey", "quantity": 0.8}, {"name": "bacon", "quantity": 0.3}, {"name": "lettuce", "quantity": 0.5}, {"name": "tomato", "quantity": 1}],
    instructions: 'Layer turkey, bacon, lettuce, and tomato between toasted bread.',
    prepTime: 8,
    nutritionInfo: {"calories": 450, "protein": 32, "carbs": 28, "fat": 22},
    imageUrl: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ca4b?w=400&h=300&fit=crop'
  },
  {
    id: 'recipe-040',
    title: 'Shrimp Scampi',
    ingredients: [{"name": "shrimp", "quantity": 1}, {"name": "pasta", "quantity": 1}, {"name": "garlic", "quantity": 0.1}, {"name": "butter", "quantity": 0.1}],
    instructions: 'Sauté shrimp with garlic and butter. Toss with pasta and herbs.',
    prepTime: 12,
    nutritionInfo: {"calories": 480, "protein": 28, "carbs": 48, "fat": 18},
    imageUrl: 'https://images.unsplash.com/photo-1551782450-17144efb9c50?w=400&h=300&fit=crop'
  },
  {
    id: 'recipe-041',
    title: 'Beef and Broccoli',
    ingredients: [{"name": "beef", "quantity": 1}, {"name": "broccoli", "quantity": 2}, {"name": "rice", "quantity": 1}, {"name": "soy sauce", "quantity": 0.1}],
    instructions: 'Stir fry beef with broccoli in savory sauce. Serve over steamed rice.',
    prepTime: 16,
    nutritionInfo: {"calories": 520, "protein": 38, "carbs": 48, "fat": 16},
    imageUrl: 'https://images.unsplash.com/photo-1512058564366-18510be2db19?w=400&h=300&fit=crop'
  },
  {
    id: 'recipe-042',
    title: 'Chicken Parmesan',
    ingredients: [{"name": "chicken", "quantity": 1}, {"name": "cheese", "quantity": 0.8}, {"name": "pasta", "quantity": 1}, {"name": "tomato sauce", "quantity": 0.5}],
    instructions: 'Bread and fry chicken. Top with sauce and cheese. Serve over pasta.',
    prepTime: 30,
    nutritionInfo: {"calories": 640, "protein": 45, "carbs": 48, "fat": 26},
    imageUrl: 'https://images.unsplash.com/photo-1551782450-17144efb9c50?w=400&h=300&fit=crop'
  },
  {
    id: 'recipe-043',
    title: 'Vegetable Curry',
    ingredients: [{"name": "potato", "quantity": 2}, {"name": "carrot", "quantity": 2}, {"name": "peas", "quantity": 1}, {"name": "coconut milk", "quantity": 0.3}],
    instructions: 'Simmer vegetables in spiced coconut milk curry. Serve with rice.',
    prepTime: 28,
    nutritionInfo: {"calories": 350, "protein": 8, "carbs": 52, "fat": 12},
    imageUrl: 'https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=400&h=300&fit=crop'
  },
  {
    id: 'recipe-044',
    title: 'Taco Salad',
    ingredients: [{"name": "beef", "quantity": 0.8}, {"name": "lettuce", "quantity": 2}, {"name": "cheese", "quantity": 0.5}, {"name": "tomato", "quantity": 2}],
    instructions: 'Cook seasoned ground beef. Serve over lettuce with cheese and tomatoes.',
    prepTime: 15,
    nutritionInfo: {"calories": 480, "protein": 32, "carbs": 18, "fat": 28},
    imageUrl: 'https://images.unsplash.com/photo-1540189549336-e6e99c3679fe?w=400&h=300&fit=crop'
  },
  {
    id: 'recipe-045',
    title: 'Pancakes with Bacon',
    ingredients: [{"name": "flour", "quantity": 1}, {"name": "egg", "quantity": 2}, {"name": "milk", "quantity": 0.5}, {"name": "bacon", "quantity": 0.5}],
    instructions: 'Make pancake batter. Cook pancakes and bacon. Serve with syrup.',
    prepTime: 20,
    nutritionInfo: {"calories": 580, "protein": 22, "carbs": 68, "fat": 22},
    imageUrl: 'https://images.unsplash.com/photo-1565299507177-b0ac66763828?w=400&h=300&fit=crop'
  },
  {
    id: 'recipe-046',
    title: 'Greek Salad',
    ingredients: [{"name": "tomato", "quantity": 3}, {"name": "cucumber", "quantity": 2}, {"name": "feta cheese", "quantity": 0.5}, {"name": "olives", "quantity": 0.3}],
    instructions: 'Chop vegetables. Crumble feta cheese. Toss with olive oil and herbs.',
    prepTime: 10,
    nutritionInfo: {"calories": 280, "protein": 12, "carbs": 16, "fat": 20},
    imageUrl: 'https://images.unsplash.com/photo-1540189549336-e6e99c3679fe?w=400&h=300&fit=crop'
  },
  {
    id: 'recipe-047',
    title: 'Meatball Subs',
    ingredients: [{"name": "beef", "quantity": 0.8}, {"name": "cheese", "quantity": 0.5}, {"name": "tomato sauce", "quantity": 0.5}, {"name": "bread", "quantity": 1}],
    instructions: 'Form meatballs and cook in sauce. Serve in sub rolls with melted cheese.',
    prepTime: 25,
    nutritionInfo: {"calories": 620, "protein": 35, "carbs": 48, "fat": 28},
    imageUrl: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ca4b?w=400&h=300&fit=crop'
  },
  {
    id: 'recipe-048',
    title: 'Chicken Noodle Soup',
    ingredients: [{"name": "chicken", "quantity": 0.8}, {"name": "noodles", "quantity": 1}, {"name": "carrot", "quantity": 2}, {"name": "celery", "quantity": 1}],
    instructions: 'Simmer chicken with vegetables. Add noodles and cook until tender.',
    prepTime: 45,
    nutritionInfo: {"calories": 320, "protein": 24, "carbs": 35, "fat": 8},
    imageUrl: 'https://images.unsplash.com/photo-1547592180-85f173990554?w=400&h=300&fit=crop'
  },
  {
    id: 'recipe-049',
    title: 'Stuffed Bell Peppers',
    ingredients: [{"name": "bell peppers", "quantity": 4}, {"name": "beef", "quantity": 0.8}, {"name": "rice", "quantity": 1}, {"name": "cheese", "quantity": 0.5}],
    instructions: 'Hollow peppers. Mix beef with rice and cheese. Stuff peppers and bake.',
    prepTime: 50,
    nutritionInfo: {"calories": 480, "protein": 28, "carbs": 42, "fat": 20},
    imageUrl: 'https://images.unsplash.com/photo-1586190848861-99aa4a171e90?w=400&h=300&fit=crop'
  },
  {
    id: 'recipe-050',
    title: 'Salmon Sushi Bowl',
    ingredients: [{"name": "fish", "quantity": 1}, {"name": "rice", "quantity": 1}, {"name": "cucumber", "quantity": 1}, {"name": "avocado", "quantity": 0.5}],
    instructions: 'Slice fresh salmon. Serve over sushi rice with cucumber and avocado.',
    prepTime: 15,
    nutritionInfo: {"calories": 520, "protein": 32, "carbs": 58, "fat": 18},
    imageUrl: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=400&h=300&fit=crop'
  }
];

async function populateRecipes() {
  try {
    console.log(`📊 Preparing to insert ${recipeData.length} recipes...`);
    
    let successCount = 0;
    let errorCount = 0;
    
    for (const recipe of recipeData) {
      try {
        // Calculate sustainability score using the backend service
        const { sustainabilityScore, carbonFootprint } = scoreRecipe(recipe.ingredients);
        
        const recipeToInsert = {
          id: uuidv4(),
          userId: null,
          title: recipe.title,
          ingredients: recipe.ingredients,
          instructions: recipe.instructions,
          prepTime: recipe.prepTime,
          nutritionInfo: recipe.nutritionInfo,
          sustainabilityScore: sustainabilityScore,
          carbonFootprint: carbonFootprint,
          imageUrl: recipe.imageUrl,
          createdAt: new Date()
        };
        
        await db.insert(recipes).values(recipeToInsert);
        
        console.log(`✅ ${recipe.title} (Score: ${sustainabilityScore})`);
        successCount++;
        
      } catch (error) {
        console.error(`❌ Failed to insert ${recipe.title}:`, error.message);
        errorCount++;
      }
    }
    
    console.log('\n🎉 Recipe population completed!');
    console.log(`✅ Successfully inserted: ${successCount} recipes`);
    console.log(`❌ Failed insertions: ${errorCount} recipes`);
    
    if (successCount > 0) {
      console.log('\n📈 Recipe Distribution:');
      console.log('🌱 High Sustainability (1-8): Plant-based recipes (scores 80-95)');
      console.log('🐟 Medium Sustainability (9-17): Chicken/fish recipes (scores 50-75)');
      console.log('🐷 Medium-Low Sustainability (18-24): Pork recipes (scores 30-55)');
      console.log('🥩 Low Sustainability (25-32): Beef/lamb recipes (scores 15-35)');
      console.log('🎲 Additional Varied (33-50): Mixed sustainability levels');
      console.log('\n🚀 Ready to test your SustainabilityTrend chart!');
      console.log('💡 Create meal plans using these recipe IDs to see different sustainability trends.');
    }
    
    process.exit(0);
    
  } catch (error) {
    console.error('💥 Fatal error during recipe population:', error);
    process.exit(1);
  }
}

// Run the script
populateRecipes();
