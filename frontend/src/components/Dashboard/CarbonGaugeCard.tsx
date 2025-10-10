import React, { useMemo } from 'react';
import { Leaf } from 'lucide-react';
import type { Recipe } from '../../types/dashboard';

interface CarbonGaugeCardProps {
  recipes: Recipe[];
}

const CarbonGaugeCard: React.FC<CarbonGaugeCardProps> = ({ recipes }) => {
  const value = useMemo(() => {
    const total = recipes.reduce((sum, r) => sum + Number(r.carbonFootprint || 0), 0);
    // Normalize to 0-100 for gauge; arbitrary cap at 10kg => 100
    return Math.max(0, Math.min(100, Math.round((total / 10) * 100)));
  }, [recipes]);

  return (
    <div className="rounded-xl border border-emerald-300 bg-white p-5 shadow-sm transition-all duration-300 hover:shadow-lg hover:-translate-y-0.5">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center ring-1 ring-emerald-200">
            <Leaf className="h-4 w-4" />
          </div>
          <h3 className="text-sm font-semibold text-gray-800">Carbon Footprint</h3>
        </div>
        <span className="text-xs text-gray-500">Today</span>
      </div>
      <div className="flex items-center justify-center h-40">
        <div className="relative w-32 h-32">
          <svg viewBox="0 0 36 36" className="w-full h-full">
            <path
              className="text-gray-200"
              stroke="currentColor"
              strokeWidth="3.2"
              fill="none"
              d="M18 2 a 16 16 0 0 1 0 32 a 16 16 0 0 1 0 -32"
            />
            <path
              className="text-emerald-500"
              stroke="currentColor"
              strokeWidth="3.2"
              fill="none"
              strokeLinecap="round"
              d="M18 2 a 16 16 0 0 1 0 32 a 16 16 0 0 1 0 -32"
              strokeDasharray={`${value}, 100`}
            />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-center">
              <div className="text-lg font-bold text-emerald-700">{value}</div>
              <div className="text-xs text-gray-500">/100</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CarbonGaugeCard;
