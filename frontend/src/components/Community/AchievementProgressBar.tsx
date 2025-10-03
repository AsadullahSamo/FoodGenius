interface AchievementProgressBarProps {
  earned: number;
  total: number;
  label?: string;
}

export default function AchievementProgressBar({ earned, total, label }: AchievementProgressBarProps) {
  const percent = total === 0 ? 0 : Math.round((earned / total) * 100);
  return (
    <div className="space-y-2" role="group" aria-label="Achievement progress">
      <div className="flex items-center justify-between text-sm text-gray-600">
        <span>{label ?? 'Progress'}</span>
        <span className="font-medium text-gray-800">{earned}/{total} • {percent}%</span>
      </div>
      <div
        className="relative h-3 rounded-full bg-gray-200 overflow-hidden"
        role="progressbar"
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div className="absolute inset-y-0 left-0 bg-gradient-to-r from-emerald-500 to-emerald-600" style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}
