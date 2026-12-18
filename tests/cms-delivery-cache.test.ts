import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import {
  CMS_CACHE_PREFIX,
  clearCmsCache,
  readCachedSnapshot,
  writeCachedSnapshot,
  type StorageLike,
} from '../src/cms/cache';
import { getDefaultCollectionItems, getDefaultSingletonValues } from '../src/cms/defaults';
import { localCmsApi, setLocalDemoMode, readLocalPublishedItems } from '../src/cms/localAdapter';

class MemoryStorage implements StorageLike {
  private data = new Map<string, string>();

  get length(): number {
    return this.data.size;
  }

  key(index: number): string | null {
    return Array.from(this.data.keys())[index] ?? null;
  }

  getItem(key: string): string | null {
    return this.data.has(key) ? (this.data.get(key) as string) : null;
  }

  setItem(key: string, value: string): void {
    this.data.set(key, String(value));
  }

  removeItem(key: string): void {
    this.data.delete(key);
  }

  clear(): void {
    this.data.clear();
  }
}

describe('CMS delivery cache', () => {
  let storage: MemoryStorage;

  beforeEach(() => {
    storage = new MemoryStorage();
  });

  it('writes and reads a versioned snapshot', () => {
    const snapshot = {
      version: 7,
      updatedAt: '2026-12-18T00:00:00.000Z',
      items: [
        { id: 'pillar-1', values: { title: 'Financial Integrity' } },
        { id: 'pillar-2', slug: 'tax', values: { title: 'Tax' } },
      ],
    };
    expect(writeCachedSnapshot('pillars', snapshot, storage)).toBe(true);
    expect(storage.getItem(`${CMS_CACHE_PREFIX}pillars`)).toBeTruthy();
    expect(readCachedSnapshot('pillars', storage)).toEqual(snapshot);
  });

  it('returns null for missing, corrupt or malformed snapshots', () => {
    expect(readCachedSnapshot('pillars', storage)).toBeNull();
    storage.setItem(`${CMS_CACHE_PREFIX}pillars`, '{not json');
    expect(readCachedSnapshot('pillars', storage)).toBeNull();
    storage.setItem(`${CMS_CACHE_PREFIX}pillars`, JSON.stringify({ items: 'nope' }));
    expect(readCachedSnapshot('pillars', storage)).toBeNull();
    storage.setItem(`${CMS_CACHE_PREFIX}pillars`, JSON.stringify({ items: [{ id: 1, values: {} }] }));
    expect(readCachedSnapshot('pillars', storage)).toBeNull();
    storage.setItem(`${CMS_CACHE_PREFIX}pillars`, JSON.stringify({ items: [{ id: 'a', values: [] }] }));
    expect(readCachedSnapshot('pillars', storage)).toBeNull();
  });

  it('never throws without storage or when storage quota fails', () => {
    expect(readCachedSnapshot('pillars', null)).toBeNull();
    expect(writeCachedSnapshot('pillars', { version: 1, updatedAt: null, items: [] }, null)).toBe(false);
    const failing: StorageLike = {
      length: 0,
      key: () => null,
      getItem: () => null,
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
      removeItem: () => undefined,
    };
    expect(
      writeCachedSnapshot('pillars', { version: 1, updatedAt: null, items: [] }, failing)
    ).toBe(false);
    expect(() => clearCmsCache(failing)).not.toThrow();
  });

  it('clears only CMS cache keys', () => {
    storage.setItem('unrelated', 'keep');
    storage.setItem(`${CMS_CACHE_PREFIX}pillars`, JSON.stringify({ version: 1, items: [] }));
    storage.setItem(`${CMS_CACHE_PREFIX}faqs`, JSON.stringify({ version: 2, items: [] }));
    clearCmsCache(storage);
    expect(storage.getItem('unrelated')).toBe('keep');
    expect(storage.getItem(`${CMS_CACHE_PREFIX}pillars`)).toBeNull();
    expect(storage.getItem(`${CMS_CACHE_PREFIX}faqs`)).toBeNull();
  });
});

describe('CMS defaults fallback', () => {
  it('returns bundled defaults for collections and singletons', () => {
    const pillars = getDefaultCollectionItems('pillars');
    expect(pillars.length).toBeGreaterThan(0);
    expect(pillars[0].values).toHaveProperty('title');
    expect(pillars[0].values).toHaveProperty('iconName');

    const settings = getDefaultSingletonValues('siteSettings');
    expect(settings).toHaveProperty('brandName', 'Integrated Wellth Solutions');
    expect(settings).toHaveProperty('hero');
    expect(settings).toHaveProperty('navLinks');
  });

  it('returns fresh copies so callers cannot mutate bundled defaults', () => {
    const first = getDefaultCollectionItems('pillars');
    (first[0].values as Record<string, unknown>).title = 'Mutated';
    const second = getDefaultCollectionItems('pillars');
    expect(second[0].values.title).not.toBe('Mutated');
  });
});

describe('CMS local demo adapter', () => {
  const originalWindow = (globalThis as { window?: unknown }).window;
  let storage: MemoryStorage;

  beforeEach(() => {
    storage = new MemoryStorage();
    (globalThis as { window?: unknown }).window = { localStorage: storage };
  });

  afterEach(() => {
    if (originalWindow === undefined) {
      delete (globalThis as { window?: unknown }).window;
    } else {
      (globalThis as { window?: unknown }).window = originalWindow;
    }
  });

  it('seeds, publishes, schedules, unpublishes and restores entries locally', async () => {
    setLocalDemoMode(true);
    expect(storage.getItem('iws_cms_demo_mode')).toBe('1');

    const seed = await localCmsApi.seedDefaults();
    expect(seed.created).toBeGreaterThan(20);
    expect(seed.collections).toContain('siteSettings');
    expect(seed.collections).toContain('pillars');

    const pillars = await localCmsApi.listEntries('pillars');
    expect(pillars.length).toBe(3);
    expect(readLocalPublishedItems('pillars').length).toBe(3);

    const created = await localCmsApi.saveEntry({
      collection: 'pillars',
      action: 'draft',
      values: {
        title: 'Draft Pillar',
        description: 'Work in progress.',
        iconName: 'Target',
        order: 9,
      },
    });
    expect(created.status).toBe('draft');
    expect(readLocalPublishedItems('pillars').some((item) => item.id === created.id)).toBe(false);

    const published = await localCmsApi.publishEntry('pillars', created.id);
    expect(published.status).toBe('published');
    expect(readLocalPublishedItems('pillars').some((item) => item.id === created.id)).toBe(true);

    const future = new Date(Date.now() + 60 * 60 * 1000).toISOString();
    const scheduled = await localCmsApi.publishEntry('pillars', created.id, future);
    expect(scheduled.status).toBe('scheduled');
    expect(readLocalPublishedItems('pillars').some((item) => item.id === created.id)).toBe(false);

    const unpublished = await localCmsApi.unpublishEntry('pillars', created.id);
    expect(unpublished.status).toBe('draft');

    const detail = await localCmsApi.getEntry('pillars', created.id);
    expect(detail.revisions.length).toBeGreaterThanOrEqual(4);
    const draftRevision = detail.revisions.find((rev) => rev.action === 'draft');
    expect(draftRevision).toBeTruthy();
    if (!draftRevision) throw new Error('Expected a draft revision');

    const restored = await localCmsApi.restoreRevision('pillars', created.id, draftRevision.id);
    expect(restored.values.title).toBe('Draft Pillar');
    expect(restored.status).toBe('draft');

    await localCmsApi.deleteEntry('pillars', created.id);
    await expect(localCmsApi.getEntry('pillars', created.id)).rejects.toThrow('Entry not found');
  });

  it('rejects invalid values, duplicate slugs and unknown entries', async () => {
    setLocalDemoMode(true);
    await localCmsApi.seedDefaults();

    await expect(
      localCmsApi.saveEntry({
        collection: 'pillars',
        action: 'draft',
        values: { title: 'Missing fields' },
      })
    ).rejects.toMatchObject({ name: 'CmsAdminError' });

    const existing = (await localCmsApi.listEntries('blogPosts'))[0];
    await expect(
      localCmsApi.saveEntry({
        collection: 'blogPosts',
        action: 'draft',
        values: { ...existing.values, title: 'Duplicate Slug Post' },
      })
    ).rejects.toThrow(/already used/);

    await expect(localCmsApi.getEntry('pillars', 'does-not-exist')).rejects.toThrow('Entry not found');
    await expect(localCmsApi.listEntries('unknownCollection')).rejects.toThrow('Unknown collection');
  });
});
