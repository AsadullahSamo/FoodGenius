import { X, Share2 } from 'lucide-react';
import type { Achievement } from '../../types/achievements';

interface AchievementShareModalProps {
  open: boolean;
  achievement?: Achievement | null;
  onClose: () => void;
}

export default function AchievementShareModal({ open, achievement, onClose }: AchievementShareModalProps) {
  if (!open || !achievement) return null;

  const label = achievement.milestoneReached ?? achievement.achievementType.replace(/_/g, ' ');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
      <div className="absolute inset-0 bg-black/60" onClick={onClose} aria-hidden="true" />
      <div className="relative bg-white rounded-3xl shadow-2xl w-full max-w-md p-6 space-y-4" role="dialog" aria-modal="true" aria-label="Share achievement">
        <button onClick={onClose} className="absolute top-4 right-4 text-gray-500 hover:text-gray-700" aria-label="Close">
          <X className="h-5 w-5" />
        </button>
        <div className="flex items-center gap-3">
          <Share2 className="h-6 w-6 text-amber-600" />
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Share your win</h2>
            <p className="text-sm text-gray-600">Let friends know you unlocked {label}!</p>
          </div>
        </div>
        <div className="mt-2">
          <div className="sharethis-inline-share-buttons"></div>
        </div>
      </div>
    </div>
  );
}
