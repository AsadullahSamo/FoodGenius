import type { ReactNode } from 'react';

export function StatTile({ label, value, className = '' }: { label: ReactNode; value: ReactNode; className?: string }) {
  return (
    <div className={`p-3 bg-gray-50 rounded-lg text-center ${className}`}>
      <div className="text-xs uppercase tracking-wide text-gray-500">{label}</div>
      <div className="mt-1 text-lg font-semibold text-gray-800">{value}</div>
    </div>
  );
}
