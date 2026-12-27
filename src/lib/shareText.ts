// Shares a short text: the share sheet on phones, a copy everywhere else.

const copyText = async (text: string): Promise<boolean> => {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Some browsers and app views refuse the clipboard but still allow this older way
    const box = document.createElement('textarea');
    box.value = text;
    box.style.position = 'fixed';
    box.style.opacity = '0';
    document.body.append(box);
    box.select();
    try {
      return document.execCommand('copy');
    } catch {
      return false;
    } finally {
      box.remove();
    }
  }
};

/** What happened, so that the button can always say something. "closed" = the person closed the share sheet. */
export const shareText = async (title: string, text: string): Promise<'shared' | 'closed' | 'copied' | 'failed'> => {
  // On computers the share window is often missing or does not open, so the text is copied instead
  if (typeof navigator.share === 'function' && window.matchMedia('(pointer: coarse)').matches) {
    try {
      await navigator.share({ title, text });
      return 'shared';
    } catch (error) {
      if ((error as Error)?.name === 'AbortError') return 'closed';
    }
  }
  return (await copyText(text)) ? 'copied' : 'failed';
};
