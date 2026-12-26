// Files about a home in a building: the document a resident sends to prove they
// live there, and the photo a field agent takes. They are private: only the
// person who sent them and the reviewer of the area can open them (migration
// 20270105120000), through a link that lasts a few minutes.
import { supabase } from '@/integrations/supabase/client';

const BUCKET = 'home-documents';
const TYPES = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];
export const HOME_FILE_ACCEPT = TYPES.join(',');
export const HOME_PHOTO_ACCEPT = TYPES.filter((type) => type.startsWith('image/')).join(',');

/** A PDF or a photo of at most 10 MB, as the storage requires */
export const homeFileAllowed = (file: File) => TYPES.includes(file.type) && file.size <= 10 * 1024 * 1024;

/** Stores a file in the person's own folder of a private bucket and returns its path */
export const uploadPrivateFile = async (bucket: string, userId: string, name: string, file: File): Promise<string> => {
  const ext = file.type === 'application/pdf' ? 'pdf' : file.type.replace('image/', '').replace('jpeg', 'jpg');
  const path = `${userId}/${name}-${Date.now()}.${ext}`;
  const { error } = await supabase.storage.from(bucket).upload(path, file);
  if (error) throw error;
  return path;
};

/** Opens a file in a new tab. The tab opens before the link is ready, or the browser would block it */
export const openPrivateFile = async (bucket: string, path: string) => {
  const tab = window.open('', '_blank');
  if (tab) tab.opener = null;
  const { data, error } = await supabase.storage.from(bucket).createSignedUrl(path, 300);
  if (error || !data?.signedUrl) {
    tab?.close();
    throw error ?? new Error('No link for the file');
  }
  if (tab) tab.location.href = data.signedUrl;
  else window.location.href = data.signedUrl;
};

export const uploadHomeFile = (userId: string, name: string, file: File) => uploadPrivateFile(BUCKET, userId, name, file);
export const openHomeFile = (path: string) => openPrivateFile(BUCKET, path);
