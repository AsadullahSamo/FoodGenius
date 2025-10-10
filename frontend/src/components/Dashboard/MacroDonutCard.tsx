import React, { useMemo } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { Apple } from 'lucide-react';
import type { Recipe } from '../../types/dashboard';

const COLORS = ['#3B82F6', '#F59E0B', '#EF4444'];

interface MacroDonutCardProps {
  recipes: Recipe[];
}

const MacroDonutCard: React.FC<MacroDonutCardProps> = ({ recipes }) => {
  const { data, sum } = useMemo(() => {
    const totals = recipes.reduce(
      (acc, r) => {
        acc.protein += Number(r.nutritionInfo?.protein || 0);
        acc.carbs += Number(r.nutritionInfo?.carbohydrates || 0);
        acc.fat += Number(r.nutritionInfo?.fat || 0);
        return acc;
      },
      { protein: 0, carbs: 0, fat: 0 }
    );
    const sum = totals.protein + totals.carbs + totals.fat;
    const data = sum === 0
      ? []
      : [
          { name: 'Protein', value: totals.protein, color: COLORS[0] },
          { name: 'Carbs', value: totals.carbs, color: COLORS[1] },
          { name: 'Fat', value: totals.fat, color: COLORS[2] },
        ];
    return { data, sum };
  }, [recipes]);

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const item = payload[0];
      const value = Number(item.value);
      const pct = sum ? Math.round((value / sum) * 100) : 0;
      return (
        <div className="rounded-md border border-gray-200 bg-white px-2.5 py-1.5 shadow-sm text-xs">
          <div className="font-medium text-gray-800">{item.name}</div>
          <div className="text-gray-600">
            {Math.round(value)}g <span className="text-gray-400">· {pct}%</span>
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="relative overflow-hidden rounded-xl border border-emerald-400 bg-white p-5 shadow-sm transition-all duration-300 hover:shadow-lg hover:-translate-y-0.5">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center ring-1 ring-emerald-200">
            <Apple className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-gray-800">Macro Distribution</h3>
            <p className="text-xs text-gray-500">Grams and share</p>
          </div>
        </div>
        <span className="text-[10px] rounded-full bg-gray-100 px-2 py-0.5 text-gray-600">Today</span>
      </div>
      <div className="h-40 relative">
        {data.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-sm text-gray-500 gap-2">
            <div className="w-9 h-9 rounded-full bg-gray-100 flex items-center justify-center">
              <Apple className="h-4 w-4 text-gray-500" aria-hidden="true" />
            </div>
            <div>No macros yet</div>
          </div>
        ) : (
          <>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={data} innerRadius={45} outerRadius={70} paddingAngle={2} dataKey="value">
                  {data.map((d, idx) => (
                    <Cell key={`cell-${idx}`} fill={d.color} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
              </PieChart>
            </ResponsiveContainer>
            {/* Center total label */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="text-center">
                <div className="text-lg font-bold text-gray-800">{Math.round(sum)}g</div>
                <div className="text-[10px] text-gray-500">total</div>
              </div>
            </div>
          </>
        )}
      </div>
      {/* Custom legend moved outside fixed height area */}
      {data.length > 0 && (
        <div className="mt-3 grid grid-cols-3 gap-2 text-[11px]">
          {data.map((d) => {
            const pct = sum ? Math.round((Number(d.value) / sum) * 100) : 0;
            return (
              <div key={d.name} className="flex items-center justify-center gap-1">
                <span className="inline-block h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: d.color }} aria-hidden="true" />
                <span className="text-gray-700">{d.name}</span>
                <span className="text-gray-900 font-semibold">{Math.round(Number(d.value))}g</span>
                <span className="text-gray-700">({pct}%)</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default MacroDonutCard;
