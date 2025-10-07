import React, { useState, useCallback } from 'react';
import { Activity, Target, TrendingUp, AlertCircle, CheckCircle, ChevronDown, ChevronUp } from 'lucide-react';
import type { NutritionAnalysis, Recipe } from '../../types/dashboard';
import type { User } from '../../types/auth';

interface NutritionAnalysisCardProps {
  analysis: NutritionAnalysis | null;
  recipes: Recipe[];
  user: User | null;
  loading?: boolean;
  className?: string;
}

const NutritionAnalysisCard: React.FC<NutritionAnalysisCardProps> = ({
  analysis,
  recipes,
  user,
  loading = false,
  className = ''
}) => {
  const [showAllRecommendations, setShowAllRecommendations] = useState(false);

  const toggleRecommendations = useCallback(() => {
    setShowAllRecommendations(prev => !prev);
  }, []);
  if (loading) {
    return (
      <div className={`p-6 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl border border-blue-200 ${className}`}>
        <div className="flex items-center space-x-3 mb-4">
          <div className="p-2 bg-blue-100 rounded-lg">
            <Activity className="h-5 w-5 text-blue-600 animate-pulse" />
          </div>
          <div>
            <h3 className="font-semibold text-gray-900">Analyzing Nutrition...</h3>
            <p className="text-sm text-gray-600">Calculating personalized recommendations</p>
          </div>
        </div>
        <div className="animate-pulse">
          <div className="h-4 bg-blue-200 rounded w-3/4 mb-2"></div>
          <div className="h-4 bg-blue-200 rounded w-1/2"></div>
        </div>
      </div>
    );
  }

  if (!analysis || !user || recipes.length === 0) {
    return (
      <div className={`p-6 bg-gray-50 rounded-xl border border-gray-200 ${className}`}>
        <div className="flex items-center space-x-3 mb-4">
          <div className="p-2 bg-gray-100 rounded-lg">
            <Activity className="h-5 w-5 text-gray-400" />
          </div>
          <div>
            <h3 className="font-semibold text-gray-900">Nutrition Analysis</h3>
            <p className="text-sm text-gray-600">Select meals to see nutrition insights</p>
          </div>
        </div>
      </div>
    );
  }

  const getScoreColor = (score: number) => {
    if (score >= 0.8) return 'text-green-700 bg-green-100 border-green-300';
    if (score >= 0.6) return 'text-yellow-700 bg-yellow-100 border-yellow-300';
    return 'text-red-700 bg-red-100 border-red-300';
  };

  const getScoreIcon = (score: number) => {
    if (score >= 0.8) return <CheckCircle className="h-4 w-4" />;
    if (score >= 0.6) return <TrendingUp className="h-4 w-4" />;
    return <AlertCircle className="h-4 w-4" />;
  };

  const formatNutrient = (value: number | undefined, unit: string = 'g') => {
    return value ? `${Math.round(value)}${unit}` : '0g';
  };

  const calculateProgress = (current: number, target: number) => {
    if (!target) return 0;
    return Math.min((current / target) * 100, 100);
  };

  return (
    <div className={`p-6 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl border border-blue-200 ${className}`}>
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-3">
          <div className="p-2 bg-blue-100 rounded-lg">
            <Activity className="h-5 w-5 text-blue-600" />
          </div>
          <div>
            <h3 className="font-semibold text-gray-900">Nutrition Analysis</h3>
            <p className="text-sm text-gray-600">Based on your personal profile</p>
          </div>
        </div>
        
        <div className={`px-4 py-2 rounded-full text-sm font-bold border-2 shadow-sm flex items-center space-x-2 ${getScoreColor(analysis.overall_score)}`} title="Overall nutrition balance score based on your personal profile">
          {getScoreIcon(analysis.overall_score)}
          <span className="flex items-center space-x-1">
            <span>Nutrition Score:</span>
            <span>{Math.round(analysis.overall_score * 100)}/100</span>
          </span>
        </div>
      </div>

      <div className="mb-6">
        <h4 className="text-sm font-medium text-gray-700 mb-3">Daily Progress</h4>
        <div className="space-y-3">
          <div>
            <div className="flex justify-between items-center mb-1">
              <span className="text-sm font-medium text-gray-700">Calories</span>
              <span className="text-sm text-gray-600">
                {formatNutrient(analysis.current.calories, ' cal')} / {formatNutrient(analysis.targets.calories, ' cal')}
              </span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div 
                className="bg-orange-500 h-2 rounded-full transition-all duration-300"
                style={{ width: `${calculateProgress(analysis.current.calories || 0, analysis.targets.calories)}%` }}
              />
            </div>
          </div>

          <div>
            <div className="flex justify-between items-center mb-1">
              <span className="text-sm font-medium text-gray-700">Protein</span>
              <span className="text-sm text-gray-600">
                {formatNutrient(analysis.current.protein)} / {formatNutrient(analysis.targets.protein)}
              </span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div 
                className="bg-blue-500 h-2 rounded-full transition-all duration-300"
                style={{ width: `${calculateProgress(analysis.current.protein || 0, analysis.targets.protein)}%` }}
              />
            </div>
          </div>

          <div>
            <div className="flex justify-between items-center mb-1">
              <span className="text-sm font-medium text-gray-700">Carbohydrates</span>
              <span className="text-sm text-gray-600">
                {formatNutrient(analysis.current.carbohydrates)} / {formatNutrient(analysis.targets.carbohydrates)}
              </span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div 
                className="bg-yellow-500 h-2 rounded-full transition-all duration-300"
                style={{ width: `${calculateProgress(analysis.current.carbohydrates || 0, analysis.targets.carbohydrates)}%` }}
              />
            </div>
          </div>

          <div>
            <div className="flex justify-between items-center mb-1">
              <span className="text-sm font-medium text-gray-700">Fat</span>
              <span className="text-sm text-gray-600">
                {formatNutrient(analysis.current.fat)} / {formatNutrient(analysis.targets.fat)}
              </span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div 
                className="bg-red-500 h-2 rounded-full transition-all duration-300"
                style={{ width: `${calculateProgress(analysis.current.fat || 0, analysis.targets.fat)}%` }}
              />
            </div>
          </div>

          <div>
            <div className="flex justify-between items-center mb-1">
              <span className="text-sm font-medium text-gray-700">Fiber</span>
              <span className="text-sm text-gray-600">
                {formatNutrient(analysis.current.fiber)} / {formatNutrient(analysis.targets.fiber)}
              </span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div 
                className="bg-green-500 h-2 rounded-full transition-all duration-300"
                style={{ width: `${calculateProgress(analysis.current.fiber || 0, analysis.targets.fiber)}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {analysis.recommendations.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center space-x-2">
              <Target className="h-4 w-4 text-blue-600" />
              <h4 className="text-sm font-medium text-gray-700">AI-Powered Recommendations</h4>
            </div>
            {analysis.recommendations.length > 3 && (
              <button
                onClick={toggleRecommendations}
                className="flex items-center space-x-1 text-xs text-blue-600 hover:text-blue-700 font-medium transition-colors"
              >
                <span>
                  {showAllRecommendations 
                    ? 'Show less' 
                    : `Show all ${analysis.recommendations.length} recommendations`
                  }
                </span>
                {showAllRecommendations ? (
                  <ChevronUp className="h-3 w-3" />
                ) : (
                  <ChevronDown className="h-3 w-3" />
                )}
              </button>
            )}
          </div>
          <div className="space-y-2">
            {(showAllRecommendations ? analysis.recommendations : analysis.recommendations.slice(0, 3)).map((recommendation, index) => (
              <div key={index} className="flex items-start space-x-2 text-sm">
                <div className="w-1.5 h-1.5 bg-blue-500 rounded-full mt-2 flex-shrink-0" />
                <span className="text-gray-700">{recommendation}</span>
              </div>
            ))}
            {!showAllRecommendations && analysis.recommendations.length > 3 && (
              <div className="text-xs text-gray-500 ml-4">
                +{analysis.recommendations.length - 3} more recommendations
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default NutritionAnalysisCard;