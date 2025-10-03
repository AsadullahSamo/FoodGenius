import type { Achievement } from '../../types/achievements';

export default function AchievementBadge({ a, highlight }: { a: Achievement; highlight?: boolean }) {
  const label = a.milestoneReached || a.achievementType;
  const base = 'inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium mr-1 mb-1 border';
  const style = highlight ? 'bg-yellow-50 text-yellow-800 border-yellow-200' : 'bg-gray-50 text-gray-700 border-gray-200';
  return (
    <span className={`${base} ${style}`}>
      <span className="mr-1">🏅</span> {label}
    </span>
  );
}
