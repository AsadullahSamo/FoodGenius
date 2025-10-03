import { Crown } from 'lucide-react';
import type { LeaderboardEntry } from '../../types/community';

interface RecognitionBadgeProps {
  leader?: LeaderboardEntry;
}

export default function RecognitionBadge({ leader }: RecognitionBadgeProps) {
  if (!leader) return null;
  const label = leader.displayName?.trim() || leader.userId.slice(0, 8);
  return (
    <div className="inline-flex items-center gap-2 rounded-full bg-amber-100 px-3 py-1 text-xs font-medium text-amber-700" aria-label={`Top contributor ${label}`}>
      <Crown className="h-4 w-4" />
      Top contributor: {label}
    </div>
  );
}
