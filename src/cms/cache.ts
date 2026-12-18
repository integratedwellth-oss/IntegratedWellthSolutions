import type { CmsPublicItem } from '../../functions/src/cms/schema';

export interface StorageLike {
  readonly length: number;
  key(index: number): string | null;
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export const CMS_CACHE_PREFIX = 'iws_cms_cache_v1:';

export interface CachedSnapshot {
  version: number;
  updatedAt: string | null;
  items: CmsPublicItem[];
}

function isPublicItem(value: unknown): value is CmsPublicItem {
  if (typeof value !== 'object' || value === null) return false;
  const item = value as Record<string, unknown>;
  return (
    typeof item.id === 'string' &&
    typeof item.values === 'object' &&
    item.values !== null &&
    !Array.isArray(item.values)
  );
}

/** Reads a cached delivery snapshot. Returns null on miss or corrupt data. */
export function readCachedSnapshot(
  collectionId: string,
  storage: StorageLike | null | undefined
): CachedSnapshot | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(CMS_CACHE_PREFIX + collectionId);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    if (typeof parsed !== 'object' || parsed === null) return null;
    const data = parsed as Record<string, unknown>;
    if (!Array.isArray(data.items) || !data.items.every(isPublicItem)) return null;
    return {
      version: Number(data.version || 0),
      updatedAt: typeof data.updatedAt === 'string' ? data.updatedAt : null,
      items: data.items as CmsPublicItem[],
    };
  } catch {
    return null;
  }
}

/** Writes a delivery snapshot to cache. Never throws (quota / private mode safe). */
export function writeCachedSnapshot(
  collectionId: string,
  snapshot: CachedSnapshot,
  storage: StorageLike | null | undefined
): boolean {
  if (!storage) return false;
  try {
    storage.setItem(CMS_CACHE_PREFIX + collectionId, JSON.stringify(snapshot));
    return true;
  } catch {
    return false;
  }
}

export function clearCmsCache(storage: StorageLike | null | undefined): void {
  if (!storage) return;
  try {
    const keys: string[] = [];
    for (let i = 0; i < storage.length; i += 1) {
      const key = storage.key?.(i);
      if (key && key.startsWith(CMS_CACHE_PREFIX)) keys.push(key);
    }
    keys.forEach((key) => storage.removeItem(key));
  } catch {
    /* ignore */
  }
}
