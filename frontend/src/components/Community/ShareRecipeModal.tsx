import { useEffect, useState } from 'react';
import { X, Globe, Copy, Users } from 'lucide-react';
import { shareContent } from '../../services/socialSharingService';
import { recordShare } from '../../services/sharesService';
import { useToast } from '../../hooks/useToast';

interface ShareRecipeModalProps {
  open: boolean;
  recipeTitle: string;
  recipeUrl: string;
  recipeId?: string;
  defaultMessage?: string;
  onClose: () => void;
}

const PLATFORMS = [
  { id: 'web', label: 'Web Share', icon: Globe },
  { id: 'copy', label: 'Copy Link', icon: Copy },
  { id: 'inapp', label: 'In-App Community', icon: Users }
] as const;

export default function ShareRecipeModal({ open, recipeTitle, recipeUrl, recipeId, defaultMessage, onClose }: ShareRecipeModalProps) {
  const { show } = useToast();
  const [message, setMessage] = useState(defaultMessage ?? 'Loved this AI-crafted dish on AffordableMeals!');
  const [selectedPlatform, setSelectedPlatform] = useState<'web' | 'copy' | 'inapp'>('web');

  useEffect(() => {
    if (!open) return;
    setMessage(defaultMessage ?? 'Loved this AI-crafted dish on AffordableMeals!');
    setSelectedPlatform('web');
  }, [open, defaultMessage]);

  if (!open) return null;

  const SelectedIcon = PLATFORMS.find(p => p.id === selectedPlatform)?.icon ?? Globe;

  const share = async () => {
    try {
      // Record the share action in the backend for in-app and web sharing only
      if (selectedPlatform !== 'copy' && recipeId) {
        await recordShare({
          recipeId,
          contentType: 'recipe',
          caption: message,
          platformsShared: [selectedPlatform],
          communityVisibility: true
        });
      }
    } catch (error) {
      console.error('Failed to record share:', error);
      // Continue with share even if recording fails
    }

    // If user selected in-app share, we're done here: show a success toast and close
    if (selectedPlatform === 'inapp') {
      show('Shared to the community', 'success');
      onClose();
      return;
    }

    if (selectedPlatform === 'copy') {
      if ('clipboard' in navigator) {
        await navigator.clipboard.writeText(`${recipeUrl}`);
        onClose();
        show('Recipe link copied!', 'success');
      } else {
        show('Clipboard not supported in this browser', 'error');
        onClose();
      }
      return;
    }
    const res = await shareContent({ url: recipeUrl, title: recipeTitle, text: message });
    if (res.success) {
      show(res.message ?? 'Shared!', 'success');
      onClose();
    } else if (res.message) {
      show(res.message, 'info');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
      <div className="absolute inset-0 bg-black/60" onClick={onClose} aria-hidden="true" />
      <div className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl p-6 space-y-4" role="dialog" aria-modal="true" aria-label="Share recipe">
        <button onClick={onClose} className="absolute top-4 right-4 text-gray-500 hover:text-gray-700" aria-label="Close">
          <X className="h-5 w-5" />
        </button>
        <header className="space-y-1">
          <h2 className="text-xl font-semibold text-gray-900">Share this recipe</h2>
          <p className="text-sm text-gray-600">Spread the word about {recipeTitle}</p>
        </header>
        <div className="grid grid-cols-2 gap-3">
          {PLATFORMS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={async () => {
                if (id === 'copy') {
                  if ('clipboard' in navigator) {
                    try {
                      await navigator.clipboard.writeText(`${recipeUrl}`);
                      onClose();
                      show('Recipe link copied!', 'success');
                    } catch (e) {
                      show('Failed to copy link', 'error');
                    }
                  } else {
                    show('Clipboard not supported in this browser', 'error');
                  }
                } else {
                  setSelectedPlatform(id);
                }
              }}
              className={`flex flex-col items-center gap-2 rounded-2xl border px-3 py-4 text-sm transition ${selectedPlatform === id ? 'border-emerald-400 bg-emerald-50 text-emerald-700' : 'border-gray-200 text-gray-600 hover:border-gray-300'}`}
            >
              <Icon className="h-5 w-5" />
              {label}
            </button>
          ))}
        </div>
        <textarea
          value={message}
          onChange={e => setMessage(e.target.value)}
          className="w-full rounded-2xl border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400"
          rows={3}
          placeholder="Add a personal note"
        />
        <button
          onClick={share}
          className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-emerald-200 hover:bg-emerald-600"
        >
          <SelectedIcon className="h-4 w-4" />
          Share now
        </button>
      </div>
    </div>
  );
}
