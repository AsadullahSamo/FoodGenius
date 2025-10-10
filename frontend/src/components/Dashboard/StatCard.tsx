import React from 'react';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  trend?: string;
  icon?: React.ReactNode;
  accent?: 'green' | 'blue' | 'yellow' | 'red' | 'emerald' | 'gray';
  className?: string;
  progress?: number; // 0-100 optional progress bar
  tooltip?: string;
}

const accentMap: Record<NonNullable<StatCardProps['accent']>, { ring: string; text: string; bg: string }> = {
  green: { ring: 'ring-green-200', text: 'text-green-700', bg: 'bg-green-50' },
  emerald: { ring: 'ring-emerald-200', text: 'text-emerald-700', bg: 'bg-emerald-50' },
  blue: { ring: 'ring-blue-200', text: 'text-blue-700', bg: 'bg-blue-50' },
  yellow: { ring: 'ring-yellow-200', text: 'text-yellow-700', bg: 'bg-yellow-50' },
  red: { ring: 'ring-red-200', text: 'text-red-700', bg: 'bg-red-50' },
  gray: { ring: 'ring-gray-200', text: 'text-gray-700', bg: 'bg-gray-50' },
};

const StatCard: React.FC<StatCardProps> = ({ title, value, subtitle, trend, icon, accent = 'emerald', className = '', progress, tooltip }) => {
  const colors = accentMap[accent];
  return (
    <div
      className={`group relative overflow-hidden rounded-2xl border border-emerald-300 bg-white/90 backdrop-blur-sm shadow-md transition-all duration-200 hover:shadow-xl hover:-translate-y-0.5 ${className}`}
      style={{ backgroundImage: 'linear-gradient(white, white), linear-gradient(135deg, rgba(16,185,129,0.25), rgba(59,130,246,0.25))', backgroundOrigin: 'border-box', backgroundClip: 'padding-box, border-box' }}
      title={tooltip}
    >
      <div className={`absolute -top-8 -right-8 h-24 w-24 rounded-full ${colors.bg}`} aria-hidden="true" />
      <div className="absolute -bottom-10 -left-10 h-28 w-28 rounded-full bg-gray-50" aria-hidden="true" />
      {/* Soft shine */}
      <div className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-200 group-hover:opacity-100" aria-hidden="true">
        <div className="absolute -top-1/2 left-0 right-0 h-1/2 bg-gradient-to-b from-white/40 to-transparent" />
      </div>
      <div className="relative p-5">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs font-medium text-gray-500">{title}</p>
            <p className={`mt-1 text-2xl font-extrabold ${colors.text} tracking-tight`}>{value}</p>
          </div>
          {icon && (
            <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${colors.bg} ${colors.text} ring-1 ${colors.ring} shadow-sm transition-transform duration-200 group-hover:scale-105`}>
              {icon}
            </div>
          )}
        </div>
        {(subtitle || trend) && (
          <div className="mt-3 flex items-center justify-between text-xs">
            {subtitle && <p className="text-gray-600">{subtitle}</p>}
            {trend && <p className="font-medium text-gray-700">{trend}</p>}
          </div>
        )}
        {typeof progress === 'number' && !Number.isNaN(progress) && (
          <div className="mt-3">
            <div className="h-2 w-full rounded-full bg-gray-100 overflow-hidden">
              <div
                className={`h-full ${colors.bg} ${colors.text.replace('text-', 'bg-')} rounded-full`}
                style={{ width: `${Math.max(0, Math.min(100, progress))}%` }}
                aria-label={`Progress ${Math.round(Math.max(0, Math.min(100, progress)))} percent`}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default StatCard;
