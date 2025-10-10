import React from 'react';
import { Wallet2 } from 'lucide-react';
import useAuthStore from '../../stores/authStore';
import { LineChart, Line, XAxis, Tooltip, ResponsiveContainer, YAxis, CartesianGrid, Legend } from 'recharts';
import { mealPlanApi } from '../../services/dashboardApiService';
import type { MealPlan } from '../../types/dashboard';

interface Point {
  date: string;
  spent: number;
  budget: number;
}

const BudgetSparklineCard: React.FC = () => {
  const [data, setData] = React.useState<Point[]>([]);
  const [loading, setLoading] = React.useState(false);
  const { user } = useAuthStore();

  React.useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        setLoading(true);
        const plans: MealPlan[] = await mealPlanApi.getRecentMealPlans(7);
        if (!mounted) return;
        const points: Point[] = [...plans]
          .sort((a, b) => new Date(a.planDate).getTime() - new Date(b.planDate).getTime())
          .map((p) => ({
            date: new Date(p.planDate).toLocaleDateString(undefined, { weekday: 'short' }),
            spent: Number(p.estimatedCost || 0),
            budget: Number(p.budgetAllocated || 0),
          }));
        setData(points);
      } catch (e) {
        setData([]);
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const formatCurrency = (v: number) => {
    const currency = user?.currency || 'USD';
    try {
      return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(v);
    } catch {
      return `$${v.toFixed(2)}`;
    }
  };

  return (
    <div className="rounded-xl border border-emerald-400 bg-white p-5 shadow-sm transition-all duration-300 hover:shadow-lg hover:-translate-y-0.5">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center ring-1 ring-emerald-200">
            <Wallet2 className="h-4 w-4" />
          </div>
          <h3 className="text-sm font-semibold text-gray-800">Weekly Budget</h3>
        </div>
        <span className="text-xs text-gray-500">Last 7 days</span>
      </div>
      <div className="h-28">
        {loading ? (
          <div className="h-full flex items-center justify-center">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-emerald-600" />
          </div>
        ) : data.length === 0 ? (
          <div className="h-full flex items-center justify-center text-sm text-gray-500">No data</div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ left: 8, right: 8, top: 5, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="date" tick={{ fontSize: 10 }} stroke="#9ca3af" />
              <YAxis tick={{ fontSize: 10 }} stroke="#9ca3af" hide />
              <Tooltip formatter={(v: any) => formatCurrency(Number(v))} />
              <Legend verticalAlign="top" height={16} wrapperStyle={{ fontSize: 10 }} />
              <Line type="monotone" dataKey="spent" stroke="#10B981" strokeWidth={2} dot={false} name="Spent" />
              <Line type="monotone" dataKey="budget" stroke="#3B82F6" strokeWidth={2} dot={false} name="Budget" />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
};

export default BudgetSparklineCard;
