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