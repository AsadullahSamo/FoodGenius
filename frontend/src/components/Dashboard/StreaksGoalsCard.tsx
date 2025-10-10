import React from 'react';
import { mealPlanApi } from '../../services/dashboardApiService';
import type { MealPlan } from '../../types/dashboard';
import { Flame, Target } from 'lucide-react';

const StreaksGoalsCard: React.FC = () => {
  const [withinBudgetDays, setWithinBudgetDays] = React.useState(0);
  const [nutritionDays, setNutritionDays] = React.useState(0);
  const [loading, setLoading] = React.useState(false);

  React.useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        setLoading(true);
        const plans: MealPlan[] = await mealPlanApi.getRecentMealPlans(7);
        if (!mounted) return;
        const wb = plans.filter(p => Number(p.estimatedCost || 0) <= Number(p.budgetAllocated || 0)).length;
        // Proxy for "nutrition goals met": if dailySustainabilityScore present and >= 60
        const nd = plans.filter(p => Number(p.dailySustainabilityScore || 0) >= 60).length;
        setWithinBudgetDays(wb);
        setNutritionDays(nd);
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => { mounted = false; };
  }, []);

  return (
    <div className="rounded-xl border border-emerald-300 bg-white p-5 shadow-sm transition-all duration-300 hover:shadow-lg hover:-translate-y-0.5">
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3">
          <div className="flex items-center gap-2 text-emerald-700">
            <Flame className="h-4 w-4" />
            <span className="text-xs font-semibold">Within Budget</span>
          </div>
          <div className="mt-2 text-2xl font-bold text-emerald-800">
            {loading ? '—' : withinBudgetDays}
            <span className="text-sm text-emerald-700">/7</span>
          </div>
        </div>
        <div className="rounded-lg border border-blue-200 bg-blue-50 p-3">
          <div className="flex items-center gap-2 text-blue-700">
            <Target className="h-4 w-4" />
            <span className="text-xs font-semibold">Nutrition Goals</span>
          </div>
          <div className="mt-2 text-2xl font-bold text-blue-800">
            {loading ? '—' : nutritionDays}
            <span className="text-sm text-blue-700">/7</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StreaksGoalsCard;
