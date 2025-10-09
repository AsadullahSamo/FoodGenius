import React, { useState, useCallback } from 'react';
import { Globe2, Wallet, DollarSign, Share2 } from 'lucide-react';
import CalorieImpactIndicator from './CalorieImpactIndicator';
import useAuthStore from '../../stores/authStore';
import useDashboardStore from '../../stores/dashboardStore';
import type { Recipe } from '../../types/dashboard';
import ShareRecipeModal from '../Community/ShareRecipeModal';

interface RecipeCardProps {
  recipe: Recipe;
  onClick?: () => void;
  showCulturalRelevance?: boolean;
  isSelected?: boolean;
  className?: string;
}

const RecipeCard: React.FC<RecipeCardProps> = ({ 
  recipe, 
  onClick, 
  showCulturalRelevance = false,
  isSelected = false,
  className = ''
}) => {
  const { user } = useAuthStore();
  const predictCalorieImpact = useDashboardStore(state => state.predictCalorieImpact);
  const todaysMealPlan = useDashboardStore(state => state.todaysMealPlan);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [isShareOpen, setIsShareOpen] = useState(false);

  const toggleExpansion = useCallback((itemId: string) => {
    setExpanded(prev => {
      const newSet = new Set(prev);
      if (newSet.has(itemId)) {
        newSet.delete(itemId);
      } else {
        newSet.add(itemId);
      }
      return newSet;
    });
  }, []);

  const handleClick = (e: React.MouseEvent) => {
    if (onClick && !(e.target as HTMLElement).closest('button')) {
      onClick();
    }
  };

  const instructions = (recipe.instructions || '').split('\n').filter(Boolean);

  return (
    <div
      onClick={handleClick}
      className={`relative p-6 border-2 rounded-xl cursor-pointer transition-all hover:shadow-lg ${
        isSelected 
          ? 'border-green-500 bg-gradient-to-br from-green-50 to-emerald-50 shadow-md' 
          : 'border-gray-200 hover:border-green-300 bg-white'
      } ${className}`}
    >
      <div className="flex items-start space-x-4 mb-4">
        <div className="w-20 h-20 bg-gray-100 rounded-xl flex-shrink-0 overflow-hidden">
          {recipe.imageUrl && !recipe.imageUrl.includes('placeholder') ? (
            <img
              src={recipe.imageUrl}
              alt={recipe.title}
              className="w-full h-full object-cover"
              onError={(e) => {
                const target = e.target as HTMLImageElement;
                target.src = 'https://placehold.co/80x80/f3f4f6/9ca3af/png?text=Food';
                target.onerror = null;
              }}
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gray-200 text-gray-500 text-xs">
              🍽️
            </div>
          )}
        </div>
        
        <div className="flex-1 min-w-0">
          <h4 className="font-semibold text-gray-900 text-lg mb-1">
            {recipe.title}
          </h4>
        </div>
        
        {isSelected && (
          <div className="absolute top-4 right-4">
            <div className="w-6 h-6 bg-green-500 rounded-full flex items-center justify-center">
              <span className="text-white text-xs">✓</span>
            </div>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between mb-4 text-sm">
        <div className="flex items-center space-x-4">
          {(() => {
            const cost = Number(recipe.estimatedCost);
            const budget = todaysMealPlan?.budgetAllocated;
            
            return (
              <div className="flex items-center space-x-2">
                {Number.isFinite(cost) && (
                  <div className="flex items-center space-x-1 py-1">
                    <Wallet className="h-4 w-4 text-green-600" />
                    <span className="font-medium text-green-700">{new Intl.NumberFormat('en-US', { style: 'currency', currency: (user?.currency || 'USD') }).format(cost)}</span>
                  </div>
                )}
                
                {budget !== null && budget !== undefined && (
                  <div className="flex items-center space-x-1 bg-blue-50 px-2 py-1 rounded-md border border-blue-200">
                    <DollarSign className="h-4 w-4 text-blue-600" />
                    <span className="font-medium text-blue-700">Daily Budget: {new Intl.NumberFormat('en-US', { style: 'currency', currency: (user?.currency || 'USD') }).format(Number(budget))}</span>
                  </div>
                )}
              </div>
            );
          })()}

          {user && (
            <CalorieImpactIndicator
              recipe={recipe}
              user={user}
              predictCalorieImpact={predictCalorieImpact}
            />
          )}

          {showCulturalRelevance && (
            <div className="flex items-center space-x-1 text-orange-600" title="Cultural Authenticity">
              <Globe2 className="h-4 w-4" />
              <span className="font-medium text-xs">Authentic</span>
              <span className="font-medium">85%</span>
            </div>
          )}
        </div>
      </div>

      <div className="mb-4">
        <div className="grid grid-cols-4 gap-2 text-xs">
          <div className="text-center p-2 bg-blue-50 rounded-lg">
            <div className="font-semibold text-blue-700">{recipe.nutritionInfo?.protein ?? 0}g</div>
            <div className="text-blue-600">Protein</div>
          </div>
          <div className="text-center p-2 bg-yellow-50 rounded-lg">
            <div className="font-semibold text-yellow-700">{recipe.nutritionInfo?.carbohydrates ?? 0}g</div>
            <div className="text-yellow-600">Carbs</div>
          </div>
          <div className="text-center p-2 bg-red-50 rounded-lg">
            <div className="font-semibold text-red-700">{recipe.nutritionInfo?.fat ?? 0}g</div>
            <div className="text-red-600">Fat</div>
          </div>
          <div className="text-center p-2 bg-green-50 rounded-lg">
            <div className="font-semibold text-green-700">{recipe.nutritionInfo?.fiber ?? 0}g</div>
            <div className="text-green-600">Fiber</div>
          </div>
        </div>
      </div>

      <div className="mb-3">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-medium text-gray-700">Ingredients:</span>
          {recipe.ingredients && recipe.ingredients.length > 4 && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                toggleExpansion(`ingredients-${recipe.id}`);
              }}
              className="text-green-600 hover:text-green-700 font-medium transition-colors text-xs"
            >
              {expanded.has(`ingredients-${recipe.id}`) 
                ? 'Show less' 
                : `Show all ${recipe.ingredients.length} ingredients`
              }
            </button>
          )}
        </div>
        
        <div className="flex flex-wrap gap-1">
          {(expanded.has(`ingredients-${recipe.id}`) 
            ? recipe.ingredients 
            : recipe.ingredients?.slice(0, 4) || []
          ).map((ingredient, idx) => (
            <span
              key={idx}
              className="px-2 py-1 bg-gray-100 text-gray-700 rounded-full text-xs"
            >
              {ingredient.name}
            </span>
          ))}
          {!expanded.has(`ingredients-${recipe.id}`) && recipe.ingredients && recipe.ingredients.length > 4 && (
            <span className="px-2 py-1 bg-gray-100 text-gray-500 rounded-full text-xs">
              +{recipe.ingredients.length - 4} more
            </span>
          )}
        </div>
      </div>

      <div className="text-xs text-gray-600">
        <div className="flex items-center justify-between mb-2">
          <span className="font-medium">Instructions:</span>
          {instructions.length > 1 && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                toggleExpansion(recipe.id);
              }}
              className="text-green-600 hover:text-green-700 font-medium transition-colors"
            >
              {expanded.has(recipe.id) 
                ? 'Show less' 
                : `Show all ${instructions.length} steps`
              }
            </button>
          )}
        </div>
        
        <div className="space-y-1">
          {expanded.has(recipe.id) ? (
            // Show all instructions when expanded
            instructions.map((instruction, idx) => (
              <div key={idx} className="flex items-start space-x-2">
                <span className="font-medium text-green-600 flex-shrink-0">
                  {idx + 1}.
                </span>
                <span className="text-gray-700">{instruction}</span>
              </div>
            ))
          ) : (
            // Show preview when collapsed
            <div className="flex items-start space-x-2">
              <span className="font-medium text-green-600 flex-shrink-0">1.</span>
              <span className="text-gray-700">
                {instructions[0]?.substring(0, 80) || 'No instructions available'}
                {instructions[0] && instructions[0].length > 80 && '...'}
                {instructions.length > 1 && (
                  <span className="text-green-600 ml-1">
                    (+{instructions.length - 1} more)
                  </span>
                )}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Share to Community button - available even when selected */}
      <div className="mt-4 pt-4 border-t border-gray-200 flex justify-end">
        <button
          onClick={(e) => {
            e.stopPropagation();
            setIsShareOpen(true);
          }}
          className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium"
          aria-label="Share this recipe to community"
        >
          <Share2 className="h-4 w-4" />
          <span>Share to Community</span>
        </button>
      </div>

      {isShareOpen && (
        <ShareRecipeModal
          open={isShareOpen}
          onClose={() => setIsShareOpen(false)}
          recipeTitle={recipe.title}
          recipeUrl={`${typeof window !== 'undefined' ? window.location.origin : ''}/recipes/${recipe.id}`}
          recipeId={recipe.id}
          defaultMessage={
            recipe.description || `Loved this ${recipe.title}! Sustainability score: ${recipe.sustainabilityScore}/100.`
          }
        />
      )}
    </div>
  );
};

export default RecipeCard;
