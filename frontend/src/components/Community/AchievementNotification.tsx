import { Trophy } from 'lucide-react';
import type { Achievement } from '../../types/achievements';

interface AchievementNotificationProps {
  achievement: Achievement;
  onShare?: (achievement: Achievement) => void;
}

export default function AchievementNotification({ achievement, onShare }: AchievementNotificationProps) {
  const label = achievement.milestoneReached ?? achievement.achievementType.replace(/_/g, ' ');
  return (
    <div className="flex items-center gap-4 p-4 rounded-2xl bg-amber-50 border border-amber-200" role="status" aria-live="polite">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 text-amber-600">
        <Trophy className="h-6 w-6" />
      </div>
      <div className="flex-1">
        <p className="text-sm font-medium text-amber-900">Achievement unlocked!</p>
        <p className="text-sm text-amber-700">{label}</p>
      </div>
      {onShare && (
        <button
          onClick={() => onShare(achievement)}
          className="px-3 py-1.5 text-xs font-semibold text-amber-800 bg-amber-100 hover:bg-amber-200 rounded-full"
        >
          Share
        </button>
      )}
    </div>
  );
}
