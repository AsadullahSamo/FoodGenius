import { useEffect, useRef, useState } from 'react';
import { recordShare } from '../../services/sharesService';

interface SocialShareButtonProps {
  url: string;
  title?: string;
  text?: string;
  recipeTitle?: string;
  recipeId?: string;
  canShare?: boolean;
  disabledReason?: string;
}

export default function SocialShareButton({ url: _url, title, text, recipeTitle, recipeId, canShare = true, disabledReason }: SocialShareButtonProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const label = recipeTitle ?? title ?? 'this recipe';

  useEffect(() => {
    if (open && recipeId) {
      // Count a share when the user opens share options
      recordShare({ recipeId, contentType: 'recipe', caption: text, platformsShared: ['sharethis'], communityVisibility: true }).catch(() => {});
    }
  }, [open, recipeId, text]);

  return (
    <div className="relative" ref={containerRef}>
      <button
        className={`px-3 py-2 rounded-full text-sm font-semibold ${canShare ? 'bg-emerald-500 text-white hover:bg-emerald-600' : 'bg-gray-200 text-gray-500 cursor-not-allowed'}`}
        onClick={() => canShare && setOpen(v => !v)}
        disabled={!canShare}
        aria-expanded={open}
        aria-controls="sharethis-inline-container"
        title={`Share ${label}`}
      >
        Share
      </button>
      {!canShare && disabledReason && (
        <span className="absolute right-0 mt-2 w-48 rounded-lg bg-gray-900 px-3 py-2 text-xs text-white shadow-lg">
          {disabledReason}
        </span>
      )}
      {open && (
        <div id="sharethis-inline-container" className="mt-2">
          {/* ShareThis BEGIN */}
          <div className="sharethis-inline-share-buttons"></div>
          {/* ShareThis END */}
        </div>
      )}
    </div>
  );
}