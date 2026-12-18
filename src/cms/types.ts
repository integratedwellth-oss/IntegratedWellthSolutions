import type { CmsStatus, CmsValues } from '../../functions/src/cms/schema';

export interface AdminEntry {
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

export interface AdminRevision {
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

export type SaveAction = 'draft' | 'publish' | 'schedule';

export interface SaveEntryInput {
  collection: string;
  id?: string | null;
  values: CmsValues;
  action: SaveAction;
  publishAt?: string | null;
}

export interface RebuildResult {
  [collection: string]: { version: number; count: number };
}

export interface SeedResult {
  created: number;
  skipped: number;
  collections: string[];
}

export interface UploadResult {
  url: string;
  path: string;
}

/**
 * Interface implemented by both the Cloud Functions adapter (live) and the
 * localStorage adapter (demo mode / local QA). The admin studio only talks to
 * this interface.
 */
export interface CmsAdminApi {
  mode: 'cloud' | 'local';
  listEntries(collection: string): Promise<AdminEntry[]>;
  getEntry(collection: string, id: string): Promise<{ entry: AdminEntry; revisions: AdminRevision[] }>;
  saveEntry(input: SaveEntryInput): Promise<AdminEntry>;
  publishEntry(collection: string, id: string, publishAt?: string | null): Promise<AdminEntry>;
  unpublishEntry(collection: string, id: string): Promise<AdminEntry>;
  deleteEntry(collection: string, id: string): Promise<void>;
  restoreRevision(collection: string, id: string, revisionId: string): Promise<AdminEntry>;
  rebuild(collection?: string): Promise<RebuildResult>;
  seedDefaults(force?: boolean): Promise<SeedResult>;
  uploadMedia(file: File): Promise<UploadResult>;
}

export class CmsAdminError extends Error {
  details?: unknown;
  constructor(message: string, details?: unknown) {
    super(message);
    this.name = 'CmsAdminError';
    this.details = details;
  }
}
