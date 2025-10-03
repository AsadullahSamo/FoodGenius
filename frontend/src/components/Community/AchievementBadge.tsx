import type { Achievement } from '../../types/achievements';

export default function AchievementBadge({ a, highlight }: { a: Achievement; highlight?: boolean }) {
  const label = a.milestoneReached || a.achievementType;
  return (
    <span className={`inline-flex items-center px-2 py-1 rounded text-xs font-medium mr-1 mb-1 ${highlight ? 'bg-yellow-100 text-yellow-800' : 'bg-gray-100 text-gray-700'}`}>
      🏅 {label}
    </span>
  );
}
