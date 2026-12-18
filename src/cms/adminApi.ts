import { httpsCallable } from 'firebase/functions';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { getFirebaseFunctions, getFirebaseStorage, isFirebaseEnabled } from '../../firebaseConfig';
import { getSeedPayload } from './defaults';
import { isLocalDemoMode, localCmsApi } from './localAdapter';
import {
  CmsAdminError,
  type AdminEntry,
  type AdminRevision,
  type CmsAdminApi,
  type RebuildResult,
  type SaveEntryInput,
  type SeedResult,
} from './types';

function normalizeCallableError(error: unknown): CmsAdminError {
  const err = error as { code?: string; message?: string; details?: unknown };
  const code = err?.code || '';
  let message = err?.message || 'The request failed.';
  if (code === 'functions/unauthenticated') {
    message = 'Your session has expired. Please sign in again.';
  } else if (code === 'functions/permission-denied') {
    message = 'Your account does not have admin access.';
  }
  // Firebase prefixes callable messages with the HttpsError code in some SDK versions.
  message = message.replace(/^functions\/[a-z-]+:\s*/i, '').replace(/^\w+\/[a-z-]+:\s*/i, '');
  return new CmsAdminError(message, err?.details);
}

async function callCms<T>(name: string, data: unknown): Promise<T> {
  const functions = getFirebaseFunctions();
  if (!functions) {
    throw new CmsAdminError('Firebase Cloud Functions are not configured.');
  }
  try {
    const callable = httpsCallable(functions, name);
    const result = await callable(data);
    const payload = result.data as { data?: T } | T;
    if (payload && typeof payload === 'object' && 'data' in (payload as Record<string, unknown>)) {
      return (payload as { data: T }).data;
    }
    return payload as T;
  } catch (error) {
    throw normalizeCallableError(error);
  }
}

function safeFileName(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]+/g, '-').replace(/-+/g, '-').slice(0, 120) || 'upload';
}

export const cloudCmsApi: CmsAdminApi = {
  mode: 'cloud',

  listEntries(collection: string): Promise<AdminEntry[]> {
    return callCms<AdminEntry[]>('cmsListEntries', { collection });
  },

  getEntry(collection: string, id: string): Promise<{ entry: AdminEntry; revisions: AdminRevision[] }> {
    return callCms<{ entry: AdminEntry; revisions: AdminRevision[] }>('cmsGetEntry', { collection, id });
  },

  saveEntry(input: SaveEntryInput): Promise<AdminEntry> {
    return callCms<AdminEntry>('cmsSaveEntry', input);
  },

  publishEntry(collection: string, id: string, publishAt?: string | null): Promise<AdminEntry> {
    return callCms<AdminEntry>('cmsPublishEntry', { collection, id, publishAt: publishAt || null });
  },

  unpublishEntry(collection: string, id: string): Promise<AdminEntry> {
    return callCms<AdminEntry>('cmsUnpublishEntry', { collection, id });
  },

  async deleteEntry(collection: string, id: string): Promise<void> {
    await callCms<{ id: string; collection: string }>('cmsDeleteEntry', { collection, id });
  },

  restoreRevision(collection: string, id: string, revisionId: string): Promise<AdminEntry> {
    return callCms<AdminEntry>('cmsRestoreRevision', { collection, id, revisionId });
  },

  rebuild(collection?: string): Promise<RebuildResult> {
    return callCms<RebuildResult>('cmsRebuild', collection ? { collection } : {});
  },

  seedDefaults(force = false): Promise<SeedResult> {
    return callCms<SeedResult>('cmsSeedDefaults', { entries: getSeedPayload(), force });
  },

  async uploadMedia(file: File): Promise<{ url: string; path: string }> {
    const storage = getFirebaseStorage();
    if (!storage) {
      throw new CmsAdminError('Firebase Storage is not configured.');
    }
    const path = `cms-media/${Date.now()}-${safeFileName(file.name)}`;
    try {
      const storageRef = ref(storage, path);
      await uploadBytes(storageRef, file, { contentType: file.type || 'application/octet-stream' });
      const url = await getDownloadURL(storageRef);
      return { url, path };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Upload failed.';
      throw new CmsAdminError(`Upload failed: ${message}`);
    }
  },
};

/** Chooses the live Cloud Functions adapter or the browser-local demo adapter. */
export function getCmsAdminApi(): CmsAdminApi {
  if (!isFirebaseEnabled() || isLocalDemoMode()) {
    return localCmsApi;
  }
  return cloudCmsApi;
}

export function isCmsLocalMode(): boolean {
  return !isFirebaseEnabled() || isLocalDemoMode();
}
