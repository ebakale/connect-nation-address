// Files sent with an address request. The photo of the building is public, like
// the address. The ownership document, or the paper that lets someone act for an
// organisation, is private: only the person who sent it and the reviewer of the
// area can open it (migration 20270106120000).
import { supabase } from '@/integrations/supabase/client';
import { HOME_FILE_ACCEPT, HOME_PHOTO_ACCEPT, homeFileAllowed, openPrivateFile, uploadPrivateFile } from '@/lib/homeFiles';

const BUCKET = 'ownership-documents';
const PHOTOS = 'address-photos';

export const DOCUMENT_ACCEPT = HOME_FILE_ACCEPT;
export const PHOTO_ACCEPT = HOME_PHOTO_ACCEPT;
export const documentAllowed = homeFileAllowed;
/** A photo of at most 5 MB */
export const photoAllowed = (file: File) => file.type.startsWith('image/') && file.size <= 5 * 1024 * 1024;

export const uploadOwnershipDocument = (userId: string, file: File) => uploadPrivateFile(BUCKET, userId, 'proof', file);
export const openOwnershipDocument = (path: string) => openPrivateFile(BUCKET, path);

/** Stores the photo and returns its public address */
export const uploadAddressPhoto = async (userId: string, file: File): Promise<string> => {
  const path = `${userId}/${Date.now()}.${file.name.split('.').pop()}`;
  const { error } = await supabase.storage.from(PHOTOS).upload(path, file);
  if (error) throw error;
  return supabase.storage.from(PHOTOS).getPublicUrl(path).data.publicUrl;
};
