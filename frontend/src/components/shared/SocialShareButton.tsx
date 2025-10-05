import { useState } from 'react';
import ShareRecipeModal from '../Community/ShareRecipeModal';

interface SocialShareButtonProps {
  url: string;
  title?: string;
  text?: string;
  recipeTitle?: string;
  recipeId?: string;
  canShare?: boolean;
  disabledReason?: string;
}

export default function SocialShareButton({ url, title, text, recipeTitle, recipeId, canShare = true, disabledReason }: SocialShareButtonProps) {
  const [open, setOpen] = useState(false);
  const label = recipeTitle ?? title ?? 'this recipe';

  return (
    <div className="relative">
      <button
        className={`px-3 py-2 rounded-full text-sm font-semibold ${canShare ? 'bg-emerald-500 text-white hover:bg-emerald-600' : 'bg-gray-200 text-gray-500 cursor-not-allowed'}`}
        onClick={() => canShare && setOpen(true)}
        disabled={!canShare}
      >
        Share
      </button>
      {!canShare && disabledReason && (
        <span className="absolute right-0 mt-2 w-48 rounded-lg bg-gray-900 px-3 py-2 text-xs text-white shadow-lg">
          {disabledReason}
        </span>
      )}
      <ShareRecipeModal
        open={open}
        onClose={() => setOpen(false)}
        recipeTitle={label}
        recipeUrl={url}
        recipeId={recipeId}
        defaultMessage={text}
      />
    </div>
  );
}