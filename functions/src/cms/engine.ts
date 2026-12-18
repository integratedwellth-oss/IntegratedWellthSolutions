/**
 * IWS Headless CMS — Firestore engine.
 *
 * Data model:
 *   cms_entries/{entryId}                      Admin-only source of truth (draft/published/scheduled)
 *   cms_entries/{entryId}/revisions/{revId}    Last 20 saved versions
 *   cms_public/{collection}                    Public delivery snapshot (published items only)
 *   cms_public/_manifest                       Version manifest for cache invalidation
 *
 * Public clients never read cms_entries directly: Firestore rules only allow reading
 * cms_public. Every write goes through an admin-checked Cloud Function which validates
 * the payload against the canonical schema in ./schema.ts and rebuilds the snapshot.
 */
import * as admin from 'firebase-admin';
import {
  CMS_COLLECTIONS,
  getCollectionDef,
  isCmsCollection,
  isValidScheduleTime,
  validateCmsValues,
  type CmsStatus,
  type CmsValues,
  type SeedEntryInput,
} from './schema';

export type { SeedEntryInput } from './schema';

if (!admin.apps.length) {
  admin.initializeApp();
}

const db = admin.firestore();
const FieldValue = admin.firestore.FieldValue;
const Timestamp = admin.firestore.Timestamp;

export const CMS_ENTRIES = 'cms_entries';
export const CMS_PUBLIC = 'cms_public';
export const CMS_MANIFEST_ID = '_manifest';
export const CMS_REVISION_LIMIT = 20;
export const CMS_MAX_BATCH_SEED = 2000;

export interface SerializedEntry {
  id: string;
  collection: string;
  status: CmsStatus;
  values: CmsValues;
  createdAt: string | null;
  updatedAt: string | null;
  publishedAt: string | null;
  publishAt: string | null;
  createdBy: string;
  updatedBy: string;
  version: number;
}

export interface PublicCmsItem {
  id: string;
  slug?: string;
  values: CmsValues;
  publishedAt: string | null;
  updatedAt: string | null;
}

export interface PublicSnapshot {
  collection: string;
  version: number;
  updatedAt: string | null;
  count: number;
  items: PublicCmsItem[];
}

export interface RevisionRecord {
  id: string;
  entryId: string;
  collection: string;
  action: string;
  status: CmsStatus;
  values: CmsValues;
  savedAt: string | null;
  savedBy: string;
  version: number;
}

export class CmsError extends Error {
  code: 'invalid-argument' | 'not-found' | 'failed-precondition' | 'permission-denied' | 'internal';
  details?: unknown;

  constructor(code: CmsError['code'], message: string, details?: unknown) {
    super(message);
    this.name = 'CmsError';
    this.code = code;
    this.details = details;
  }
}

function toIso(value: unknown): string | null {
  if (!value) return null;
  if (typeof value === 'string') return value;
  if (typeof (value as { toDate?: () => Date }).toDate === 'function') {
    return (value as { toDate: () => Date }).toDate().toISOString();
  }
  if (value instanceof Date) return value.toISOString();
  return null;
}

function serializeEntry(id: string, data: FirebaseFirestore.DocumentData): SerializedEntry {
  return {
    id,
    collection: String(data.collection || ''),
    status: (data.status as CmsStatus) || 'draft',
    values: (data.values as CmsValues) || {},
    createdAt: toIso(data.createdAt),
    updatedAt: toIso(data.updatedAt),
    publishedAt: toIso(data.publishedAt),
    publishAt: toIso(data.publishAt),
    createdBy: String(data.createdBy || ''),
    updatedBy: String(data.updatedBy || ''),
    version: Number(data.version || 1),
  };
}

function serializeRevision(id: string, data: FirebaseFirestore.DocumentData): RevisionRecord {
  return {
    id,
    entryId: String(data.entryId || ''),
    collection: String(data.collection || ''),
    action: String(data.action || 'save'),
    status: (data.status as CmsStatus) || 'draft',
    values: (data.values as CmsValues) || {},
    savedAt: toIso(data.savedAt),
    savedBy: String(data.savedBy || ''),
    version: Number(data.version || 1),
  };
}

function assertCollection(collectionId: string): void {
  if (!isCmsCollection(collectionId)) {
    throw new CmsError('invalid-argument', `Unknown CMS collection "${collectionId}".`);
  }
}

function assertEntryId(id: unknown): string {
  if (typeof id !== 'string' || !id.trim() || id.length > 128 || /[/\\.\s]/.test(id)) {
    throw new CmsError('invalid-argument', 'A valid entry id is required.');
  }
  return id.trim();
}

function validateValuesOrThrow(collectionId: string, values: unknown): CmsValues {
  const result = validateCmsValues(collectionId, values);
  if (!result.ok) {
    throw new CmsError('invalid-argument', 'Validation failed.', result.errors);
  }
  return result.values;
}

function normalizeSlug(values: CmsValues, slugField?: string): string | undefined {
  if (!slugField) return undefined;
  const slug = values[slugField];
  return typeof slug === 'string' ? slug : undefined;
}

async function assertUniqueSlug(
  collectionId: string,
  slugField: string,
  slug: string,
  excludeId?: string
): Promise<void> {
  const snap = await db.collection(CMS_ENTRIES).where('collection', '==', collectionId).get();
  for (const doc of snap.docs) {
    if (doc.id === excludeId) continue;
    const data = doc.data();
    const existing = normalizeSlug((data.values as CmsValues) || {}, slugField);
    if (existing && existing === slug) {
      throw new CmsError(
        'failed-precondition',
        `The slug "${slug}" is already used by another ${getCollectionDef(collectionId)?.singular || 'entry'}.`
      );
    }
  }
}

async function addRevision(
  entryId: string,
  record: {
    collection: string;
    action: string;
    status: CmsStatus;
    values: CmsValues;
    savedBy: string;
    version: number;
  }
): Promise<void> {
  const revisions = db.collection(CMS_ENTRIES).doc(entryId).collection('revisions');
  await revisions.add({
    ...record,
    entryId,
    savedAt: FieldValue.serverTimestamp(),
  });

  // Cap history at CMS_REVISION_LIMIT newest revisions.
  const all = await revisions.orderBy('savedAt', 'desc').get();
  if (all.size > CMS_REVISION_LIMIT) {
    const batch = db.batch();
    all.docs.slice(CMS_REVISION_LIMIT).forEach((doc) => batch.delete(doc.ref));
    await batch.commit();
  }
}

/** Sorting rules for published items in each collection. */
export function sortPublicItems(collectionId: string, items: PublicCmsItem[]): PublicCmsItem[] {
  const orderOf = (item: PublicCmsItem): number => {
    const order = item.values.order;
    return typeof order === 'number' ? order : Number.MAX_SAFE_INTEGER;
  };
  const copy = [...items];
  copy.sort((a, b) => {
    if (collectionId === 'blogPosts') {
      const da = String(a.values.publishedDate || '');
      const db_ = String(b.values.publishedDate || '');
      if (da !== db_) return db_.localeCompare(da);
      return String(b.publishedAt || '').localeCompare(String(a.publishedAt || ''));
    }
    if (collectionId === 'complianceDeadlines') {
      const oa = orderOf(a);
      const ob = orderOf(b);
      if (oa !== ob) return oa - ob;
      return String(a.values.dueDate || '').localeCompare(String(b.values.dueDate || ''));
    }
    const oa = orderOf(a);
    const ob = orderOf(b);
    if (oa !== ob) return oa - ob;
    return String(a.values[collectionId === 'faqs' ? 'question' : 'name'] || a.id).localeCompare(
      String(b.values[collectionId === 'faqs' ? 'question' : 'name'] || b.id)
    );
  });
  return copy;
}

function snapshotDocRef(collectionId: string) {
  return db.collection(CMS_PUBLIC).doc(collectionId);
}

function manifestDocRef() {
  return db.collection(CMS_PUBLIC).doc(CMS_MANIFEST_ID);
}

/**
 * Rebuilds the public snapshot for one collection from published entries.
 * Returns the new snapshot version and item count.
 */
export async function rebuildCollectionSnapshot(
  collectionId: string
): Promise<{ version: number; count: number }> {
  assertCollection(collectionId);
  const snap = await db.collection(CMS_ENTRIES).where('collection', '==', collectionId).get();
  const items: PublicCmsItem[] = [];

  snap.docs.forEach((doc) => {
    const data = doc.data();
    if (data.status !== 'published') return;
    const values = (data.values as CmsValues) || {};
    const item: PublicCmsItem = {
      id: doc.id,
      values,
      publishedAt: toIso(data.publishedAt) || toIso(data.updatedAt),
      updatedAt: toIso(data.updatedAt),
    };
    const slug = normalizeSlug(values, getCollectionDef(collectionId)?.slugField);
    if (slug) item.slug = slug;
    items.push(item);
  });

  const sorted = sortPublicItems(collectionId, items);
  const docRef = snapshotDocRef(collectionId);
  const existing = await docRef.get();
  const previousVersion = existing.exists ? Number(existing.data()?.version || 0) : 0;
  const version = previousVersion + 1;
  const updatedAt = FieldValue.serverTimestamp();

  await docRef.set({
    collection: collectionId,
    version,
    updatedAt,
    count: sorted.length,
    items: sorted,
  });

  const manifestRef = manifestDocRef();
  const manifestExisting = await manifestRef.get();
  const collections = {
    ...((manifestExisting.exists && (manifestExisting.data()?.collections as Record<string, unknown>)) || {}),
    [collectionId]: { version, count: sorted.length, updatedAt },
  };
  await manifestRef.set({ updatedAt, collections }, { merge: false });

  return { version, count: sorted.length };
}

/** Rebuilds every public snapshot from the entries collection. */
export async function rebuildAllSnapshots(): Promise<
  Record<string, { version: number; count: number }>
> {
  const results: Record<string, { version: number; count: number }> = {};
  for (const def of CMS_COLLECTIONS) {
    results[def.id] = await rebuildCollectionSnapshot(def.id);
  }
  return results;
}

export async function listEntries(
  collectionId: string
): Promise<SerializedEntry[]> {
  assertCollection(collectionId);
  const snap = await db.collection(CMS_ENTRIES).where('collection', '==', collectionId).get();
  const entries = snap.docs.map((doc) => serializeEntry(doc.id, doc.data()));
  entries.sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')));
  return entries;
}

export async function getEntry(collectionId: string, id: string): Promise<SerializedEntry> {
  assertCollection(collectionId);
  const entryId = assertEntryId(id);
  const doc = await db.collection(CMS_ENTRIES).doc(entryId).get();
  if (!doc.exists) {
    throw new CmsError('not-found', 'Entry not found.');
  }
  const data = doc.data()!;
  if (data.collection !== collectionId) {
    throw new CmsError('not-found', 'Entry not found in this collection.');
  }
  return serializeEntry(doc.id, data);
}

export async function listRevisions(
  collectionId: string,
  id: string
): Promise<RevisionRecord[]> {
  await getEntry(collectionId, id);
  const snap = await db
    .collection(CMS_ENTRIES)
    .doc(id)
    .collection('revisions')
    .orderBy('savedAt', 'desc')
    .limit(CMS_REVISION_LIMIT)
    .get();
  return snap.docs.map((doc) => serializeRevision(doc.id, doc.data()));
}

export interface SaveEntryOptions {
  action?: 'draft' | 'publish' | 'schedule';
  publishAt?: string | null;
}

/**
 * Creates or updates an entry. Every save is validated, revisioned and — when the
 * status touches "published" — reflected in the public snapshot.
 */
export async function saveEntry(
  collectionId: string,
  id: string | null,
  values: unknown,
  actor: string,
  options: SaveEntryOptions = {}
): Promise<SerializedEntry> {
  assertCollection(collectionId);
  const def = getCollectionDef(collectionId)!;
  const cleanValues = validateValuesOrThrow(collectionId, values);

  const action = options.action || 'draft';
  if (!['draft', 'publish', 'schedule'].includes(action)) {
    throw new CmsError('invalid-argument', 'Action must be draft, publish or schedule.');
  }

  let publishAtDate: Date | null = null;
  if (action === 'schedule') {
    if (!isValidScheduleTime(options.publishAt)) {
      throw new CmsError('invalid-argument', 'A valid publishAt date/time is required to schedule.');
    }
    publishAtDate = new Date(options.publishAt as string);
    if (publishAtDate.getTime() <= Date.now()) {
      // Scheduling for a past time publishes immediately.
      publishAtDate = null;
    }
  }

  const entryId =
    def.singleton ? 'site' : id ? assertEntryId(id) : db.collection(CMS_ENTRIES).doc().id;
  const ref = db.collection(CMS_ENTRIES).doc(entryId);
  const existing = await ref.get();
  if (id && !existing.exists) {
    throw new CmsError('not-found', 'Entry not found.');
  }
  if (existing.exists && existing.data()?.collection !== collectionId) {
    throw new CmsError('invalid-argument', 'Entry belongs to a different collection.');
  }

  const slugField = def.slugField;
  const slug = normalizeSlug(cleanValues, slugField);
  if (slugField && slug) {
    await assertUniqueSlug(collectionId, slugField, slug, existing.exists ? entryId : undefined);
  }

  const finalStatus: CmsStatus =
    action === 'publish' ? 'published' : action === 'schedule' && publishAtDate ? 'scheduled' : action === 'schedule' ? 'published' : 'draft';

  const previous = existing.exists ? existing.data() : null;
  const version = Number(previous?.version || 0) + 1;
  const now = FieldValue.serverTimestamp();

  await ref.set(
    {
      collection: collectionId,
      status: finalStatus,
      slug: slug || null,
      values: cleanValues,
      createdAt: previous?.createdAt || now,
      updatedAt: now,
      createdBy: previous?.createdBy || actor,
      updatedBy: actor,
      publishedAt: finalStatus === 'published' ? now : null,
      publishAt: finalStatus === 'scheduled' && publishAtDate ? Timestamp.fromDate(publishAtDate) : null,
      version,
    },
    { merge: false }
  );

  await addRevision(entryId, {
    collection: collectionId,
    action,
    status: finalStatus,
    values: cleanValues,
    savedBy: actor,
    version,
  });

  await rebuildCollectionSnapshot(collectionId);

  const saved = await ref.get();
  return serializeEntry(saved.id, saved.data()!);
}

export async function publishEntry(
  collectionId: string,
  id: string,
  actor: string,
  publishAt?: string | null
): Promise<SerializedEntry> {
  assertCollection(collectionId);
  const entryId = assertEntryId(id);
  const ref = db.collection(CMS_ENTRIES).doc(entryId);
  const doc = await ref.get();
  if (!doc.exists) throw new CmsError('not-found', 'Entry not found.');
  if (doc.data()?.collection !== collectionId) {
    throw new CmsError('not-found', 'Entry not found in this collection.');
  }

  const values = validateValuesOrThrow(collectionId, doc.data()?.values || {});
  const def = getCollectionDef(collectionId)!;
  const slug = normalizeSlug(values, def.slugField);
  if (def.slugField && slug) {
    await assertUniqueSlug(collectionId, def.slugField, slug, entryId);
  }

  let scheduledFor: Date | null = null;
  if (publishAt && isValidScheduleTime(publishAt)) {
    const date = new Date(publishAt);
    if (date.getTime() > Date.now()) scheduledFor = date;
  }

  const status: CmsStatus = scheduledFor ? 'scheduled' : 'published';
  const version = Number(doc.data()?.version || 0) + 1;
  const now = FieldValue.serverTimestamp();

  await ref.update({
    status,
    publishedAt: status === 'published' ? now : null,
    publishAt: scheduledFor ? Timestamp.fromDate(scheduledFor) : null,
    updatedAt: now,
    updatedBy: actor,
    version,
  });

  await addRevision(entryId, {
    collection: collectionId,
    action: status === 'scheduled' ? 'schedule' : 'publish',
    status,
    values,
    savedBy: actor,
    version,
  });
  await rebuildCollectionSnapshot(collectionId);

  const saved = await ref.get();
  return serializeEntry(saved.id, saved.data()!);
}

export async function unpublishEntry(
  collectionId: string,
  id: string,
  actor: string
): Promise<SerializedEntry> {
  assertCollection(collectionId);
  const entryId = assertEntryId(id);
  const ref = db.collection(CMS_ENTRIES).doc(entryId);
  const doc = await ref.get();
  if (!doc.exists) throw new CmsError('not-found', 'Entry not found.');
  if (doc.data()?.collection !== collectionId) {
    throw new CmsError('not-found', 'Entry not found in this collection.');
  }
  const version = Number(doc.data()?.version || 0) + 1;
  await ref.update({
    status: 'draft',
    publishedAt: null,
    publishAt: null,
    updatedAt: FieldValue.serverTimestamp(),
    updatedBy: actor,
    version,
  });
  await addRevision(entryId, {
    collection: collectionId,
    action: 'unpublish',
    status: 'draft',
    values: (doc.data()?.values as CmsValues) || {},
    savedBy: actor,
    version,
  });
  await rebuildCollectionSnapshot(collectionId);
  const saved = await ref.get();
  return serializeEntry(saved.id, saved.data()!);
}

export async function deleteEntry(
  collectionId: string,
  id: string
): Promise<{ id: string; collection: string }> {
  assertCollection(collectionId);
  const entryId = assertEntryId(id);
  const ref = db.collection(CMS_ENTRIES).doc(entryId);
  const doc = await ref.get();
  if (!doc.exists) throw new CmsError('not-found', 'Entry not found.');
  if (doc.data()?.collection !== collectionId) {
    throw new CmsError('not-found', 'Entry not found in this collection.');
  }

  const revisions = await ref.collection('revisions').get();
  const batch = db.batch();
  revisions.docs.forEach((revision) => batch.delete(revision.ref));
  batch.delete(ref);
  await batch.commit();

  await rebuildCollectionSnapshot(collectionId);
  return { id: entryId, collection: collectionId };
}

export async function restoreRevision(
  collectionId: string,
  id: string,
  revisionId: string,
  actor: string
): Promise<SerializedEntry> {
  assertCollection(collectionId);
  const entryId = assertEntryId(id);
  if (!revisionId || typeof revisionId !== 'string' || /[/\\]/.test(revisionId)) {
    throw new CmsError('invalid-argument', 'A valid revision id is required.');
  }
  const entryRef = db.collection(CMS_ENTRIES).doc(entryId);
  const entry = await entryRef.get();
  if (!entry.exists || entry.data()?.collection !== collectionId) {
    throw new CmsError('not-found', 'Entry not found.');
  }
  const rev = await entryRef.collection('revisions').doc(revisionId).get();
  if (!rev.exists) throw new CmsError('not-found', 'Revision not found.');

  const values = validateValuesOrThrow(collectionId, rev.data()?.values || {});
  const def = getCollectionDef(collectionId)!;
  const slug = normalizeSlug(values, def.slugField);
  if (def.slugField && slug) {
    await assertUniqueSlug(collectionId, def.slugField, slug, entryId);
  }

  const version = Number(entry.data()?.version || 0) + 1;
  const now = FieldValue.serverTimestamp();
  await entryRef.update({
    values,
    slug: slug || null,
    status: 'draft',
    publishedAt: null,
    publishAt: null,
    updatedAt: now,
    updatedBy: actor,
    version,
  });
  await addRevision(entryId, {
    collection: collectionId,
    action: `restore:${revisionId}`,
    status: 'draft',
    values,
    savedBy: actor,
    version,
  });
  await rebuildCollectionSnapshot(collectionId);
  const saved = await entryRef.get();
  return serializeEntry(saved.id, saved.data()!);
}

/**
 * Publishes scheduled entries whose publishAt has passed.
 * Returns the number of entries published and affected collections.
 */
export async function publishDueScheduled(
  now: Date = new Date()
): Promise<{ published: string[]; collections: string[] }> {
  const snap = await db.collection(CMS_ENTRIES).where('status', '==', 'scheduled').get();
  const affected = new Set<string>();
  const published: string[] = [];

  for (const doc of snap.docs) {
    const data = doc.data();
    const publishAt = toIso(data.publishAt);
    if (!publishAt) continue;
    if (new Date(publishAt).getTime() > now.getTime()) continue;
    const collectionId = String(data.collection || '');
    if (!isCmsCollection(collectionId)) continue;

    const version = Number(data.version || 0) + 1;
    await doc.ref.update({
      status: 'published',
      publishedAt: FieldValue.serverTimestamp(),
      publishAt: null,
      updatedAt: FieldValue.serverTimestamp(),
      updatedBy: 'system:scheduler',
      version,
    });
    await addRevision(doc.id, {
      collection: collectionId,
      action: 'publish:scheduled',
      status: 'published',
      values: (data.values as CmsValues) || {},
      savedBy: 'system:scheduler',
      version,
    });
    affected.add(collectionId);
    published.push(doc.id);
  }

  for (const collectionId of affected) {
    await rebuildCollectionSnapshot(collectionId);
  }
  return { published, collections: Array.from(affected) };
}

/**
 * Seeds entries from bundled defaults. Without force, only collections with zero
 * existing entries are seeded (safe, idempotent). With force, entries are upserted
 * by id and published, overwriting existing content for those ids.
 */
export async function seedDefaults(
  entries: Record<string, SeedEntryInput[]>,
  actor: string,
  force = false
): Promise<{ created: number; skipped: number; collections: string[] }> {
  if (!entries || typeof entries !== 'object') {
    throw new CmsError('invalid-argument', 'Seed entries must be an object keyed by collection.');
  }

  let created = 0;
  let skipped = 0;
  const touched: string[] = [];
  const now = FieldValue.serverTimestamp();

  for (const [collectionId, list] of Object.entries(entries)) {
    if (!isCmsCollection(collectionId) || !Array.isArray(list)) {
      throw new CmsError('invalid-argument', `Invalid seed collection "${collectionId}".`);
    }
    const def = getCollectionDef(collectionId)!;

    const existingSnap = await db
      .collection(CMS_ENTRIES)
      .where('collection', '==', collectionId)
      .get();

    if (existingSnap.size > 0 && !force) {
      skipped += list.length;
      continue;
    }

    let localCreated = 0;
    for (const seed of list) {
      if (!seed || typeof seed !== 'object') {
        throw new CmsError('invalid-argument', 'Each seed entry must be an object.');
      }
      let values: CmsValues;
      try {
        values = validateValuesOrThrow(collectionId, seed.values);
      } catch (error) {
        const message = error instanceof CmsError ? error.message : 'Invalid seed values.';
        const details = error instanceof CmsError ? error.details : undefined;
        throw new CmsError('invalid-argument', `Seed failed for ${collectionId}: ${message}`, details);
      }

      const entryId = def.singleton
        ? 'site'
        : seed.id
          ? assertEntryId(seed.id)
          : db.collection(CMS_ENTRIES).doc().id;
      const ref = db.collection(CMS_ENTRIES).doc(entryId);
      const existing = await ref.get();

      if (existing.exists && !force) {
        skipped += 1;
        continue;
      }
      if (existing.exists && existing.data()?.collection !== collectionId) {
        throw new CmsError('invalid-argument', `Entry id collision for "${entryId}".`);
      }

      const status: CmsStatus = seed.status === 'draft' ? 'draft' : 'published';
      const version = Number(existing.data()?.version || 0) + 1;
      const slug = normalizeSlug(values, def.slugField);
      await ref.set({
        collection: collectionId,
        status,
        slug: slug || null,
        values,
        createdAt: existing.data()?.createdAt || now,
        updatedAt: now,
        createdBy: existing.data()?.createdBy || actor,
        updatedBy: actor,
        publishedAt: status === 'published' ? now : null,
        publishAt: null,
        version,
      });
      await addRevision(entryId, {
        collection: collectionId,
        action: existing.exists ? 'seed:overwrite' : 'seed:create',
        status,
        values,
        savedBy: actor,
        version,
      });
      created += 1;
      localCreated += 1;
      if (created > CMS_MAX_BATCH_SEED) {
        throw new CmsError('failed-precondition', 'Seed payload exceeds the maximum entry count.');
      }
    }
    if (localCreated > 0 || existingSnap.size > 0) {
      touched.push(collectionId);
    }
  }

  for (const collectionId of touched) {
    await rebuildCollectionSnapshot(collectionId);
  }

  return { created, skipped, collections: touched };
}

/** Reads a public snapshot (used by the HTTP delivery API). */
export async function readPublicSnapshot(collectionId: string): Promise<PublicSnapshot | null> {
  const doc = await snapshotDocRef(collectionId).get();
  if (!doc.exists) return null;
  const data = doc.data()!;
  return {
    collection: collectionId,
    version: Number(data.version || 0),
    updatedAt: toIso(data.updatedAt),
    count: Number(data.count || 0),
    items: Array.isArray(data.items) ? (data.items as PublicCmsItem[]) : [],
  };
}

export async function readManifest(): Promise<{
  updatedAt: string | null;
  collections: Record<string, { version: number; count: number; updatedAt: string | null }>;
} | null> {
  const doc = await manifestDocRef().get();
  if (!doc.exists) return null;
  const data = doc.data()!;
  const rawCollections = (data.collections as Record<string, { version?: number; count?: number; updatedAt?: unknown }>) || {};
  const collections: Record<string, { version: number; count: number; updatedAt: string | null }> = {};
  for (const [key, value] of Object.entries(rawCollections)) {
    collections[key] = {
      version: Number(value?.version || 0),
      count: Number(value?.count || 0),
      updatedAt: toIso(value?.updatedAt),
    };
  }
  return { updatedAt: toIso(data.updatedAt), collections };
}
