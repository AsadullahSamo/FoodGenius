import React from 'react';
import { Flame, AlertTriangle, CheckCircle, Info } from 'lucide-react';
import type { Recipe } from '../../types/dashboard';
import type { User } from '../../types/auth';

interface CalorieImpactIndicatorProps {
  recipe: Recipe;
  user: User | null;
  predictCalorieImpact: (recipe: Recipe, user: User) => { predicted_calories: number; impact_on_daily_goal: number; recommendation: string };
  className?: string;
}

const CalorieImpactIndicator: React.FC<CalorieImpactIndicatorProps> = ({
  recipe,
  user,
  predictCalorieImpact,
  className = ''
}) => {
  if (!user) {
    return (
      <div className={`flex items-center space-x-1 text-gray-500 ${className}`}>
        <Flame className="h-4 w-4" />
        <span className="text-sm">{recipe.nutritionInfo.calories || 0} cal</span>
      </div>
    );
  }

  const impact = predictCalorieImpact(recipe, user);
  
  const getImpactColor = (impactPercentage: number) => {
    if (impactPercentage > 40) return 'text-red-600';
    if (impactPercentage > 25) return 'text-yellow-600';
    return 'text-green-600';
  };

  const getImpactIcon = (impactPercentage: number) => {
    if (impactPercentage > 40) return <AlertTriangle className="h-4 w-4" />;
    if (impactPercentage > 25) return <Info className="h-4 w-4" />;
    return <CheckCircle className="h-4 w-4" />;
  };

  const getImpactBadge = (impactPercentage: number) => {
    if (impactPercentage > 40) return 'High';
    if (impactPercentage > 25) return 'Medium';
    return 'Low';
  };

  return (
    <div className={`flex items-center space-x-2 ${className}`}>
      <div className="flex items-center space-x-1">
        <Flame className="h-4 w-4 text-orange-500" />
        <span className="text-sm font-medium">{impact.predicted_calories} cal</span>
      </div>
      
      <div className={`flex items-center space-x-1 ${getImpactColor(impact.impact_on_daily_goal)}`}>
        {getImpactIcon(impact.impact_on_daily_goal)}
        <span className="text-xs font-medium">
          {impact.impact_on_daily_goal.toFixed(1)}% ({getImpactBadge(impact.impact_on_daily_goal)})
        </span>
      </div>
    </div>
  );
};

export default CalorieImpactIndicator;