import React from 'react';
import { LineChart as ChartIcon, TrendingUp, TrendingDown, Minus } from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine
} from 'recharts';
import type { SustainabilityDataPoint } from '../../types/dashboard';

interface SustainabilityTrendProps {
  data: SustainabilityDataPoint[];
  loading?: boolean;
  userSustainabilityGoal?: number;
}

interface ChartDataPoint extends SustainabilityDataPoint {
  formattedDate: string;
  isToday: boolean;
}

const SustainabilityTrend: React.FC<SustainabilityTrendProps> = ({
  data,
  loading = false,
  userSustainabilityGoal
}) => {
  // Transform data for chart display
  const chartData: ChartDataPoint[] = React.useMemo(() => {
    const now = new Date();
    const today = new Date(now.getTime() + (5 * 60 * 60 * 1000)).toISOString().split('T')[0];
    
    return data.map(point => ({
      ...point,
      formattedDate: formatDateForDisplay(point.date),
      isToday: point.date === today
    }));
  }, [data]);

  // Custom tooltip component
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload as ChartDataPoint;
      return (
        <div className="bg-white p-3 border border-gray-200 rounded-lg shadow-lg">
          <p className="font-medium text-gray-900">{label}</p>
          <p className="text-sm text-gray-600">
            Score: <span className="font-semibold text-green-600">{data.score}</span>
          </p>
          <p className="text-sm text-gray-600">
            Carbon: <span className="font-semibold text-orange-600">{data.carbonFootprint.toFixed(1)} kg CO₂</span>
          </p>
          {data.isToday && (
            <p className="text-xs text-blue-600 font-medium mt-1">Today</p>
          )}
        </div>
      );
    }
    return null;
  };

  // Custom dot component to highlight today
  const CustomDot = (props: any) => {
    const { cx, cy, payload } = props;
    if (payload.isToday) {
      return (
        <g>
          <circle cx={cx} cy={cy} r={6} fill="#3B82F6" stroke="#ffffff" strokeWidth={2} />
          <circle cx={cx} cy={cy} r={3} fill="#ffffff" />
        </g>
      );
    }
    return <circle cx={cx} cy={cy} r={3} fill="#10B981" />;
  };

  if (loading) {
    return (
      <div className="bg-white rounded-lg p-6 shadow-sm border border-emerald-300 transition-all duration-300">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="h-9 w-9 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center ring-1 ring-emerald-200">
              <ChartIcon className="h-4 w-4" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900">Weekly Sustainability Trend</h3>
          </div>
        </div>
        <div className="h-64 flex items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600"></div>
        </div>
      </div>
    );
  }

  if (!data || data.length === 0) {
    return (
      <div className="bg-white rounded-lg p-6 shadow-sm border border-emerald-300 transition-all duration-300">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="h-9 w-9 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center ring-1 ring-emerald-200">
              <ChartIcon className="h-4 w-4" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900">Weekly Sustainability Trend</h3>
          </div>
        </div>
        <div className="h-64 flex flex-col items-center justify-center text-gray-500">
          <ChartIcon className="h-6 w-6 mb-2 text-gray-400" />
          <p className="text-center">
            Start planning meals to see your sustainability trend!
          </p>
          <p className="text-sm text-center mt-2">
            Your weekly progress will appear here as you create meal plans.
          </p>
        </div>
      </div>
    );
  }

  // Show message for insufficient data (less than 3 days)
  if (data.length < 3) {
    return (
      <div className="bg-white rounded-lg p-6 shadow-sm border border-emerald-300 transition-all duration-300">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="h-9 w-9 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center ring-1 ring-emerald-200">
              <ChartIcon className="h-4 w-4" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900">Weekly Sustainability Trend</h3>
          </div>
        </div>
        <div className="h-64 flex flex-col items-center justify-center">
          <TrendingUp className="h-6 w-6 mb-2 text-emerald-600" />
          <p className="text-gray-600 text-center mb-2">
            Building your sustainability history...
          </p>
          <p className="text-sm text-gray-500 text-center">
            Plan meals for {7 - data.length} more days to see your full weekly trend.
          </p>
          <div className="mt-4 flex space-x-2">
            {data.map((point, index) => (
              <div key={index} className="text-center">
                <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center text-xs font-medium text-green-800">
                  {point.score}
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  {formatDateForDisplay(point.date)}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg p-6 shadow-sm border border-emerald-300 transition-all duration-300">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="h-9 w-9 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center ring-1 ring-emerald-200">
            <ChartIcon className="h-4 w-4" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900">Weekly Sustainability Trend</h3>
        </div>
        {userSustainabilityGoal && (
          <div className="text-sm text-gray-600">
            Goal: <span className="font-medium text-green-600">{userSustainabilityGoal}</span>
          </div>
        )}
      </div>
      
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={chartData}
            margin={{
              top: 5,
              right: 30,
              left: 20,
              bottom: 5,
            }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis 
              dataKey="formattedDate"
              tick={{ fontSize: 12 }}
              stroke="#6b7280"
            />
            <YAxis 
              domain={[0, 100]}
              tick={{ fontSize: 12 }}
              stroke="#6b7280"
            />
            <Tooltip content={<CustomTooltip />} />
            
            {/* Goal line overlay if user has sustainability target */}
            {userSustainabilityGoal && (
              <ReferenceLine 
                y={userSustainabilityGoal} 
                stroke="#f59e0b" 
                strokeDasharray="5 5"
                label={{ value: "Goal", position: "top" }}
              />
            )}
            
            <Line
              type="monotone"
              dataKey="score"
              stroke="#10B981"
              strokeWidth={2}
              dot={<CustomDot />}
              activeDot={{ r: 6, stroke: '#10B981', strokeWidth: 2, fill: '#ffffff' }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
      
      {/* Summary stats */}
      <div className="mt-4 flex justify-between text-sm text-gray-600">
        <div>
          <span className="font-medium">Avg Score:</span> {calculateAverage(data.map(d => d.score)).toFixed(1)}
        </div>
        <div>
          <span className="font-medium">Avg Carbon:</span> {calculateAverage(data.map(d => d.carbonFootprint)).toFixed(1)} kg CO₂
        </div>
        <div>
          <span className="font-medium">Trend:</span> {getTrendDirection(data)}
        </div>
      </div>
    </div>
  );
};

// Helper functions
function formatDateForDisplay(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const today = new Date(now.getTime() + (5 * 60 * 60 * 1000)).toISOString().split('T')[0];
  const yesterday = new Date(now.getTime() + (5 * 60 * 60 * 1000) - (24 * 60 * 60 * 1000)).toISOString().split('T')[0];
  
  if (dateString === today) {
    return 'Today';
  } else if (dateString === yesterday) {
    return 'Yesterday';
  } else {
    return date.toLocaleDateString('en-US', { 
      weekday: 'short', 
      month: 'short', 
      day: 'numeric' 
    });
  }
}

function calculateAverage(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function getTrendDirection(data: SustainabilityDataPoint[]): React.ReactNode {
  if (data.length < 2) return '—';
  
  const recent = data.slice(-3); // Last 3 days
  const older = data.slice(0, -3); // Earlier days
  
  if (older.length === 0) return '—';
  
  const recentAvg = calculateAverage(recent.map(d => d.score));
  const olderAvg = calculateAverage(older.map(d => d.score));
  
  const difference = recentAvg - olderAvg;
  
  if (difference > 2) return (
    <span className="inline-flex items-center gap-1 text-emerald-700"><TrendingUp className="h-4 w-4" /> Improving</span>
  );
  if (difference < -2) return (
    <span className="inline-flex items-center gap-1 text-red-600"><TrendingDown className="h-4 w-4" /> Declining</span>
  );
  return (
    <span className="inline-flex items-center gap-1 text-gray-600"><Minus className="h-4 w-4" /> Stable</span>
  );
}

export default SustainabilityTrend;