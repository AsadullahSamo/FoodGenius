import React from 'react';
import useAuthStore from '../../stores/authStore';
import type { MealPlan } from '../../types/dashboard';
import { CalendarDays, Salad } from 'lucide-react';

interface RecentActivityProps {
  mealPlans: MealPlan[];
  loading?: boolean;
  className?: string;
  onPlanToday?: () => void;
}

const RecentActivity: React.FC<RecentActivityProps> = ({ mealPlans, loading = false, className = '', onPlanToday }) => {
  const { user } = useAuthStore();
  const formatCurrency = (v: number) => {
    const currency = user?.currency || 'USD';
    try {
      return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(v);
    } catch {
      return `$${v.toFixed(2)}`;
    }
  };
  if (loading) {
    return (
      <div className={`rounded-xl border border-emerald-300 bg-white p-5 shadow-sm transition-all duration-300 ${className}`}>
        <div className="flex items-center space-x-2 mb-4">
          <CalendarDays className="h-5 w-5 text-gray-700" />
          <h3 className="text-sm font-semibold text-gray-800">Recent Meal Plans</h3>
        </div>
        <div className="space-y-3">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-12 rounded-lg bg-gray-100 animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (!mealPlans || mealPlans.length === 0) {
    return (
      <div className={`rounded-xl border border-emerald-300 bg-white p-5 shadow-sm transition-all duration-300 ${className}`}>
        <div className="flex items-center space-x-2 mb-4">
          <CalendarDays className="h-5 w-5 text-gray-700" />
          <h3 className="text-sm font-semibold text-gray-800">Recent Meal Plans</h3>
        </div>
        <div className="text-sm text-gray-600 mb-3">No recent plans yet. Create your first plan today!</div>
        {onPlanToday && (
          <button
            onClick={onPlanToday}
            className="inline-flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-700 hover:bg-emerald-100"
          >
            <span className="text-base">✨</span>
            <span>Plan today</span>
          </button>
        )}
      </div>
    );
  }

  return (
    <div className={`rounded-xl border border-emerald-300 bg-white p-5 shadow-sm transition-all duration-300 ${className}`}>
      <div className="flex items-center space-x-2 mb-4">
        <CalendarDays className="h-5 w-5 text-gray-700" />
        <h3 className="text-sm font-semibold text-gray-800">Recent Meal Plans</h3>
      </div>
      <ul className="divide-y divide-gray-100">
        {mealPlans.map((plan) => (
          <li key={plan.id} className="py-3 flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="h-9 w-9 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center ring-1 ring-emerald-200">
                <Salad className="h-4 w-4" />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-800">{new Date(plan.planDate).toLocaleDateString()}</p>
                <p className="text-xs text-gray-600">
                  Score: <span className="font-medium">{plan.dailySustainabilityScore ?? '--'}</span>
                  {typeof plan.estimatedCost === 'number' && (
                    <>
                      {' '}• Cost: <span className="font-medium">{formatCurrency(Number(plan.estimatedCost))}</span>
                    </>
                  )}
                </p>
              </div>
            </div>
            <div className="text-xs text-gray-500">
              {plan.breakfastRecipeId || plan.lunchRecipeId || plan.dinnerRecipeId ? 'Planned' : 'Empty'}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default RecentActivity;
