import {
  getCollectionDef,
  isCmsCollection,
  validateCmsValues,
  type CmsPublicItem,
  type CmsStatus,
  type CmsValues,
} from '../../functions/src/cms/schema';
import { getSeedPayload } from './defaults';
import {
  CmsAdminError,
  type AdminEntry,
  type AdminRevision,
  type CmsAdminApi,
  type RebuildResult,
  type SaveEntryInput,
  type SeedResult,
} from './types';

const LOCAL_KEY = 'iws_cms_local_v1';
const DEMO_FLAG_KEY = 'iws_cms_demo_mode';
const REVISION_LIMIT = 20;

interface LocalStore {
  entries: Record<string, AdminEntry>;
  revisions: Record<string, AdminRevision[]>;
}

function getStorage(): Storage | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

function emptyStore(): LocalStore {
  return { entries: {}, revisions: {} };
}

function readStore(): LocalStore {
  const storage = getStorage();
  if (!storage) return emptyStore();
  try {
    const raw = storage.getItem(LOCAL_KEY);
    if (!raw) return emptyStore();
    const parsed = JSON.parse(raw) as Partial<LocalStore>;
    if (!parsed || typeof parsed !== 'object' || !parsed.entries) return emptyStore();
    return {
      entries: parsed.entries || {},
      revisions: parsed.revisions || {},
    };
  } catch {
    return emptyStore();
  }
}

function writeStore(store: LocalStore): void {
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.setItem(LOCAL_KEY, JSON.stringify(store));
  } catch (error) {
    throw new CmsAdminError(
      'Local demo storage is full. Clear the demo data or use the live CMS for large media.'
    );
  }
}

function nowIso(): string {
  return new Date().toISOString();
}

function makeId(): string {
  return `local-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function validateOrThrow(collection: string, values: unknown): CmsValues {
  const result = validateCmsValues(collection, values);
  if (!result.ok) {
    throw new CmsAdminError('Some fields need attention.', result.errors);
  }
  return result.values;
}

function assertCollection(collection: string): void {
  if (!isCmsCollection(collection)) {
    throw new CmsAdminError(`Unknown collection "${collection}".`);
  }
}

function assertUniqueSlug(store: LocalStore, collection: string, values: CmsValues, excludeId?: string): void {
  const def = getCollectionDef(collection);
  if (!def?.slugField) return;
  const slug = values[def.slugField];
  if (typeof slug !== 'string' || !slug) return;
  for (const entry of Object.values(store.entries)) {
    if (entry.collection !== collection || entry.id === excludeId) continue;
    if (entry.values[def.slugField] === slug) {
      throw new CmsAdminError(
        `The slug "${slug}" is already used by another ${def.singular.toLowerCase()}.`
      );
    }
  }
}

function addRevision(store: LocalStore, entry: AdminEntry, action: string): void {
  const list = store.revisions[entry.id] || [];
  const revision: AdminRevision = {
    id: makeId(),
    entryId: entry.id,
    collection: entry.collection,
    action,
    status: entry.status,
    values: entry.values,
    savedAt: nowIso(),
    savedBy: 'local-demo',
    version: entry.version,
  };
  list.unshift(revision);
  store.revisions[entry.id] = list.slice(0, REVISION_LIMIT);
}

export function isLocalDemoMode(): boolean {
  try {
    if (typeof window !== 'undefined' && window.localStorage.getItem(DEMO_FLAG_KEY) === '1') {
      return true;
    }
  } catch {
    /* ignore */
  }
  return false;
}

export function setLocalDemoMode(enabled: boolean): void {
  try {
    if (enabled) window.localStorage.setItem(DEMO_FLAG_KEY, '1');
    else window.localStorage.removeItem(DEMO_FLAG_KEY);
  } catch {
    /* ignore */
  }
}

function isDue(entry: AdminEntry, now = Date.now()): boolean {
  if (entry.status === 'published') return true;
  if (entry.status === 'scheduled' && entry.publishAt) {
    return new Date(entry.publishAt).getTime() <= now;
  }
  return false;
}

/** Published items for the delivery client (demo mode). */
export function readLocalPublishedItems(collectionId: string): CmsPublicItem[] {
  const store = readStore();
  const def = getCollectionDef(collectionId);
  const items: CmsPublicItem[] = [];
  for (const entry of Object.values(store.entries)) {
    if (entry.collection !== collectionId || !isDue(entry)) continue;
    const item: CmsPublicItem = {
      id: entry.id,
      values: entry.values,
      publishedAt: entry.publishedAt || entry.updatedAt,
      updatedAt: entry.updatedAt,
    };
    if (def?.slugField) {
      const slug = entry.values[def.slugField];
      if (typeof slug === 'string') item.slug = slug;
    }
    items.push(item);
  }
  items.sort((a, b) => {
    const ao = typeof a.values.order === 'number' ? (a.values.order as number) : Number.MAX_SAFE_INTEGER;
    const bo = typeof b.values.order === 'number' ? (b.values.order as number) : Number.MAX_SAFE_INTEGER;
    if (ao !== bo) return ao - bo;
    if (collectionId === 'blogPosts') {
      return String(b.values.publishedDate || '').localeCompare(String(a.values.publishedDate || ''));
    }
    return a.id.localeCompare(b.id);
  });
  return items;
}

export function localCollectionCounts(): Record<string, { published: number; draft: number; scheduled: number; total: number }> {
  const store = readStore();
  const counts: Record<string, { published: number; draft: number; scheduled: number; total: number }> = {};
  for (const entry of Object.values(store.entries)) {
    const bucket = counts[entry.collection] || { published: 0, draft: 0, scheduled: 0, total: 0 };
    bucket.total += 1;
    if (entry.status === 'published') bucket.published += 1;
    else if (entry.status === 'scheduled') bucket.scheduled += 1;
    else bucket.draft += 1;
    counts[entry.collection] = bucket;
  }
  return counts;
}

/** Reads and shrinks an image on a canvas so demo-mode uploads fit in localStorage. */
async function compressImageToDataUrl(file: File): Promise<string> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new CmsAdminError('Could not read the selected image.'));
      img.src = objectUrl;
    });
    const maxSize = 900;
    const scale = Math.min(1, maxSize / Math.max(image.width, image.height));
    const width = Math.max(1, Math.round(image.width * scale));
    const height = Math.max(1, Math.round(image.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new CmsAdminError('Your browser cannot process images for demo uploads.');
    ctx.drawImage(image, 0, 0, width, height);

    const render = (quality: number) => canvas.toDataURL('image/jpeg', quality);
    let quality = 0.82;
    let dataUrl = render(quality);
    while (dataUrl.length > 360000 && quality > 0.32) {
      quality -= 0.12;
      dataUrl = render(quality);
    }
    return dataUrl;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function clearLocalCmsData(): void {
  const storage = getStorage();
  if (!storage) return;
  storage.removeItem(LOCAL_KEY);
}

export const localCmsApi: CmsAdminApi = {
  mode: 'local',

  async listEntries(collection: string): Promise<AdminEntry[]> {
    assertCollection(collection);
    const store = readStore();
    return Object.values(store.entries)
      .filter((entry) => entry.collection === collection)
      .sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')));
  },

  async getEntry(collection: string, id: string) {
    assertCollection(collection);
    const store = readStore();
    const entry = store.entries[id];
    if (!entry || entry.collection !== collection) {
      throw new CmsAdminError('Entry not found.');
    }
    return { entry, revisions: store.revisions[id] || [] };
  },

  async saveEntry(input: SaveEntryInput): Promise<AdminEntry> {
    const { collection, action } = input;
    assertCollection(collection);
    const def = getCollectionDef(collection)!;
    const values = validateOrThrow(collection, input.values);
    const store = readStore();
    const id = def.singleton ? 'site' : input.id || makeId();
    const existing = store.entries[id];
    if (input.id && !existing) throw new CmsAdminError('Entry not found.');
    if (existing && existing.collection !== collection) {
      throw new CmsAdminError('Entry belongs to a different collection.');
    }
    assertUniqueSlug(store, collection, values, existing ? id : undefined);

    let finalStatus: CmsStatus = 'draft';
    let publishAt: string | null = null;
    if (action === 'publish') {
      finalStatus = 'published';
    } else if (action === 'schedule') {
      if (!input.publishAt || Number.isNaN(Date.parse(input.publishAt))) {
        throw new CmsAdminError('Choose a valid publish date and time to schedule.');
      }
      const when = new Date(input.publishAt);
      if (when.getTime() <= Date.now()) {
        finalStatus = 'published';
      } else {
        finalStatus = 'scheduled';
        publishAt = when.toISOString();
      }
    }

    const now = nowIso();
    const entry: AdminEntry = {
      id,
      collection,
      status: finalStatus,
      values,
      createdAt: existing?.createdAt || now,
      updatedAt: now,
      publishedAt: finalStatus === 'published' ? now : null,
      publishAt,
      createdBy: existing?.createdBy || 'local-demo',
      updatedBy: 'local-demo',
      version: (existing?.version || 0) + 1,
    };
    store.entries[id] = entry;
    addRevision(store, entry, action);
    writeStore(store);
    return entry;
  },

  async publishEntry(collection: string, id: string, publishAt?: string | null): Promise<AdminEntry> {
    assertCollection(collection);
    const store = readStore();
    const existing = store.entries[id];
    if (!existing || existing.collection !== collection) throw new CmsAdminError('Entry not found.');
    const values = validateOrThrow(collection, existing.values);
    assertUniqueSlug(store, collection, values, id);
    const when = publishAt ? new Date(publishAt) : null;
    const scheduled = when && !Number.isNaN(when.getTime()) && when.getTime() > Date.now();
    const entry: AdminEntry = {
      ...existing,
      values,
      status: scheduled ? 'scheduled' : 'published',
      publishedAt: scheduled ? null : nowIso(),
      publishAt: scheduled && when ? when.toISOString() : null,
      updatedAt: nowIso(),
      updatedBy: 'local-demo',
      version: existing.version + 1,
    };
    store.entries[id] = entry;
    addRevision(store, entry, scheduled ? 'schedule' : 'publish');
    writeStore(store);
    return entry;
  },

  async unpublishEntry(collection: string, id: string): Promise<AdminEntry> {
    assertCollection(collection);
    const store = readStore();
    const existing = store.entries[id];
    if (!existing || existing.collection !== collection) throw new CmsAdminError('Entry not found.');
    const entry: AdminEntry = {
      ...existing,
      status: 'draft',
      publishedAt: null,
      publishAt: null,
      updatedAt: nowIso(),
      updatedBy: 'local-demo',
      version: existing.version + 1,
    };
    store.entries[id] = entry;
    addRevision(store, entry, 'unpublish');
    writeStore(store);
    return entry;
  },

  async deleteEntry(collection: string, id: string): Promise<void> {
    assertCollection(collection);
    const store = readStore();
    const existing = store.entries[id];
    if (!existing || existing.collection !== collection) throw new CmsAdminError('Entry not found.');
    delete store.entries[id];
    delete store.revisions[id];
    writeStore(store);
  },

  async restoreRevision(collection: string, id: string, revisionId: string): Promise<AdminEntry> {
    assertCollection(collection);
    const store = readStore();
    const existing = store.entries[id];
    if (!existing || existing.collection !== collection) throw new CmsAdminError('Entry not found.');
    const revision = (store.revisions[id] || []).find((rev) => rev.id === revisionId);
    if (!revision) throw new CmsAdminError('Revision not found.');
    const values = validateOrThrow(collection, revision.values);
    assertUniqueSlug(store, collection, values, id);
    const entry: AdminEntry = {
      ...existing,
      values,
      status: 'draft',
      publishedAt: null,
      publishAt: null,
      updatedAt: nowIso(),
      updatedBy: 'local-demo',
      version: existing.version + 1,
    };
    store.entries[id] = entry;
    addRevision(store, entry, `restore:${revisionId}`);
    writeStore(store);
    return entry;
  },

  async rebuild(collection?: string): Promise<RebuildResult> {
    if (collection) assertCollection(collection);
    // Local mode computes delivery items on the fly; return current counts as versions.
    const store = readStore();
    const result: RebuildResult = {};
    const ids = collection ? [collection] : Array.from(new Set(Object.values(store.entries).map((e) => e.collection)));
    for (const id of ids) {
      const count = Object.values(store.entries).filter(
        (entry) => entry.collection === id && isDue(entry)
      ).length;
      result[id] = { version: count, count };
    }
    return result;
  },

  async seedDefaults(force = false): Promise<SeedResult> {
    const store = readStore();
    const payload = getSeedPayload();
    let created = 0;
    let skipped = 0;
    const collections: string[] = [];

    for (const [collection, seeds] of Object.entries(payload)) {
      const existing = Object.values(store.entries).filter((e) => e.collection === collection);
      if (existing.length > 0 && !force) {
        skipped += seeds.length;
        continue;
      }
      const def = getCollectionDef(collection)!;
      for (const seed of seeds) {
        const values = validateOrThrow(collection, seed.values);
        const id = def.singleton ? 'site' : seed.id || makeId();
        const existingEntry = store.entries[id];
        if (existingEntry && !force) {
          skipped += 1;
          continue;
        }
        const status: CmsStatus = seed.status === 'draft' ? 'draft' : 'published';
        const now = nowIso();
        const entry: AdminEntry = {
          id,
          collection,
          status,
          values,
          createdAt: existingEntry?.createdAt || now,
          updatedAt: now,
          publishedAt: status === 'published' ? now : null,
          publishAt: null,
          createdBy: existingEntry?.createdBy || 'local-demo',
          updatedBy: 'local-demo',
          version: (existingEntry?.version || 0) + 1,
        };
        store.entries[id] = entry;
        addRevision(store, entry, existingEntry ? 'seed:overwrite' : 'seed:create');
        created += 1;
      }
      collections.push(collection);
    }

    writeStore(store);
    return { created, skipped, collections };
  },

  async uploadMedia(file: File): Promise<{ url: string; path: string }> {
    if (!file.type.startsWith('image/')) {
      throw new CmsAdminError(
        'Demo mode stores uploads in your browser, so only images can be uploaded locally. Use a hosted image URL or the live CMS for other files.'
      );
    }
    if (file.size > 6 * 1024 * 1024) {
      throw new CmsAdminError(
        'Demo mode stores uploads in your browser, so images are limited to 6 MB. Use a hosted image URL or the live CMS for larger files.'
      );
    }
    const dataUrl = await compressImageToDataUrl(file);
    if (dataUrl.length > 380000) {
      throw new CmsAdminError('That image is too detailed for local browser storage. Try a smaller image or a hosted URL.');
    }
    return { url: dataUrl, path: `local://${file.name}` };
  },
};
