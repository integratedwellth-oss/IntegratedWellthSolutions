import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  CalendarClock,
  Clock,
  Eye,
  History,
  RotateCcw,
  Save,
  Send,
  Trash2,
  Undo2,
} from 'lucide-react';
import {
  getCollectionDef,
  slugify,
  validateCmsValues,
  type CmsStatus,
  type CmsValues,
  type ValidationIssue,
} from '../../functions/src/cms/schema';
import { getDefaultSingletonValues } from '../cms/defaults';
import { reloadPageForCollection } from '../cms/delivery';
import type { AdminEntry, AdminRevision, CmsAdminApi } from '../cms/types';
import { FieldEditor } from './FieldEditor';
import {
  AdminButton,
  StatusBadge,
  formatDateTime,
  issuesForPath,
  normalizeIssues,
  timeAgo,
} from './ui';

export interface EntryEditorProps {
  api: CmsAdminApi;
  collectionId: string;
  entryId: string | null;
  onBack: () => void;
  onSaved: (entry: AdminEntry) => void;
  notify: (message: string, tone?: 'success' | 'error' | 'info') => void;
}

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

function nextHourLocalInput(): string {
  const date = new Date();
  date.setMinutes(0, 0, 0);
  date.setHours(date.getHours() + 1);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function nowLocalInput(): string {
  const date = new Date();
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function describeAction(action: string): string {
  if (action === 'draft') return 'Saved as draft';
  if (action === 'publish') return 'Published';
  if (action === 'schedule') return 'Scheduled';
  if (action === 'unpublish') return 'Unpublished';
  if (action.startsWith('restore')) return 'Restored from revision';
  if (action === 'seed:create') return 'Seeded';
  if (action === 'seed:overwrite') return 'Seeded (overwrite)';
  if (action === 'publish:scheduled') return 'Auto-published by scheduler';
  return action;
}

function errorMessage(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;
  return 'Something went wrong. Please try again.';
}

function errorIssues(error: unknown): ValidationIssue[] {
  const details = (error as { details?: unknown } | null)?.details;
  return normalizeIssues(details);
}

export const EntryEditor: React.FC<EntryEditorProps> = ({
  api,
  collectionId,
  entryId,
  onBack,
  onSaved,
  notify,
}) => {
  const def = useMemo(() => getCollectionDef(collectionId), [collectionId]);
  const [entryIdState, setEntryIdState] = useState<string | null>(entryId);
  const [values, setValues] = useState<CmsValues>(() =>
    entryId ? {} : def?.singleton ? getDefaultSingletonValues(collectionId) : {}
  );
  const [meta, setMeta] = useState<AdminEntry | null>(null);
  const [status, setStatus] = useState<CmsStatus>('draft');
  const [revisions, setRevisions] = useState<AdminRevision[]>([]);
  const [loading, setLoading] = useState(Boolean(entryId));
  const [loadError, setLoadError] = useState('');
  const [issues, setIssues] = useState<ValidationIssue[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [showSchedule, setShowSchedule] = useState(false);
  const [scheduleAt, setScheduleAt] = useState('');
  const [expandedRevision, setExpandedRevision] = useState<string | null>(null);
  const [savedSnapshot, setSavedSnapshot] = useState<string>(() =>
    JSON.stringify(entryId ? {} : def?.singleton ? getDefaultSingletonValues(collectionId) : {})
  );

  const loadEntry = useCallback(async () => {
    if (!entryId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setLoadError('');
    try {
      const detail = await api.getEntry(collectionId, entryId);
      setMeta(detail.entry);
      setValues(detail.entry.values || {});
      setStatus(detail.entry.status);
      setRevisions(detail.revisions || []);
      setSavedSnapshot(JSON.stringify(detail.entry.values || {}));
      setEntryIdState(detail.entry.id);
    } catch (error) {
      setLoadError(errorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [api, collectionId, entryId]);

  useEffect(() => {
    void loadEntry();
  }, [loadEntry]);

  const dirty = useMemo(() => JSON.stringify(values) !== savedSnapshot, [values, savedSnapshot]);

  const setField = useCallback((key: string, nextValue: unknown) => {
    setValues((prev) => {
      const next: CmsValues = { ...prev };
      if (nextValue === undefined) delete next[key];
      else next[key] = nextValue;
      return next;
    });
    setIssues((prev) =>
      prev.filter(
        (issue) =>
          !(issue.path === key || issue.path.startsWith(`${key}.`) || issue.path.startsWith(`${key}[`))
      )
    );
  }, []);

  const applySaved = useCallback((saved: AdminEntry) => {
    setEntryIdState(saved.id);
    setMeta(saved);
    setValues(saved.values || {});
    setStatus(saved.status);
    setSavedSnapshot(JSON.stringify(saved.values || {}));
    setIssues([]);
    setShowSchedule(false);
    setScheduleAt('');
  }, []);

  const reloadRevisions = useCallback(
    async (id: string) => {
      try {
        const detail = await api.getEntry(collectionId, id);
        setRevisions(detail.revisions || []);
      } catch {
        /* revision refresh is best-effort */
      }
    },
    [api, collectionId]
  );

  const handleError = useCallback(
    (error: unknown) => {
      const serverIssues = errorIssues(error);
      if (serverIssues.length > 0) setIssues(serverIssues);
      notify(errorMessage(error), 'error');
    },
    [notify]
  );

  const handleSave = async (action: 'draft' | 'publish' | 'schedule') => {
    if (busy) return;
    const validation = validateCmsValues(collectionId, values);
    if (!validation.ok) {
      setIssues(validation.errors);
      notify('Please fix the highlighted fields before saving.', 'error');
      return;
    }

    let publishAt: string | null = null;
    if (action === 'schedule') {
      if (!scheduleAt) {
        setShowSchedule(true);
        notify('Choose a date and time to schedule publishing.', 'error');
        return;
      }
      const when = new Date(scheduleAt);
      if (Number.isNaN(when.getTime())) {
        notify('Enter a valid schedule date and time.', 'error');
        return;
      }
      if (when.getTime() <= Date.now()) {
        notify('The schedule time must be in the future.', 'error');
        return;
      }
      publishAt = when.toISOString();
    }

    setBusy(action);
    setIssues([]);
    try {
      const saved = await api.saveEntry({
        collection: collectionId,
        id: entryIdState,
        values: validation.values,
        action,
        publishAt,
      });
      applySaved(saved);
      await reloadRevisions(saved.id);
      reloadPageForCollection(collectionId);
      if (action === 'schedule') {
        notify(`Scheduled for ${formatDateTime(saved.publishAt)}.`, 'success');
      } else if (action === 'publish') {
        notify('Published — the live site is updated.', 'success');
      } else {
        notify('Draft saved.', 'success');
      }
      onSaved(saved);
    } catch (error) {
      handleError(error);
    } finally {
      setBusy(null);
    }
  };

  const handlePublishNow = async () => {
    // Publishing from the editor saves current values then publishes.
    await handleSave('publish');
  };

  const handleUnpublish = async () => {
    if (!entryIdState || busy) return;
    if (!window.confirm('Take this entry offline? It will move back to draft.')) return;
    setBusy('unpublish');
    try {
      const saved = await api.unpublishEntry(collectionId, entryIdState);
      applySaved(saved);
      await reloadRevisions(saved.id);
      reloadPageForCollection(collectionId);
      notify('Moved to draft and taken offline.', 'success');
      onSaved(saved);
    } catch (error) {
      handleError(error);
    } finally {
      setBusy(null);
    }
  };

  const handleDelete = async () => {
    if (!entryIdState || busy) return;
    if (!window.confirm(`Delete this ${def?.singular.toLowerCase() || 'entry'} permanently, including its revision history?`)) {
      return;
    }
    setBusy('delete');
    try {
      await api.deleteEntry(collectionId, entryIdState);
      reloadPageForCollection(collectionId);
      notify('Deleted.', 'success');
      onBack();
    } catch (error) {
      handleError(error);
    } finally {
      setBusy(null);
    }
  };

  const handleRestore = async (revision: AdminRevision) => {
    if (!entryIdState || busy) return;
    if (
      !window.confirm(
        'Restore this revision? Its content replaces the current draft and the entry moves back to draft. You can restore again if needed.'
      )
    ) {
      return;
    }
    setBusy(`restore:${revision.id}`);
    try {
      const restored = await api.restoreRevision(collectionId, entryIdState, revision.id);
      applySaved(restored);
      await reloadRevisions(restored.id);
      reloadPageForCollection(collectionId);
      notify('Revision restored to draft.', 'success');
      onSaved(restored);
    } catch (error) {
      handleError(error);
    } finally {
      setBusy(null);
    }
  };

  const handleBack = () => {
    if (dirty && !window.confirm('Discard unsaved changes?')) return;
    onBack();
  };

  if (!def) {
    return (
      <div className="p-8">
        <p className="text-sm font-bold text-red-600">Unknown collection “{collectionId}”.</p>
        <AdminButton variant="secondary" className="mt-4" onClick={onBack}>
          <ArrowLeft size={14} /> Back
        </AdminButton>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-32 text-brand-900/50">
        <span className="w-6 h-6 rounded-full border-2 border-brand-900/30 border-t-brand-900 animate-spin mr-3" />
        <span className="text-xs font-black uppercase tracking-widest">Loading {def.singular}…</span>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="max-w-lg mx-auto py-24 text-center space-y-5">
        <p className="text-sm font-bold text-red-600">{loadError}</p>
        <div className="flex items-center justify-center gap-3">
          <AdminButton variant="secondary" onClick={onBack}>
            <ArrowLeft size={14} /> Back
          </AdminButton>
          <AdminButton variant="dark" onClick={() => void loadEntry()}>
            Retry
          </AdminButton>
        </div>
      </div>
    );
  }

  const titleValue = String(values[def.titleField] ?? '').trim();
  const heading = entryIdState
    ? titleValue || `Edit ${def.singular}`
    : `New ${def.singular}`;
  const topIssueCount = issues.length;
  const statusHint =
    status === 'published'
      ? 'This entry is live. “Save as draft” takes it offline until you publish again.'
      : status === 'scheduled'
        ? `Scheduled to publish ${formatDateTime(meta?.publishAt)} (or publish now).`
        : 'Draft — only visible in this studio and in demo mode previews.';

  return (
    <div className="pb-24">
      {/* Sticky header */}
      <div className="sticky top-0 z-20 bg-white/95 backdrop-blur-md border-b border-brand-900/10">
        <div className="px-5 md:px-8 py-4 flex flex-col gap-4">
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div className="flex items-start gap-3 min-w-0">
              <button
                type="button"
                onClick={handleBack}
                className="mt-0.5 p-2 rounded-full text-brand-900/60 hover:text-brand-900 hover:bg-brand-900/5 transition-colors"
                aria-label="Back to list"
              >
                <ArrowLeft size={18} />
              </button>
              <div className="min-w-0">
                <p className="text-[10px] font-black uppercase tracking-[0.25em] text-brand-900/40">
                  {def.label}
                </p>
                <div className="flex items-center gap-3 flex-wrap">
                  <h1 className="text-xl md:text-2xl font-sora font-black text-brand-900 tracking-tight truncate max-w-[60vw] md:max-w-xl">
                    {heading}
                  </h1>
                  <StatusBadge status={status} />
                  {dirty && (
                    <span className="text-[10px] font-black uppercase tracking-widest text-amber-600">
                      Unsaved changes
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {entryIdState && status !== 'draft' && (
                <AdminButton variant="secondary" size="sm" onClick={() => void handleUnpublish()} busy={busy === 'unpublish'} disabled={Boolean(busy)}>
                  <Undo2 size={14} /> Unpublish
                </AdminButton>
              )}
              <AdminButton
                variant="secondary"
                size="sm"
                onClick={() => void handleSave('draft')}
                busy={busy === 'draft'}
                disabled={Boolean(busy)}
              >
                <Save size={14} /> Save as draft
              </AdminButton>
              <AdminButton
                variant="dark"
                size="sm"
                onClick={() => {
                  setScheduleAt((prev) => prev || nextHourLocalInput());
                  setShowSchedule((prev) => !prev);
                }}
                disabled={Boolean(busy)}
              >
                <CalendarClock size={14} /> Schedule
              </AdminButton>
              <AdminButton
                variant="primary"
                size="sm"
                onClick={() => void handlePublishNow()}
                busy={busy === 'publish'}
                disabled={Boolean(busy)}
              >
                <Send size={14} /> {status === 'published' ? 'Update live' : 'Publish now'}
              </AdminButton>
            </div>
          </div>

          {showSchedule && (
            <div className="rounded-2xl border border-sky-200 bg-sky-50/60 p-4 flex flex-col sm:flex-row sm:items-end gap-3">
              <div className="flex-1">
                <label
                  htmlFor="schedule-at"
                  className="block text-[10px] font-black uppercase tracking-widest text-sky-900/70 mb-1.5"
                >
                  Publish date &amp; time (your local time)
                </label>
                <input
                  id="schedule-at"
                  type="datetime-local"
                  value={scheduleAt}
                  min={nowLocalInput()}
                  onChange={(event) => setScheduleAt(event.target.value)}
                  className="w-full sm:max-w-xs rounded-xl border border-sky-200 bg-white px-3 py-2 text-sm font-bold text-brand-900 outline-none focus:border-sky-400 focus:ring-2 focus:ring-sky-200"
                />
              </div>
              <div className="flex items-center gap-2">
                <AdminButton
                  variant="dark"
                  size="sm"
                  onClick={() => void handleSave('schedule')}
                  busy={busy === 'schedule'}
                  disabled={Boolean(busy)}
                >
                  <CalendarClock size={14} /> Confirm schedule
                </AdminButton>
                <AdminButton variant="ghost" size="sm" onClick={() => setShowSchedule(false)} disabled={Boolean(busy)}>
                  Cancel
                </AdminButton>
              </div>
            </div>
          )}

          {topIssueCount > 0 && (
            <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-2.5 text-xs font-bold text-red-700">
              {topIssueCount} field {topIssueCount === 1 ? 'needs' : 'need'} attention before saving. See the messages highlighted below.
            </div>
          )}
        </div>
      </div>

      <div className="px-5 md:px-8 pt-6 grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_340px] gap-6 items-start">
        {/* Form */}
        <div className="bg-white rounded-3xl border border-brand-900/10 shadow-sm p-5 md:p-8 space-y-8">
          <p className="text-xs font-medium text-brand-900/50 -mt-2">{def.description}</p>
          {def.fields.map((field) => (
            <FieldEditor
              key={field.key}
              field={field}
              value={values[field.key]}
              onChange={(nextValue) => setField(field.key, nextValue)}
              path={field.key}
              issues={issues}
              api={api}
              titleSource={
                field.type === 'slug'
                  ? String(values[def.titleField] ?? '') ||
                    String(values.name ?? '') ||
                    String(values.title ?? '')
                  : undefined
              }
            />
          ))}
        </div>

        {/* Sidebar */}
        <div className="space-y-5 xl:sticky xl:top-32">
          <div className="bg-white rounded-3xl border border-brand-900/10 shadow-sm p-5 space-y-3">
            <h2 className="text-[10px] font-black uppercase tracking-[0.25em] text-brand-900/40">
              Entry details
            </h2>
            <dl className="space-y-2 text-xs">
              <div className="flex justify-between gap-3">
                <dt className="text-brand-900/50 font-bold">Status</dt>
                <dd><StatusBadge status={status} /></dd>
              </div>
              {meta?.publishedAt && (
                <div className="flex justify-between gap-3">
                  <dt className="text-brand-900/50 font-bold">Published</dt>
                  <dd className="font-bold text-brand-900">{formatDateTime(meta.publishedAt)}</dd>
                </div>
              )}
              {status === 'scheduled' && meta?.publishAt && (
                <div className="flex justify-between gap-3">
                  <dt className="text-brand-900/50 font-bold">Goes live</dt>
                  <dd className="font-bold text-sky-700">{formatDateTime(meta.publishAt)}</dd>
                </div>
              )}
              <div className="flex justify-between gap-3">
                <dt className="text-brand-900/50 font-bold">Last updated</dt>
                <dd className="font-bold text-brand-900">{formatDateTime(meta?.updatedAt)}</dd>
              </div>
              {meta?.updatedBy && (
                <div className="flex justify-between gap-3">
                  <dt className="text-brand-900/50 font-bold">Updated by</dt>
                  <dd className="font-bold text-brand-900 truncate max-w-[180px]">{meta.updatedBy}</dd>
                </div>
              )}
              <div className="flex justify-between gap-3">
                <dt className="text-brand-900/50 font-bold">Version</dt>
                <dd className="font-bold text-brand-900">v{meta?.version ?? 0}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-brand-900/50 font-bold">Entry ID</dt>
                <dd className="font-mono text-[11px] text-brand-900/70 truncate max-w-[180px]">{entryIdState || 'Created on save'}</dd>
              </div>
            </dl>
            <p className="text-[11px] leading-relaxed font-medium text-brand-900/50 pt-2 border-t border-brand-900/5">
              {statusHint}
            </p>
            {entryIdState && (
              <div className="pt-2 border-t border-brand-900/5">
                <AdminButton
                  variant="danger"
                  size="sm"
                  onClick={() => void handleDelete()}
                  busy={busy === 'delete'}
                  disabled={Boolean(busy)}
                  className="w-full"
                >
                  <Trash2 size={14} /> Delete {def.singular.toLowerCase()}
                </AdminButton>
              </div>
            )}
          </div>

          <div className="bg-white rounded-3xl border border-brand-900/10 shadow-sm p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-[10px] font-black uppercase tracking-[0.25em] text-brand-900/40 flex items-center gap-2">
                <History size={14} /> Revision history
              </h2>
              <span className="text-[10px] font-black text-brand-900/40">{revisions.length}</span>
            </div>
            {!entryIdState ? (
              <p className="text-xs font-medium text-brand-900/40">
                Revisions are recorded once you save this entry for the first time.
              </p>
            ) : revisions.length === 0 ? (
              <p className="text-xs font-medium text-brand-900/40">No revisions recorded yet.</p>
            ) : (
              <ol className="space-y-3">
                {revisions.map((revision) => {
                  const expanded = expandedRevision === revision.id;
                  return (
                    <li key={revision.id} className="rounded-2xl border border-brand-900/10 bg-brand-50/30 p-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-xs font-black text-brand-900">{describeAction(revision.action)}</p>
                          <p className="text-[10px] font-bold uppercase tracking-widest text-brand-900/40 mt-0.5 flex items-center gap-1.5">
                            <Clock size={11} /> {timeAgo(revision.savedAt)} · v{revision.version}
                          </p>
                          <p className="text-[10px] text-brand-900/40 font-medium mt-0.5">
                            {formatDateTime(revision.savedAt)}
                          </p>
                        </div>
                        <StatusBadge status={revision.status} />
                      </div>
                      <div className="mt-2 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setExpandedRevision(expanded ? null : revision.id)}
                          className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-widest text-brand-900/60 hover:text-brand-900"
                        >
                          <Eye size={12} /> {expanded ? 'Hide snapshot' : 'View snapshot'}
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleRestore(revision)}
                          disabled={Boolean(busy)}
                          className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-brand-900 text-white px-3 py-1.5 text-[10px] font-black uppercase tracking-widest hover:bg-brand-900/90 disabled:opacity-50"
                        >
                          <RotateCcw size={11} /> Restore
                        </button>
                      </div>
                      {expanded && (
                        <pre className="mt-2 max-h-56 overflow-auto rounded-xl bg-brand-900 text-brand-50 p-3 text-[10px] leading-relaxed font-mono whitespace-pre-wrap break-words">
                          {JSON.stringify(revision.values, null, 2)}
                        </pre>
                      )}
                    </li>
                  );
                })}
              </ol>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default EntryEditor;
