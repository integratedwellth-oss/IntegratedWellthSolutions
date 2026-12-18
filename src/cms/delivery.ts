import { doc, getDoc } from 'firebase/firestore';
import { getFirebaseDb, isFirebaseEnabled } from '../../firebaseConfig';
import { CMS_COLLECTIONS } from '../../functions/src/cms/schema';
import type { CmsPublicItem, CmsValues } from '../../functions/src/cms/schema';
import { readCachedSnapshot, writeCachedSnapshot } from './cache';
import { getDefaultCollectionItems } from './defaults';
import { isLocalDemoMode, readLocalPublishedItems } from './localAdapter';
import type { CmsAdminApi } from './types';

export type ContentSource = 'defaults' | 'cache' | 'live' | 'local-demo';

export interface LoadedCollection {
  items: CmsPublicItem[];
  version: number;
  source: ContentSource;
  updatedAt: string | null;
}

function browserStorage(): Storage | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

function defaultsResult(collectionId: string): LoadedCollection {
  return {
    items: getDefaultCollectionItems(collectionId),
    version: 0,
    source: 'defaults',
    updatedAt: null,
  };
}

/** Synchronous first-paint content: cached snapshot if present, else bundled defaults. */
export function getInitialCollection(collectionId: string): LoadedCollection {
  const storage = browserStorage();
  if (isLocalDemoMode() || !isFirebaseEnabled()) {
    const storage2 = storage;
    const local = readLocalCachedSnapshot(collectionId, storage2);
    if (local) return local;
  }
  const cached = readCachedSnapshot(collectionId, storage);
  if (cached && cached.items.length > 0) {
    return {
      items: cached.items,
      version: cached.version,
      source: 'cache',
      updatedAt: cached.updatedAt,
    };
  }
  return defaultsResult(collectionId);
}

function readLocalCachedSnapshot(collectionId: string, storage: Storage | null): LoadedCollection | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem('iws_cms_local_v1');
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { entries?: Record<string, unknown> };
    if (!parsed?.entries) return null;
    const hasCollection = Object.values(parsed.entries).some(
      (entry) => (entry as { collection?: string })?.collection === collectionId
    );
    if (!hasCollection) return null;
    return {
      items: readLocalPublishedItems(collectionId),
      version: 1,
      source: 'local-demo',
      updatedAt: null,
    };
  } catch {
    return null;
  }
}

/** Raw snapshot shape stored in Firestore `cms_public/{collection}`. */
interface FirestoreSnapshot {
  version?: number;
  updatedAt?: { toDate?: () => Date } | string | null;
  items?: CmsPublicItem[];
}

function snapshotUpdatedAt(value: FirestoreSnapshot['updatedAt']): string | null {
  if (!value) return null;
  if (typeof value === 'string') return value;
  if (typeof value.toDate === 'function') return value.toDate().toISOString();
  return null;
}

/**
 * Loads one collection from the live CMS (cms_public snapshot).
 *
 * Resolution order:
 *   1. Demo mode → local demo entries (if the collection was seeded/edited locally) → defaults
 *   2. Firebase → cms_public snapshot (if the doc exists) → cache → defaults
 * Any failure (offline, rules, timeout) falls back gracefully so the site never breaks.
 */
export async function loadPublicCollection(collectionId: string): Promise<LoadedCollection> {
  const storage = browserStorage();

  if (isLocalDemoMode() || !isFirebaseEnabled()) {
    const local = readLocalCachedSnapshot(collectionId, storage);
    return local || defaultsResult(collectionId);
  }

  const db = getFirebaseDb();
  if (!db) return getInitialCollection(collectionId);

  try {
    const snap = await getDoc(doc(db, 'cms_public', collectionId));
    if (snap.exists()) {
      const data = snap.data() as FirestoreSnapshot;
      const items = Array.isArray(data.items) ? data.items : [];
      const version = Number(data.version || 0);
      const updatedAt = snapshotUpdatedAt(data.updatedAt);
      writeCachedSnapshot(collectionId, { version, updatedAt, items }, storage);
      return { items, version, source: 'live', updatedAt };
    }
    // No snapshot yet (CMS not seeded): keep cache/defaults.
    return getInitialCollection(collectionId);
  } catch (error) {
    console.warn(`[cms] Could not load "${collectionId}" from Firebase; using cached/default content.`, error);
    return getInitialCollection(collectionId);
  }
}

/** Loads every CMS collection in parallel. Never rejects. */
export async function loadAllPublicContent(): Promise<Record<string, LoadedCollection>> {
  const results: Record<string, LoadedCollection> = {};
  const collections = CMS_COLLECTIONS.map((c) => c.id);
  const settled = await Promise.all(
    collections.map(async (id) => {
      try {
        return [id, await loadPublicCollection(id)] as const;
      } catch {
        return [id, getInitialCollection(id)] as const;
      }
    })
  );
  for (const [id, loaded] of settled) {
    results[id] = loaded;
  }
  return results;
}

/** Extracts typed values from a collection's delivery items. */
export function valuesOf<T extends CmsValues = CmsValues>(items: CmsPublicItem[]): T[] {
  return items.map((item) => item.values as T);
}

/** Finds a page meta entry by slug (falls back to default pages). */
export function findPageMeta(slug: string, items: CmsPublicItem[]): CmsValues | null {
  const match = items.find(
    (item) => item.id === slug || item.slug === slug || item.values.slug === slug
  );
  return match ? match.values : null;
}

/** Admin helper: force a live snapshot refresh (used after local edits in demo mode). */
export function reloadPageForCollection(collectionId: string): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent('iws:cms-updated', { detail: { collection: collectionId } })
  );
}

export type { CmsAdminApi };
