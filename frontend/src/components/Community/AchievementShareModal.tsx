import { useState } from 'react';
import { X, Share2, Copy } from 'lucide-react';
import type { Achievement } from '../../types/achievements';
import { shareContent } from '../../services/socialSharingService';
import { useToast } from '../../hooks/useToast';

interface AchievementShareModalProps {
  open: boolean;
  achievement?: Achievement | null;
  onClose: () => void;
}

export default function AchievementShareModal({ open, achievement, onClose }: AchievementShareModalProps) {
  const { show } = useToast();
  const [caption, setCaption] = useState('');
  if (!open || !achievement) return null;

  const label = achievement.milestoneReached ?? achievement.achievementType.replace(/_/g, ' ');
  const url = typeof window !== 'undefined' ? window.location.href : '';

  const share = async () => {
    const result = await shareContent({
      url,
      title: `I just unlocked ${label}`,
      text: caption || `I just unlocked ${label} on AffordableMeals!`
    });
    if (result.success) {
      show(result.message ?? 'Shared!', 'success');
      onClose();
    } else if (result.message) {
      show(result.message, 'info');
    }
  };

  const copyLink = async () => {
    if (!url) return;
    if ('clipboard' in navigator) {
      await navigator.clipboard.writeText(url);
      show('Link copied to clipboard', 'success');
    } else {
      show('Clipboard not supported', 'error');
    }
  };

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
        <textarea
          value={caption}
          onChange={e => setCaption(e.target.value)}
          placeholder="Add a personal message"
          rows={3}
          className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
        />
        <div className="flex items-center justify-between gap-3">
          <button onClick={copyLink} className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50">
            <Copy className="h-4 w-4" /> Copy link
          </button>
          <button onClick={share} className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500 px-3 py-2 text-sm font-semibold text-white hover:bg-amber-600">
            <Share2 className="h-4 w-4" /> Share now
          </button>
        </div>
      </div>
    </div>
  );
}
