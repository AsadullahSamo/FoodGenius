import React, { useMemo } from 'react';
import { Leaf } from 'lucide-react';
import useDashboardStore from '../../stores/dashboardStore';

const CarbonGaugeCard: React.FC = () => {
  const sustainabilityTrend = useDashboardStore(state => state.sustainabilityTrend);

  const { todaysCarbonKg, normalizedValue } = useMemo(() => {
    // Get today's date in the same format as the sustainability trend
    const now = new Date();
    const today = new Date(now.getTime() + (5 * 60 * 60 * 1000)).toISOString().split('T')[0];
    
    const todaysData = sustainabilityTrend.find(point => point.date === today);
    const carbonKg = todaysData ? todaysData.carbonFootprint : 0;
    
    // Normalize to 0-100 for gauge; arbitrary cap at 10kg => 100
    const normalized = Math.max(0, Math.min(100, Math.round((carbonKg / 10) * 100)));
    
    return {
      todaysCarbonKg: carbonKg,
      normalizedValue: normalized
    };
  }, [sustainabilityTrend]);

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
              strokeDasharray={`${normalizedValue}, 100`}
            />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-center">
              <div className="text-lg font-bold text-emerald-700">{todaysCarbonKg.toFixed(1)}</div>
              <div className="text-xs text-gray-500">kg CO₂</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CarbonGaugeCard;
