# Integrated Wellth Solutions — Headless CMS

A Firebase-native, headless Content Management System that powers every editable part of
the public site (services catalog, pathways, team, blog, compliance calendar, events,
site-wide settings, etc.) from a schema-validated admin studio embedded at `/admin`.

No third-party CMS or extra vendors are used: Firestore stores content, Cloud Storage
stores uploaded media, Cloud Functions provide the admin API and the public delivery API,
and Firebase Auth gates admin access.

---

## 1. Data model

| Path | Access | Purpose |
| --- | --- | --- |
| `cms_entries/{entryId}` | Admin-only (rules deny all client access; Cloud Functions use Admin SDK) | Source of truth for every entry. Fields: `collection`, `status` (`draft` \| `published` \| `scheduled`), `slug` (when the collection has one), `values` (validated payload), `createdAt`, `updatedAt`, `createdBy`, `updatedBy`, `publishedAt`, `publishAt`, `version`. |
| `cms_entries/{entryId}/revisions/{revId}` | Admin-only | Last 20 saved snapshots of an entry (action, status, values, savedAt, savedBy, version). |
| `cms_public/{collection}` | Public read | Published delivery snapshot: `{ collection, version, updatedAt, count, items }`. `items` only contains `published` entries (plus due `scheduled` entries once materialised) in `{ id, slug?, values }` form. |
| `cms_public/_manifest` | Public read | `{ version, updatedAt, collections }` version manifest used for cache invalidation and the `GET /api/content` index. |
| Storage `cms-media/{...}` | Public read, admin write | Uploaded images (max 5 MB) and PDFs. Metadata is also saved as a `media` CMS entry. |

Bundled defaults live in `src/cms/defaults/` and are validated against the exact same schema
as CMS content. They act as the seed for the CMS **and** as the fallback so the public site
never regresses if Firebase is unavailable.

### Collections (19)

`siteSettings` (singleton), `pages`, `blogPosts`, `pillars`, `servicePackages`, `pathways`,
`valueProps`, `riskRows`, `audiences`, `journeyPhases`, `testimonials`, `trustedBy`,
`galleryItems`, `teamMembers`, `events`, `complianceDeadlines`, `faqs`, `checklistSteps`,
`media`.

The canonical definitions live in `functions/src/cms/schema.ts` (pure TypeScript, no
Firebase imports) and are shared by the frontend validator, the admin studio and the Cloud
Functions.

Field types supported by the studio and validator: `text`, `textarea`, `markdown`, `number`,
`boolean`, `select`, `icon`, `url` (http/https/mailto/tel, `#hash`, or `/path`; plus small
base64 image data URLs in demo mode), `image`, `date`, `datetime`, `email`, `slug`,
`repeater` (nested fields, reorder, collapse), and `stringList` (ordered list of strings).
The validator trims strings, strips unknown keys, drops empty list entries, normalises CRLF
in markdown, and returns errors with dotted paths (e.g. `navLinks[0].hash`).

---

## 2. Accessing the admin studio

- **URL:** `/admin` or `#/admin` (hash routing), lazy-loaded as a separate JS chunk so
  public visitors never download the studio.
- **Authentication:** Firebase Auth sign-in. A user is an admin when their email is in
  `ADMIN_EMAILS` in `functions/src/cms/index.ts`
  (`enquiries@integratedwellth.co.za`, `marcia@integratedwellth.co.za`) **or** their Auth
  custom claim has `admin: true`.
- **Local demo mode:** when Firebase is not configured (`isFirebaseEnabled()` is false) or
  the demo flag `iws_cms_demo_mode=1` is set in `localStorage`, the studio uses the
  `localAdapter` (localStorage key `iws_cms_local_v1`) instead of Cloud Functions. This lets
  you test the whole workflow — seed, edit, draft/publish/schedule, revisions, media upload,
  public delivery — without any Firebase credentials. Image uploads in demo mode are
  compressed client-side (canvas, max 900px, JPEG ≤ ~360 KB) and stored as small
  `data:image/...` URLs. The demo toggle is available from the studio sign-in/dashboard
  screen; "Reset local data" clears it.

### Studio features

- Dashboard with per-collection counts (published / draft / scheduled) and quick actions:
  **Seed defaults** (`cmsSeedDefaults`, copies bundled defaults into the CMS, skipping
  existing entries), **Rebuild delivery** (`cmsRebuild`, regenerates `cms_public/*`), and
  local demo reset.
- Schema-driven collection lists with search, status badges, create/edit/delete.
- Entry editor (`src/admin/EntryEditor.tsx`) validating client-side with
  `validateCmsValues` before calling the API, with inline field errors mapped from server
  path details.
- Save as draft, Publish now, Schedule publish (date/time), Unpublish, Delete.
- Revision history (last 20) with one-click restore.
- Markdown editor with live write/preview toggle (safe renderer, no
  `dangerouslySetInnerHTML`).
- Image picker from the `media` library plus direct upload via `uploadAndRegisterMedia`
  (Storage `cms-media/...` for live; compressed data URL in demo mode).
- Repeaters with add/remove/reorder/collapse; ordered collections expose an `order` field.

---

## 3. Cloud Functions (`functions/src/cms/`)

All functions run in `us-central1`.

### Admin callables (admin claim/email required)

| Function | Purpose |
| --- | --- |
| `cmsListEntries` | List entries in a collection (all statuses, optional status filter). |
| `cmsGetEntry` | Fetch one entry plus its revisions. |
| `cmsSaveEntry` | Validate and save values as `draft`, publish immediately, or schedule (`publishAt` must be in the future). Rebuilds the public snapshot when the entry is/ was published and writes a revision. |
| `cmsPublishEntry` | Publish an existing entry now or schedule it for a future `publishAt`. |
| `cmsUnpublishEntry` | Revert a published/scheduled entry to `draft` and rebuild the snapshot. |
| `cmsDeleteEntry` | Delete an entry and its revisions, rebuild snapshot. |
| `cmsListRevisions` | List revisions for an entry. |
| `cmsRestoreRevision` | Restore values from a revision as a new save (draft). |
| `cmsRebuild` | Rebuild `cms_public` snapshots and the manifest from `cms_entries`. |
| `cmsSeedDefaults` | Insert bundled defaults as published entries where missing, then rebuild. |

### Scheduled

- `cmsPublishScheduled` — runs every 5 minutes (`Africa/Johannesburg`), promotes
  `scheduled` entries whose `publishAt` is due to `published` and rebuilds their collection
  snapshots. The public delivery API also treats due scheduled entries as published if the
  scheduler has not yet run, so scheduled content goes live on time.

### Public HTTP delivery API

Hosting rewrites `/api/content` and `/api/content/**` to the `contentApi` function.

- `GET /api/content` → manifest/index of collections with versions.
- `GET /api/content/{collection}` → `{ data: items[], meta: { collection, version, updatedAt, count } }`
  with `ETag` + `If-None-Match` (304) and `Cache-Control: public, max-age=...,
  stale-while-revalidate=300`, CORS enabled.
- Admin callables wrap their result as `{ data }`; the frontend `callCms` wrapper unwraps it.

---

## 4. Public delivery in the frontend (`src/cms/`)

- `ContentProvider` (mounted in `App.tsx`) loads each CMS collection once per session via
  `delivery.ts`:
  1. **Live:** reads `cms_public/{collection}` directly from Firestore (public read rule)
     using `getDoc`, caches it in `localStorage` under `iws_cms_cache_v1:{collection}`.
  2. **Cache:** if live fetch fails, uses the cached snapshot.
  3. **Defaults:** otherwise falls back to the bundled defaults (`src/cms/defaults/`).
  In local demo mode it reads published entries from the local adapter instead.
- Hooks: `useCmsValues<T>(collection)` (all published items as values),
  `useCmsItems(collection)` (items with `id`/`slug`/`values`, for stable ids),
  `useSiteSettings()`, `useContactInfo()`, `usePageMeta(slug)`, `useApplyPageMeta(view)`.
- The provider refreshes on window focus and on the `iws:cms-updated` event (dispatched by
  the studio after publishing in demo mode).
- `mergeSiteSettings` deep-merges partial stored settings over defaults so newly added
  fields never break existing documents.

Wired frontend components include: `App.tsx` (alert bar + announcement popup + page meta),
`Hero`, `Navbar`, `Footer`, `Services`, `Testimonials`, `TrustedBy`, `Gallery`,
`StrategicJourney`, `Audience`, `WhoWeHelpPage`, `TeamPage`, `BlogPage` (now reads
`blogPosts` from the CMS, replacing the old `localStorage` blog + in-page editor),
`LandingPage` (`checklistSteps`), `ComplianceCalendarPage` (`complianceDeadlines` + `faqs`),
`ServicesPage` (`servicePackages`, `pathways`, `valueProps`, `riskRows`), `WorkshopPage`
(`events`), `EventPopup`, `Contact`, `ContactPage`, `Home`.

Bespoke audience detail pages (`components/audiences/*`) remain code-driven in v1.

---

## 5. Deployment

Existing workflow `.github/workflows/deploy.yml` builds the frontend and functions
(Node 22) and deploys Hosting, Firestore rules, Storage rules and Functions. First-time
setup after deploy:

1. Deploy rules and functions (workflow or `firebase deploy --only functions,firestore:rules,storage:rules`).
2. Sign in at `/admin` with an admin email (or set the `admin: true` custom claim).
3. Click **Seed defaults** in the dashboard to populate `cms_entries` and `cms_public`
   from the bundled defaults (the public site already shows the defaults before seeding).
4. Optionally enable the admin claim helper / `ADMIN_EMAILS` list as needed.

### Verification without Firebase credentials

- `npm run typecheck`, `npm run lint`, `npm test` (schema, delivery cache/local adapter,
  markdown renderer, crypto, gemini tests), `npm run build`, and
  `cd functions && npm run build`.
- Local demo mode at `/admin`: seed, edit, publish, schedule, upload, restore revision, and
  confirm the public pages update without a reload.

---

## 6. Security & compliance notes

- Firestore rules allow public reads only on `cms_public/*`; `cms_entries` is fully denied
  to clients and written only through admin-checked callables.
- Storage rules allow public reads on `/public/**` and `/cms-media/**`; writes require admin
  and are limited to images/PDF under 5 MB.
- Unsafe URL schemes (`javascript:`, `data:text/html`, etc.) are rejected by schema
  validation; markdown renders through a React-node renderer that escapes raw HTML.
- No analytics, tracking pixel or third-party script is introduced by the CMS. Admin studio
  code is lazy-loaded only on `/admin` routes and does not affect the consent-gated script
  loading policy.
