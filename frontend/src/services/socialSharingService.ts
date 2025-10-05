export interface ShareData {
  title: string;
  description: string;
  url: string;
  image?: string;
}

export const shareToWhatsApp = ({ title, description, url }: ShareData) => {
  const text = `${title}\n\n${description}\n\n${url}`;
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(text)}`;
  window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
};

export const shareToFacebook = ({ title, description, url }: ShareData) => {
  const facebookUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}&quote=${encodeURIComponent(`${title} - ${description}`)}`;
  window.open(facebookUrl, '_blank', 'noopener,noreferrer,width=600,height=400');
};

export const shareToTwitter = ({ title, description, url }: ShareData) => {
  const text = `${title} - ${description}`;
  const twitterUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`;
  window.open(twitterUrl, '_blank', 'noopener,noreferrer,width=600,height=400');
};

export const shareNative = async ({ title, description, url, image }: ShareData) => {
  try {
    if (navigator.share) {
      const shareData: any = { title, text: description, url };
      
      // Try to include image if supported
      if (image && navigator.canShare) {
        try {
          const response = await fetch(image);
          const blob = await response.blob();
          const file = new File([blob], 'recipe-image.jpg', { type: blob.type });
          
          if (navigator.canShare({ files: [file] })) {
            shareData.files = [file];
          }
        } catch (e) {
          // Continue without image
          console.warn('Could not include image in share:', e);
        }
      }
      
      await navigator.share(shareData);
      return { success: true };
    }
    throw new Error('Native sharing not supported');
  } catch (error: any) {
    if (error.name === 'AbortError') {
      return { success: false, message: 'Share cancelled' };
    }
    throw error;
  }
};

export const copyToClipboard = async (url: string) => {
  try {
    await navigator.clipboard.writeText(url);
    return { success: true, message: 'Link copied to clipboard' };
  } catch {
    return { success: false, message: 'Unable to copy link' };
  }
};

export async function shareContent({ title, text, url }: { title?: string; text?: string; url: string }) {
  try {
    if (navigator.share) {
      await navigator.share({ title, text, url });
      return { success: true };
    }
  } catch (e) {
    // fall through to clipboard
  }
  try {
    await navigator.clipboard.writeText(url);
    return { success: true, message: 'Link copied to clipboard' };
  } catch {
    return { success: false, message: 'Unable to share. Copy the link manually.' };
  }
}
