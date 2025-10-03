import { shareContent } from '../../services/socialSharingService';
import { useState } from 'react';

export default function SocialShareButton({ url, title, text }: { url: string; title?: string; text?: string }) {
  const [msg, setMsg] = useState<string | null>(null);
  return (
    <div>
      <button
        className="px-3 py-2 rounded bg-green-600 text-white hover:bg-green-700"
        onClick={async () => {
          const res = await shareContent({ url, title, text });
          if (res.message) setMsg(res.message);
        }}
      >
        Share
      </button>
      {msg && <div className="text-xs text-gray-600 mt-1">{msg}</div>}
    </div>
  );
}