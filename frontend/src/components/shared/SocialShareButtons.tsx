import { useState } from 'react';
import { Share2 } from 'lucide-react';
import type { ShareData } from '../../services/socialSharingService';
import { FaFacebook, FaWhatsapp } from 'react-icons/fa';
import { FaXTwitter } from 'react-icons/fa6';
import { useToast } from '../../hooks/useToast';
interface SocialShareButtonsProps {
  shareData: ShareData | null | undefined;
  className?: string;
}

export default function SocialShareButtons({ shareData, className = '' }: SocialShareButtonsProps) {
  const [isOpen, setIsOpen] = useState(false);
  const { show } = useToast();

  if (!shareData) {
    return null;
  }

  return (
    <div className={`relative ${className}`}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center space-x-2 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors"
      >
        <Share2 className="h-5 w-5" />
        <span className="font-medium">Share</span>
      </button>

      {isOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center">
          <div className="bg-white p-8 rounded-lg max-w-md w-full m-4">
            <h3 className="text-xl font-bold mb-6">Share Recipe</h3>
            
            <div className="space-y-4">
              <button 
                onClick={() => {
                  const text = `🍽️ ${shareData.title}\n\n${shareData.description}\n\n👀 Check out the full recipe: ${shareData.url}`;
                  window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
                  setIsOpen(false);
                }}
                className="w-full gap-2 bg-green-500 text-white p-4 rounded-lg hover:bg-green-600 transition-colors flex items-center space-x-3"
              >
                <FaWhatsapp className="h-6 w-6 text-white" />
                Share on Whatsapp
              </button>
              
              <button 
                onClick={() => {
                  const target = shareData.ogUrl || shareData.url;
                  const fbUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(target)}`;
                  window.open(fbUrl, '_blank', 'width=600,height=500,scrollbars=yes,resizable=yes');
                  setIsOpen(false);
                }}
                className="w-full gap-2 bg-blue-500 text-white p-4 rounded-lg hover:bg-blue-600 transition-colors flex items-center space-x-3"
              >
                <FaFacebook className="h-6 w-6 text-white" />
                Share on Facebook
              </button>
              
              <button 
                onClick={() => {
                  const tweetText = `🍽️ ${shareData.title}\n\n${shareData.description.substring(0, 180)}...`;
                  const target = shareData.ogUrl || shareData.url;
                  // X (formerly Twitter)
                  const xUrl = `https://x.com/intent/post?text=${encodeURIComponent(tweetText)}&url=${encodeURIComponent(target)}&hashtags=recipe,cooking,food`;
                  window.open(xUrl, '_blank', 'width=600,height=400,scrollbars=yes,resizable=yes');
                  setIsOpen(false);
                }}
                className="w-full gap-2 bg-[#1da1f2] text-white p-4 rounded-lg hover:bg-[#0d8ddb] transition-colors flex items-center space-x-3"
              >
                <FaXTwitter className="h-6 w-6 text-white" />
                Share on X
              </button>
              
              <button 
                onClick={() => {
navigator.clipboard.writeText(shareData.url);
                  show('Link copied to clipboard', 'success');
                  setIsOpen(false);
                }}
                className="w-full bg-gray-500 text-white p-4 rounded-lg text-left"
              >
                🔗 Copy Link
              </button>
            </div>
            
            <button 
              onClick={() => setIsOpen(false)}
              className="mt-6 w-full bg-gray-200 text-gray-800 p-2 rounded-lg"
            >
              Close
            </button>
            
            <div className="mt-4 p-3 bg-gray-50 rounded-lg">
              <h4 className="font-semibold text-sm text-gray-900 mb-2">Recipe Preview:</h4>
              <div className="flex space-x-3">
                {shareData.image && (
                  <img
                    src={shareData.image}
                    alt={shareData.title}
                    className="w-16 h-16 rounded-lg object-cover"
                  />
                )}
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-sm text-gray-900 truncate">
                    {shareData.title}
                  </div>
                  <div className="text-xs text-gray-500 line-clamp-2 mt-1">
                    {shareData.description.substring(0, 100)}...
                  </div>
                </div>
              </div>
              <div className="mt-3 text-xs text-gray-500">
                💡 <strong>Note:</strong> Link previews with images will appear automatically when shared!
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
