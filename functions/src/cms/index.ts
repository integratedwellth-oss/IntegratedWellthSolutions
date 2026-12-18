/**
 * IWS Headless CMS — Cloud Functions surface.
 *
 * Public delivery API:
 *   GET /api/content                      Manifest of all collections + versions
 *   GET /api/content/:collection          Published items for a collection
 *   GET /api/content/:collection/:idOrSlug Single published item
 *
 * Admin callables (require admin custom claim or bootstrap admin email):
 *   cmsListEntries, cmsGetEntry, cmsSaveEntry, cmsPublishEntry, cmsUnpublishEntry,
 *   cmsDeleteEntry, cmsListRevisions, cmsRestoreRevision, cmsRebuild, cmsSeedDefaults
 *
 * Scheduled:
 *   cmsPublishScheduled — publishes entries whose scheduled time has arrived.
 */
import { onCall, onRequest, HttpsError } from 'firebase-functions/v2/https';
import { onSchedule } from 'firebase-functions/v2/scheduler';
import * as admin from 'firebase-admin';
import {
  CMS_COLLECTIONS,
  getCollectionDef,
  isCmsCollection,
  isValidScheduleTime,
  type CmsValues,
} from './schema';
import {
  CmsError,
  deleteEntry,
  getEntry,
  listEntries,
  listRevisions,
  publishDueScheduled,
  publishEntry,
  readManifest,
  readPublicSnapshot,
  rebuildAllSnapshots,
  rebuildCollectionSnapshot,
  restoreRevision,
  saveEntry,
  seedDefaults,
  unpublishEntry,
  type SeedEntryInput,
} from './engine';

const ALLOWED_ORIGINS = [
  'https://integratedwellthsolutions.web.app',
  'https://integratedwellthsolutions.firebaseapp.com',
  'https://integratedwellth.co.za',
  'https://www.integratedwellth.co.za',
  'http://localhost:3000',
  'http://localhost:5173',
];

const ADMIN_EMAILS = [
  'enquiries@integratedwellth.co.za',
  'marcia@integratedwellth.co.za',
];

if (!admin.apps.length) {
  admin.initializeApp();
}

function isAdminToken(token: admin.auth.DecodedIdToken | undefined): boolean {
  if (!token) return false;
  const email = (token.email || '').toLowerCase().trim();
  return token.admin === true || ADMIN_EMAILS.includes(email);
}

function requireAdmin(request: {
  auth?: { uid?: string; token: admin.auth.DecodedIdToken };
}): {
  uid: string;
  email: string;
} {
  const token = request.auth?.token;
  if (!token || !request.auth) {
    throw new HttpsError('unauthenticated', 'You must be signed in.');
  }
  if (!isAdminToken(token)) {
    throw new HttpsError('permission-denied', 'Admin access is required for this action.');
  }
  return { uid: request.auth.uid || token.uid || 'admin', email: token.email || '' };
}

function toHttpsError(error: unknown): HttpsError {
  if (error instanceof HttpsError) return error;
  if (error instanceof CmsError) {
    return new HttpsError(error.code, error.message, error.details);
  }
  console.error('[cms] unexpected error:', error);
  return new HttpsError('internal', 'Something went wrong. Please try again.');
}

function requireCollection(data: Record<string, unknown>): string {
  const collection = data.collection;
  if (typeof collection !== 'string' || !isCmsCollection(collection)) {
    throw new HttpsError('invalid-argument', 'A valid collection is required.');
  }
  return collection;
}

function requireId(data: Record<string, unknown>): string {
  const id = data.id;
  if (typeof id !== 'string' || !id.trim()) {
    throw new HttpsError('invalid-argument', 'An entry id is required.');
  }
  return id;
}

const CALL_OPTIONS = { region: 'us-central1', cors: ALLOWED_ORIGINS } as const;

/* ------------------------------------------------------------------ */
/* Admin callables                                                     */
/* ------------------------------------------------------------------ */

export const cmsListEntries = onCall(CALL_OPTIONS, async (request) => {
  try {
    requireAdmin(request);
    const collection = requireCollection(request.data || {});
    const data = await listEntries(collection);
    return { data };
  } catch (error) {
    throw toHttpsError(error);
  }
});

export const cmsGetEntry = onCall(CALL_OPTIONS, async (request) => {
  try {
    requireAdmin(request);
    const body = (request.data || {}) as Record<string, unknown>;
    const collection = requireCollection(body);
    const id = requireId(body);
    const entry = await getEntry(collection, id);
    const revisions = await listRevisions(collection, id);
    return { data: { entry, revisions } };
  } catch (error) {
    throw toHttpsError(error);
  }
});

export const cmsSaveEntry = onCall(CALL_OPTIONS, async (request) => {
  try {
    const admin = requireAdmin(request);
    const body = (request.data || {}) as Record<string, unknown>;
    const collection = requireCollection(body);
    const id = typeof body.id === 'string' && body.id.trim() ? body.id : null;
    const action = body.action;
    if (action !== undefined && !['draft', 'publish', 'schedule'].includes(String(action))) {
      throw new HttpsError('invalid-argument', 'Action must be draft, publish or schedule.');
    }
    const publishAt = typeof body.publishAt === 'string' ? body.publishAt : null;
    if (action === 'schedule' && !isValidScheduleTime(publishAt)) {
      throw new HttpsError('invalid-argument', 'A valid publishAt date/time is required to schedule.');
    }
    const entry = await saveEntry(collection, id, body.values as CmsValues, admin.uid, {
      action: (action as 'draft' | 'publish' | 'schedule') || 'draft',
      publishAt,
    });
    return { data: entry };
  } catch (error) {
    throw toHttpsError(error);
  }
});

export const cmsPublishEntry = onCall(CALL_OPTIONS, async (request) => {
  try {
    const admin = requireAdmin(request);
    const body = (request.data || {}) as Record<string, unknown>;
    const collection = requireCollection(body);
    const id = requireId(body);
    const publishAt = typeof body.publishAt === 'string' ? body.publishAt : null;
    const entry = await publishEntry(collection, id, admin.uid, publishAt);
    return { data: entry };
  } catch (error) {
    throw toHttpsError(error);
  }
});

export const cmsUnpublishEntry = onCall(CALL_OPTIONS, async (request) => {
  try {
    const admin = requireAdmin(request);
    const body = (request.data || {}) as Record<string, unknown>;
    const collection = requireCollection(body);
    const id = requireId(body);
    const entry = await unpublishEntry(collection, id, admin.uid);
    return { data: entry };
  } catch (error) {
    throw toHttpsError(error);
  }
});

export const cmsDeleteEntry = onCall(CALL_OPTIONS, async (request) => {
  try {
    requireAdmin(request);
    const body = (request.data || {}) as Record<string, unknown>;
    const collection = requireCollection(body);
    const id = requireId(body);
    const data = await deleteEntry(collection, id);
    return { data };
  } catch (error) {
    throw toHttpsError(error);
  }
});

export const cmsListRevisions = onCall(CALL_OPTIONS, async (request) => {
  try {
    requireAdmin(request);
    const body = (request.data || {}) as Record<string, unknown>;
    const collection = requireCollection(body);
    const id = requireId(body);
    const data = await listRevisions(collection, id);
    return { data };
  } catch (error) {
    throw toHttpsError(error);
  }
});

export const cmsRestoreRevision = onCall(CALL_OPTIONS, async (request) => {
  try {
    const admin = requireAdmin(request);
    const body = (request.data || {}) as Record<string, unknown>;
    const collection = requireCollection(body);
    const id = requireId(body);
    const revisionId = body.revisionId;
    if (typeof revisionId !== 'string' || !revisionId.trim()) {
      throw new HttpsError('invalid-argument', 'A revision id is required.');
    }
    const entry = await restoreRevision(collection, id, revisionId, admin.uid);
    return { data: entry };
  } catch (error) {
    throw toHttpsError(error);
  }
});

export const cmsRebuild = onCall(CALL_OPTIONS, async (request) => {
  try {
    requireAdmin(request);
    const body = (request.data || {}) as Record<string, unknown>;
    if (typeof body.collection === 'string' && body.collection) {
      const collection = requireCollection(body);
      const result = await rebuildCollectionSnapshot(collection);
      return { data: { [collection]: result } };
    }
    const data = await rebuildAllSnapshots();
    return { data };
  } catch (error) {
    throw toHttpsError(error);
  }
});

export const cmsSeedDefaults = onCall(
  { ...CALL_OPTIONS, timeoutSeconds: 300, memory: '512MiB' },
  async (request) => {
    try {
      const admin = requireAdmin(request);
      const body = (request.data || {}) as Record<string, unknown>;
      const entries = body.entries;
      if (!entries || typeof entries !== 'object' || Array.isArray(entries)) {
        throw new HttpsError('invalid-argument', 'Seed entries are required.');
      }
      const force = body.force === true;
      const data = await seedDefaults(
        entries as Record<string, SeedEntryInput[]>,
        admin.uid,
        force
      );
      return { data };
    } catch (error) {
      throw toHttpsError(error);
    }
  }
);

/* ------------------------------------------------------------------ */
/* Scheduled publishing                                                */
/* ------------------------------------------------------------------ */

export const cmsPublishScheduled = onSchedule(
  {
    schedule: 'every 5 minutes',
    region: 'us-central1',
    timeZone: 'Africa/Johannesburg',
  },
  async () => {
    try {
      const result = await publishDueScheduled(new Date());
      if (result.published.length > 0) {
        console.log(
          `[cms] published ${result.published.length} scheduled entries in ${result.collections.join(', ')}`
        );
      }
    } catch (error) {
      console.error('[cms] scheduled publish failed:', error);
    }
  }
);

/* ------------------------------------------------------------------ */
/* Public HTTP delivery API                                            */
/* ------------------------------------------------------------------ */

function parseContentPath(req: { path?: string; query?: Record<string, unknown> }): {
  collection: string | null;
  key: string | null;
} {
  const queryCollection = req.query?.collection;
  const rawPath = (req.path || '').replace(/^\/+|\/+$/g, '');
  let segments = rawPath ? rawPath.split('/').filter(Boolean) : [];
  // Hosting rewrite keeps the full path (/api/content/...). Direct function URLs may not.
  if (segments[0] === 'api') segments = segments.slice(1);
  if (segments[0] === 'content') segments = segments.slice(1);
  const collection =
    typeof queryCollection === 'string' && queryCollection
      ? queryCollection
      : segments[0] && segments[0] !== '_manifest'
        ? segments[0]
        : null;
  const key = segments[1] || (typeof req.query?.key === 'string' ? req.query.key : null);
  return { collection, key };
}

function setPublicHeaders(res: { set: (name: string, value: string) => unknown }, cacheSeconds = 30): void {
  res.set('Access-Control-Allow-Origin', '*');
  res.set('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
  res.set('Access-Control-Allow-Headers', 'Content-Type, If-None-Match');
  res.set('Content-Type', 'application/json; charset=utf-8');
  res.set('X-Content-Type-Options', 'nosniff');
  res.set('Cache-Control', `public, max-age=${cacheSeconds}, stale-while-revalidate=300`);
}

export const contentApi = onRequest(
  { region: 'us-central1', cors: true },
  async (req, res) => {
    setPublicHeaders(res);
    if (req.method === 'OPTIONS') {
      res.status(204).send('');
      return;
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.set('Allow', 'GET, HEAD, OPTIONS');
      res.status(405).json({ error: 'Method not allowed.' });
      return;
    }

    try {
      const { collection, key } = parseContentPath(req as unknown as { path?: string; query?: Record<string, unknown> });

      if (!collection) {
        const manifest = await readManifest();
        const etag = `W/"manifest-${manifest?.updatedAt || 'empty'}"`;
        if (req.headers['if-none-match'] === etag) {
          res.status(304).end();
          return;
        }
        res.set('ETag', etag);
        res.status(200).json({
          data: {
            collections: manifest?.collections || {},
            updatedAt: manifest?.updatedAt || null,
          },
          meta: {
            collections: CMS_COLLECTIONS.map((c) => ({
              id: c.id,
              label: c.label,
              singleton: Boolean(c.singleton),
            })),
          },
        });
        return;
      }

      if (!isCmsCollection(collection)) {
        res.status(404).json({ error: `Unknown collection "${collection}".` });
        return;
      }

      const snapshot = await readPublicSnapshot(collection);
      const version = snapshot?.version || 0;
      const etag = `W/"${collection}-${version}"`;
      if (req.headers['if-none-match'] === etag) {
        res.status(304).end();
        return;
      }
      res.set('ETag', etag);

      if (key) {
        const item = (snapshot?.items || []).find((entry) => entry.id === key || entry.slug === key);
        if (!item) {
          res.status(404).json({ error: 'Not found.' });
          return;
        }
        res.status(200).json({
          data: item,
          meta: {
            collection,
            version,
            updatedAt: snapshot?.updatedAt || null,
            count: snapshot?.count || 0,
          },
        });
        return;
      }

      res.status(200).json({
        data: snapshot?.items || [],
        meta: {
          collection,
          label: getCollectionDef(collection)?.label || collection,
          version,
          updatedAt: snapshot?.updatedAt || null,
          count: snapshot?.count || 0,
        },
      });
    } catch (error) {
      console.error('[cms] contentApi error:', error);
      res.status(500).json({ error: 'Unable to load content.' });
    }
  }
);
