import type { CmsAdminApi, AdminEntry } from '../cms/types';

export type MediaType = 'image' | 'document' | 'video';

export function mediaTypeForFile(file: File): MediaType {
  if (file.type.startsWith('image/')) return 'image';
  if (file.type.startsWith('video/')) return 'video';
  return 'document';
}

export function mediaTitleFromFile(file: File): string {
  const base = file.name
    .replace(/\.[^.]+$/, '')
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return (base || 'Uploaded media').slice(0, 160);
}

/**
 * Uploads a file to Storage (or local demo storage) and registers it in the
 * CMS `media` collection so it appears in the Media Library.
 */
export async function uploadAndRegisterMedia(
  api: CmsAdminApi,
  file: File
): Promise<{ url: string; entry: AdminEntry }> {
  const uploaded = await api.uploadMedia(file);
  const entry = await api.saveEntry({
    collection: 'media',
    values: {
      title: mediaTitleFromFile(file),
      url: uploaded.url,
      alt: '',
      type: mediaTypeForFile(file),
      tags: [],
    },
    action: 'publish',
  });
  return { url: uploaded.url, entry };
}
