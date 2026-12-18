import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  ExternalLink,
  Globe,
  Image as ImageIcon,
  Info,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  RefreshCw,
  Search,
  Settings,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  CMS_COLLECTIONS,
  getCollectionDef,
  type CmsStatus,
} from '../../functions/src/cms/schema';
import type { AdminEntry, CmsAdminApi } from '../cms/types';
import { reloadPageForCollection } from '../cms/delivery';
import { clearLocalCmsData } from '../cms/localAdapter';
import { EntryEditor } from './EntryEditor';
import { uploadAndRegisterMedia } from './mediaUtils';
import {
  AdminButton,
  CmsIcon,
  Modal,
  StatusBadge,
  formatDateTime,
  timeAgo,
} from './ui';

type ToastTone = 'success' | 'error' | 'info';
interface ToastItem {
  id: number;
  message: string;
  tone: ToastTone;
}

type Notify = (message: string, tone?: ToastTone) => void;

type StudioView =
  | { view: 'dashboard' }
  | { view: 'list'; collection: string }
  | { view: 'edit'; collection: string; entryId: string | null };

export interface AdminStudioProps {
  api: CmsAdminApi;
  userLabel: string;
  isLocal: boolean;
  firebaseAvailable: boolean;
  onSignOut?: () => void;
  onExitDemo?: () => void;
  onOpenSite?: () => void;
}

interface CollectionCounts {
  total: number;
  published: number;
  draft: number;
  scheduled: number;
}

function summarize(entries: AdminEntry[]): CollectionCounts {
  const counts: CollectionCounts = { total: entries.length, published: 0, draft: 0, scheduled: 0 };
  for (const entry of entries) {
    if (entry.status === 'published') counts.published += 1;
    else if (entry.status === 'scheduled') counts.scheduled += 1;
    else counts.draft += 1;
  }
  return counts;
}

function errorMessage(error: unknown): string {
  return error instanceof Error && error.message ? error.message : 'Something went wrong. Please try again.';
}

/* ------------------------------------------------------------------ */
/* Shell                                                               */
/* ------------------------------------------------------------------ */

export const AdminStudio: React.FC<AdminStudioProps> = ({
  api,
  userLabel,
  isLocal,
  firebaseAvailable,
  onSignOut,
  onExitDemo,
  onOpenSite,
}) => {
  const [view, setView] = useState<StudioView>({ view: 'dashboard' });
  const [allEntries, setAllEntries] = useState<Record<string, AdminEntry[]>>({});
  const [allLoading, setAllLoading] = useState(true);
  const [allError, setAllError] = useState('');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const toastId = useRef(0);

  const notify: Notify = useCallback((message, tone = 'info') => {
    const id = ++toastId.current;
    setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((toast) => toast.id !== id));
    }, tone === 'error' ? 6500 : 4000);
  }, []);

  const refreshAll = useCallback(async () => {
    setAllLoading(true);
    setAllError('');
    const settled = await Promise.allSettled(
      CMS_COLLECTIONS.map(async (def) => [def.id, await api.listEntries(def.id)] as const)
    );
    const next: Record<string, AdminEntry[]> = {};
    let failures = 0;
    for (const result of settled) {
      if (result.status === 'fulfilled') next[result.value[0]] = result.value[1];
      else failures += 1;
    }
    setAllEntries(next);
    if (failures > 0) setAllError(`${failures} collection${failures === 1 ? '' : 's'} could not be loaded.`);
    setAllLoading(false);
  }, [api]);

  const refreshOne = useCallback(
    async (collectionId: string) => {
      try {
        const entries = await api.listEntries(collectionId);
        setAllEntries((prev) => ({ ...prev, [collectionId]: entries }));
      } catch {
        /* counts refresh is best-effort */
      }
    },
    [api]
  );

  useEffect(() => {
    void refreshAll();
  }, [refreshAll]);

  const countsByCollection = useMemo(() => {
    const result: Record<string, CollectionCounts> = {};
    for (const def of CMS_COLLECTIONS) {
      result[def.id] = summarize(allEntries[def.id] || []);
    }
    return result;
  }, [allEntries]);

  const totals = useMemo(() => {
    return Object.values(countsByCollection).reduce<CollectionCounts>(
      (acc, item) => ({
        total: acc.total + item.total,
        published: acc.published + item.published,
        draft: acc.draft + item.draft,
        scheduled: acc.scheduled + item.scheduled,
      }),
      { total: 0, published: 0, draft: 0, scheduled: 0 }
    );
  }, [countsByCollection]);

  const recentEntries = useMemo(() => {
    return Object.values(allEntries)
      .flat()
      .sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')))
      .slice(0, 6);
  }, [allEntries]);

  const go = (next: StudioView) => {
    setView(next);
    setMobileNavOpen(false);
    window.scrollTo({ top: 0 });
  };

  const activeCollectionId = view.view === 'edit' || view.view === 'list' ? view.collection : null;
  const contentCollections = CMS_COLLECTIONS.filter((def) => def.id !== 'media');
  const mediaDef = CMS_COLLECTIONS.find((def) => def.id === 'media');

  const navButton = (params: {
    key: string;
    active: boolean;
    icon: React.ReactNode;
    label: string;
    badge?: number;
    onClick: () => void;
  }) => (
    <button
      key={params.key}
      type="button"
      onClick={params.onClick}
      className={`w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[13px] font-bold transition-all ${
        params.active
          ? 'bg-brand-gold text-brand-900 shadow-sm'
          : 'text-white/70 hover:text-white hover:bg-white/10'
      }`}
    >
      <span className="flex-shrink-0">{params.icon}</span>
      <span className="flex-1 truncate">{params.label}</span>
      {typeof params.badge === 'number' && params.badge > 0 && (
        <span
          className={`text-[10px] font-black rounded-full px-1.5 py-0.5 min-w-[20px] text-center ${
            params.active ? 'bg-brand-900/10 text-brand-900' : 'bg-white/10 text-white/60'
          }`}
        >
          {params.badge}
        </span>
      )}
    </button>
  );

  const sidebar = (
    <div className="flex flex-col h-full">
      <div className="px-5 pt-6 pb-5 border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-brand-gold flex items-center justify-center text-brand-900 flex-shrink-0">
            <ShieldCheck size={22} />
          </div>
          <div>
            <p className="text-white font-sora font-black tracking-tight leading-none">IWS Studio</p>
            <p className="text-[10px] font-black uppercase tracking-[0.25em] text-white/40 mt-1">
              Content command
            </p>
          </div>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        <div className="space-y-1">
          {navButton({
            key: 'dashboard',
            active: view.view === 'dashboard',
            icon: <LayoutDashboard size={16} />,
            label: 'Dashboard',
            onClick: () => go({ view: 'dashboard' }),
          })}
        </div>

        <div>
          <p className="px-3 pb-2 text-[9px] font-black uppercase tracking-[0.3em] text-white/30">Content</p>
          <div className="space-y-0.5">
            {contentCollections.map((def) =>
              navButton({
                key: def.id,
                active: activeCollectionId === def.id,
                icon: <CmsIcon name={def.icon} size={16} />,
                label: def.label,
                badge: countsByCollection[def.id]?.total,
                onClick: () => go({ view: 'list', collection: def.id }),
              })
            )}
          </div>
        </div>

        {mediaDef && (
          <div>
            <p className="px-3 pb-2 text-[9px] font-black uppercase tracking-[0.3em] text-white/30">Assets</p>
            {navButton({
              key: mediaDef.id,
              active: activeCollectionId === mediaDef.id,
              icon: <CmsIcon name={mediaDef.icon} size={16} />,
              label: mediaDef.label,
              badge: countsByCollection[mediaDef.id]?.total,
              onClick: () => go({ view: 'list', collection: 'media' }),
            })}
          </div>
        )}
      </nav>

      <div className="px-4 py-4 border-t border-white/10 space-y-3">
        <div
          className={`rounded-xl px-3 py-2.5 text-[11px] font-bold flex items-start gap-2 ${
            isLocal ? 'bg-amber-400/15 text-amber-200' : 'bg-emerald-400/15 text-emerald-200'
          }`}
        >
          {isLocal ? <AlertTriangle size={14} className="mt-0.5 flex-shrink-0" /> : <Globe size={14} className="mt-0.5 flex-shrink-0" />}
          <div className="min-w-0">
            <p className="font-black uppercase tracking-widest text-[10px]">
              {isLocal ? 'Local demo mode' : 'Live · Firebase'}
            </p>
            <p className="font-medium opacity-80 break-all mt-0.5">{userLabel}</p>
          </div>
        </div>

        {onOpenSite && (
          <button
            type="button"
            onClick={onOpenSite}
            className="w-full flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-bold text-white/60 hover:text-white hover:bg-white/10 transition-colors"
          >
            <ExternalLink size={14} /> View public site
          </button>
        )}
        {isLocal && firebaseAvailable && onExitDemo && (
          <button
            type="button"
            onClick={onExitDemo}
            className="w-full flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-bold text-white/60 hover:text-white hover:bg-white/10 transition-colors"
          >
            <Database size={14} /> Connect to live Firebase
          </button>
        )}
        {onSignOut && (
          <button
            type="button"
            onClick={onSignOut}
            className="w-full flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-bold text-white/60 hover:text-white hover:bg-white/10 transition-colors"
          >
            <LogOut size={14} /> Sign out
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#f6f7f9] text-brand-900 font-sans">
      {/* Desktop sidebar */}
      <aside className="hidden lg:block fixed inset-y-0 left-0 w-64 bg-brand-900 z-30">{sidebar}</aside>

      {/* Mobile drawer */}
      {mobileNavOpen && (
        <div className="lg:hidden fixed inset-0 z-[250]">
          <div
            className="absolute inset-0 bg-brand-900/60 backdrop-blur-sm"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="absolute inset-y-0 left-0 w-72 max-w-[85vw] bg-brand-900 shadow-2xl">
            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              className="absolute top-4 right-3 p-2 text-white/60 hover:text-white"
              aria-label="Close navigation"
            >
              <X size={20} />
            </button>
            {sidebar}
          </aside>
        </div>
      )}

      <div className="lg:pl-64">
        {/* Mobile top bar */}
        <div className="lg:hidden sticky top-0 z-20 bg-brand-900 text-white px-4 py-3 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setMobileNavOpen(true)}
            className="p-2 -ml-2 text-white/80 hover:text-white"
            aria-label="Open navigation"
          >
            <Menu size={22} />
          </button>
          <div className="flex items-center gap-2">
            <ShieldCheck size={18} className="text-brand-gold" />
            <span className="font-sora font-black tracking-tight text-sm">IWS Studio</span>
          </div>
          <span
            className={`text-[9px] font-black uppercase tracking-widest px-2 py-1 rounded-full ${
              isLocal ? 'bg-amber-400/20 text-amber-200' : 'bg-emerald-400/20 text-emerald-200'
            }`}
          >
            {isLocal ? 'Demo' : 'Live'}
          </span>
        </div>

        {view.view === 'dashboard' && (
          <DashboardView
            api={api}
            totals={totals}
            countsByCollection={countsByCollection}
            recentEntries={recentEntries}
            loading={allLoading}
            error={allError}
            refreshAll={refreshAll}
            isLocal={isLocal}
            onManage={(collectionId) => {
              if (collectionId === 'media') go({ view: 'list', collection: 'media' });
              else go({ view: 'list', collection: collectionId });
            }}
            onEdit={(collectionId, entryId) => go({ view: 'edit', collection: collectionId, entryId })}
            notify={notify}
            onDataChanged={refreshAll}
          />
        )}

        {view.view === 'list' && view.collection === 'media' && (
          <MediaLibraryView
            api={api}
            entries={allEntries.media || []}
            loading={allLoading && !allEntries.media}
            isLocal={isLocal}
            notify={notify}
            onChanged={async () => {
              await refreshOne('media');
              reloadPageForCollection('media');
            }}
            onEdit={(entryId) => go({ view: 'edit', collection: 'media', entryId })}
            onAddByUrl={() => go({ view: 'edit', collection: 'media', entryId: null })}
          />
        )}

        {view.view === 'list' && view.collection !== 'media' && (
          <CollectionListView
            api={api}
            collectionId={view.collection}
            entries={allEntries[view.collection] || []}
            loading={allLoading && !allEntries[view.collection]}
            error={allError}
            notify={notify}
            onRefresh={refreshAll}
            onEdit={(entryId) => go({ view: 'edit', collection: view.collection, entryId })}
            onChanged={async () => {
              await refreshOne(view.collection);
              reloadPageForCollection(view.collection);
            }}
          />
        )}

        {view.view === 'edit' && (
          <EntryEditor
            key={`${view.collection}:${view.entryId ?? 'new'}`}
            api={api}
            collectionId={view.collection}
            entryId={view.entryId}
            onBack={() => go({ view: 'list', collection: view.collection })}
            onSaved={(saved) => {
              void refreshOne(saved.collection);
            }}
            notify={notify}
          />
        )}
      </div>

      {/* Toasts */}
      <div className="fixed bottom-5 right-5 z-[400] flex flex-col gap-2 max-w-sm w-[calc(100vw-2.5rem)] sm:w-auto">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`flex items-start gap-2.5 rounded-2xl px-4 py-3 shadow-2xl border text-xs font-bold animate-fadeIn ${
              toast.tone === 'success'
                ? 'bg-emerald-900 text-emerald-50 border-emerald-700'
                : toast.tone === 'error'
                  ? 'bg-red-900 text-red-50 border-red-700'
                  : 'bg-brand-900 text-white border-brand-900'
            }`}
            role="status"
          >
            {toast.tone === 'success' ? (
              <CheckCircle2 size={16} className="flex-shrink-0 mt-0.5" />
            ) : toast.tone === 'error' ? (
              <AlertTriangle size={16} className="flex-shrink-0 mt-0.5" />
            ) : (
              <Info size={16} className="flex-shrink-0 mt-0.5" />
            )}
            <span className="leading-snug">{toast.message}</span>
            <button
              type="button"
              onClick={() => setToasts((prev) => prev.filter((item) => item.id !== toast.id))}
              className="ml-auto opacity-60 hover:opacity-100"
              aria-label="Dismiss notification"
            >
              <X size={14} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Dashboard                                                           */
/* ------------------------------------------------------------------ */

interface DashboardViewProps {
  api: CmsAdminApi;
  totals: CollectionCounts;
  countsByCollection: Record<string, CollectionCounts>;
  recentEntries: AdminEntry[];
  loading: boolean;
  error: string;
  refreshAll: () => Promise<void>;
  isLocal: boolean;
  onManage: (collectionId: string) => void;
  onEdit: (collectionId: string, entryId: string) => void;
  notify: Notify;
  onDataChanged: () => Promise<void>;
}

const DashboardView: React.FC<DashboardViewProps> = ({
  api,
  totals,
  countsByCollection,
  recentEntries,
  loading,
  error,
  refreshAll,
  isLocal,
  onManage,
  onEdit,
  notify,
  onDataChanged,
}) => {
  const [seedOpen, setSeedOpen] = useState(false);
  const [seedForce, setSeedForce] = useState(false);
  const [seedBusy, setSeedBusy] = useState(false);
  const [rebuildBusy, setRebuildBusy] = useState(false);

  const handleSeed = async () => {
    setSeedBusy(true);
    try {
      const result = await api.seedDefaults(seedForce);
      notify(
        `Seeded ${result.created} entr${result.created === 1 ? 'y' : 'ies'}${
          result.skipped ? `, skipped ${result.skipped}` : ''
        }.`,
        'success'
      );
      setSeedOpen(false);
      setSeedForce(false);
      await onDataChanged();
      for (const collectionId of result.collections || []) reloadPageForCollection(collectionId);
    } catch (err) {
      notify(errorMessage(err), 'error');
    } finally {
      setSeedBusy(false);
    }
  };

  const handleRebuild = async () => {
    setRebuildBusy(true);
    try {
      await api.rebuild();
      notify(
        isLocal
          ? 'Demo mode serves published entries directly — nothing to rebuild.'
          : 'Public delivery snapshots rebuilt from all published entries.',
        'success'
      );
      await refreshAll();
    } catch (err) {
      notify(errorMessage(err), 'error');
    } finally {
      setRebuildBusy(false);
    }
  };

  const handleResetDemo = () => {
    if (!window.confirm('Delete all local demo edits and reset the studio to bundled defaults?')) return;
    clearLocalCmsData();
    window.location.reload();
  };

  const stats = [
    { label: 'Total entries', value: totals.total, tone: 'text-brand-900' },
    { label: 'Published', value: totals.published, tone: 'text-emerald-600' },
    { label: 'Drafts', value: totals.draft, tone: 'text-amber-600' },
    { label: 'Scheduled', value: totals.scheduled, tone: 'text-sky-600' },
  ];

  return (
    <div className="px-5 md:px-8 py-7 md:py-9 max-w-[1400px] mx-auto space-y-7">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.3em] text-brand-900/40">Overview</p>
          <h1 className="text-3xl md:text-4xl font-sora font-black tracking-tight mt-1">Content Dashboard</h1>
          <p className="text-sm text-brand-900/50 font-medium mt-2 max-w-2xl">
            Edit every word, price, deadline and image on the Integrated Wellth Solutions website.
            Changes go live the moment you publish.
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <AdminButton variant="secondary" size="sm" onClick={() => void refreshAll()} busy={loading}>
            <RefreshCw size={14} /> Refresh
          </AdminButton>
          <AdminButton variant="dark" size="sm" onClick={() => setSeedOpen(true)}>
            <Database size={14} /> Seed bundled defaults
          </AdminButton>
        </div>
      </div>

      {isLocal && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4 flex items-start gap-3">
          <AlertTriangle size={18} className="text-amber-600 flex-shrink-0 mt-0.5" />
          <div className="text-xs leading-relaxed text-amber-900 font-medium">
            <p className="font-black uppercase tracking-widest text-[10px] mb-1">Local demo mode</p>
            You are editing a browser-local copy stored in <code className="font-mono">localStorage</code>. The
            public site on this browser shows these changes instantly, but nobody else sees them and they are not
            sent to Firebase. Seed defaults here to start customising, or connect to live Firebase to publish for
            real.
          </div>
        </div>
      )}

      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 px-5 py-3 text-xs font-bold text-red-700 flex items-center justify-between gap-3">
          <span>{error}</span>
          <AdminButton variant="secondary" size="sm" onClick={() => void refreshAll()}>
            Retry
          </AdminButton>
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat) => (
          <div key={stat.label} className="bg-white rounded-3xl border border-brand-900/10 p-5 shadow-sm">
            <p className="text-[10px] font-black uppercase tracking-widest text-brand-900/40">{stat.label}</p>
            <p className={`text-4xl font-sora font-black tracking-tight mt-1 ${stat.tone}`}>
              {loading && totals.total === 0 ? '—' : stat.value}
            </p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_380px] gap-6 items-start">
        {/* Collections */}
        <div className="bg-white rounded-3xl border border-brand-900/10 shadow-sm p-5 md:p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-sora font-black tracking-tight">Collections</h2>
            <span className="text-[10px] font-black uppercase tracking-widest text-brand-900/40">
              {CMS_COLLECTIONS.length} content types
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {CMS_COLLECTIONS.map((def) => {
              const count = countsByCollection[def.id] || { total: 0, published: 0, draft: 0, scheduled: 0 };
              return (
                <button
                  key={def.id}
                  type="button"
                  onClick={() => onManage(def.id)}
                  className="group text-left rounded-2xl border border-brand-900/10 hover:border-brand-gold hover:shadow-md transition-all p-4 flex items-start gap-3 bg-white"
                >
                  <div className="w-10 h-10 rounded-xl bg-brand-900/5 text-brand-900 flex items-center justify-center flex-shrink-0 group-hover:bg-brand-gold/20 transition-colors">
                    <CmsIcon name={def.icon} size={18} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-black text-brand-900 truncate">{def.label}</p>
                      <span className="text-[10px] font-black text-brand-900/40">{count.total}</span>
                    </div>
                    <p className="text-[11px] text-brand-900/50 font-medium leading-snug mt-0.5 line-clamp-2">
                      {def.description}
                    </p>
                    <div className="flex items-center gap-2 mt-2 flex-wrap">
                      {count.published > 0 && (
                        <span className="text-[9px] font-black uppercase tracking-widest text-emerald-700 bg-emerald-50 rounded-full px-2 py-0.5">
                          {count.published} live
                        </span>
                      )}
                      {count.draft > 0 && (
                        <span className="text-[9px] font-black uppercase tracking-widest text-amber-700 bg-amber-50 rounded-full px-2 py-0.5">
                          {count.draft} draft
                        </span>
                      )}
                      {count.scheduled > 0 && (
                        <span className="text-[9px] font-black uppercase tracking-widest text-sky-700 bg-sky-50 rounded-full px-2 py-0.5">
                          {count.scheduled} scheduled
                        </span>
                      )}
                      {count.total === 0 && (
                        <span className="text-[9px] font-black uppercase tracking-widest text-brand-900/30 bg-brand-900/5 rounded-full px-2 py-0.5">
                          Empty
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Side rail */}
        <div className="space-y-5">
          <div className="bg-white rounded-3xl border border-brand-900/10 shadow-sm p-5">
            <h2 className="text-[10px] font-black uppercase tracking-[0.25em] text-brand-900/40 mb-3">
              Recently updated
            </h2>
            {loading && recentEntries.length === 0 ? (
              <p className="text-xs font-bold text-brand-900/40">Loading…</p>
            ) : recentEntries.length === 0 ? (
              <p className="text-xs font-medium text-brand-900/50 leading-relaxed">
                Nothing here yet. Use “Seed bundled defaults” to import the current website content into the CMS.
              </p>
            ) : (
              <ul className="space-y-2.5">
                {recentEntries.map((entry) => {
                  const def = getCollectionDef(entry.collection);
                  const title = def
                    ? String(entry.values[def.titleField] ?? 'Untitled')
                    : entry.id;
                  return (
                    <li key={`${entry.collection}:${entry.id}`}>
                      <button
                        type="button"
                        onClick={() => onEdit(entry.collection, entry.id)}
                        className="w-full text-left rounded-xl px-3 py-2.5 hover:bg-brand-900/5 transition-colors flex items-start gap-3"
                      >
                        <div className="w-8 h-8 rounded-lg bg-brand-900/5 flex items-center justify-center text-brand-900/70 flex-shrink-0 mt-0.5">
                          <CmsIcon name={def?.icon || 'FileText'} size={15} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-brand-900 truncate">{title}</p>
                          <p className="text-[10px] font-medium text-brand-900/40 mt-0.5">
                            {def?.label || entry.collection} · {timeAgo(entry.updatedAt)}
                          </p>
                        </div>
                        <StatusBadge status={entry.status} />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div className="bg-white rounded-3xl border border-brand-900/10 shadow-sm p-5 space-y-4">
            <h2 className="text-[10px] font-black uppercase tracking-[0.25em] text-brand-900/40">
              Publishing tools
            </h2>
            <div className="space-y-2.5">
              <div className="rounded-xl bg-brand-50/70 px-3 py-2.5">
                <p className="text-[10px] font-black uppercase tracking-widest text-brand-900/40">Delivery mode</p>
                <p className="text-xs font-bold text-brand-900 mt-0.5">
                  {isLocal ? 'Browser demo (localStorage)' : 'Cloud (Firestore + Storage)'}
                </p>
              </div>
              <AdminButton variant="secondary" size="sm" className="w-full" onClick={() => void handleRebuild()} busy={rebuildBusy}>
                <RefreshCw size={14} /> Rebuild delivery snapshots
              </AdminButton>
              <p className="text-[11px] text-brand-900/45 font-medium leading-relaxed">
                Publishing automatically refreshes the public snapshot for that collection. Rebuild only if you
                changed data directly in the Firebase console.
              </p>
              {isLocal && (
                <AdminButton variant="danger" size="sm" className="w-full" onClick={handleResetDemo}>
                  <Trash2 size={14} /> Reset demo content
                </AdminButton>
              )}
            </div>
          </div>
        </div>
      </div>

      <Modal
        open={seedOpen}
        title="Seed bundled defaults"
        subtitle="Import the website's existing content into the CMS"
        onClose={() => !seedBusy && setSeedOpen(false)}
      >
        <div className="space-y-4">
          <p className="text-sm text-brand-900/70 font-medium leading-relaxed">
            This creates published entries from the content currently bundled with the website — services, team,
            blog insights, compliance deadlines, testimonials, FAQs, page SEO and site settings — so you can edit
            them here.
          </p>
          <ul className="text-xs text-brand-900/60 font-medium space-y-1.5 list-disc pl-5">
            <li>Collections that already have entries are left untouched unless you tick “Overwrite”.</li>
            <li>{isLocal ? 'Demo entries are stored only in this browser.' : 'Live entries are written to Firestore and immediately published.'}</li>
            <li>Each seeded entry gets an initial revision so you can restore it later.</li>
          </ul>
          {!isLocal && (
            <label className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50/60 px-4 py-3 cursor-pointer">
              <input
                type="checkbox"
                checked={seedForce}
                onChange={(event) => setSeedForce(event.target.checked)}
                className="mt-0.5 accent-red-600"
              />
              <span className="text-xs font-bold text-red-800">
                Overwrite existing entries with the same IDs (replaces edits to seeded content).
              </span>
            </label>
          )}
          <div className="flex items-center justify-end gap-2 pt-2">
            <AdminButton variant="ghost" onClick={() => setSeedOpen(false)} disabled={seedBusy}>
              Cancel
            </AdminButton>
            <AdminButton variant="primary" onClick={() => void handleSeed()} busy={seedBusy}>
              <Database size={14} /> {seedForce ? 'Overwrite & seed' : 'Seed empty collections'}
            </AdminButton>
          </div>
        </div>
      </Modal>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Collection list                                                     */
/* ------------------------------------------------------------------ */

interface CollectionListViewProps {
  api: CmsAdminApi;
  collectionId: string;
  entries: AdminEntry[];
  loading: boolean;
  error: string;
  notify: Notify;
  onRefresh: () => Promise<void>;
  onEdit: (entryId: string | null) => void;
  onChanged: () => Promise<void>;
}

const STATUS_FILTERS: Array<{ value: 'all' | CmsStatus; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'published', label: 'Published' },
  { value: 'draft', label: 'Drafts' },
  { value: 'scheduled', label: 'Scheduled' },
];

const CollectionListView: React.FC<CollectionListViewProps> = ({
  api,
  collectionId,
  entries,
  loading,
  error,
  notify,
  onRefresh,
  onEdit,
  onChanged,
}) => {
  const def = getCollectionDef(collectionId);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | CmsStatus>('all');
  const [actionBusy, setActionBusy] = useState<string | null>(null);

  const counts = useMemo(() => summarize(entries), [entries]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return entries.filter((entry) => {
      if (filter !== 'all' && entry.status !== filter) return false;
      if (!q) return true;
      const haystack = JSON.stringify(entry.values) + ' ' + entry.id;
      return haystack.toLowerCase().includes(q);
    });
  }, [entries, filter, query]);

  if (!def) {
    return <div className="p-8 text-sm font-bold text-red-600">Unknown collection “{collectionId}”.</div>;
  }

  const quickAction = async (entry: AdminEntry, action: 'publish' | 'unpublish' | 'delete') => {
    if (actionBusy) return;
    if (action === 'delete') {
      if (!window.confirm(`Delete “${String(entry.values[def.titleField] ?? entry.id)}” permanently?`)) return;
    }
    if (action === 'unpublish') {
      if (!window.confirm('Take this entry offline and move it back to draft?')) return;
    }
    setActionBusy(`${action}:${entry.id}`);
    try {
      if (action === 'publish') {
        await api.publishEntry(collectionId, entry.id);
        notify('Published — live content updated.', 'success');
      } else if (action === 'unpublish') {
        await api.unpublishEntry(collectionId, entry.id);
        notify('Moved to draft and taken offline.', 'success');
      } else {
        await api.deleteEntry(collectionId, entry.id);
        notify('Deleted.', 'success');
      }
      await onChanged();
    } catch (err) {
      notify(errorMessage(err), 'error');
    } finally {
      setActionBusy(null);
    }
  };

  /* Singleton collection (site settings) */
  if (def.singleton) {
    const entry = entries[0];
    return (
      <div className="px-5 md:px-8 py-7 md:py-9 max-w-4xl mx-auto space-y-6">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.3em] text-brand-900/40">Collection</p>
          <h1 className="text-3xl font-sora font-black tracking-tight mt-1 flex items-center gap-3">
            <CmsIcon name={def.icon} size={26} /> {def.label}
          </h1>
          <p className="text-sm text-brand-900/50 font-medium mt-2">{def.description}</p>
        </div>

        {error && (
          <div className="rounded-2xl border border-red-200 bg-red-50 px-5 py-3 text-xs font-bold text-red-700 flex items-center justify-between gap-3">
            <span>{error}</span>
            <AdminButton variant="secondary" size="sm" onClick={() => void onRefresh()}>Retry</AdminButton>
          </div>
        )}

        <div className="bg-white rounded-3xl border border-brand-900/10 shadow-sm p-6 md:p-8">
          {loading ? (
            <p className="text-xs font-black uppercase tracking-widest text-brand-900/40">Loading…</p>
          ) : entry ? (
            <div className="space-y-5">
              <div className="flex items-start justify-between gap-4 flex-wrap">
                <div>
                  <p className="text-[10px] font-black uppercase tracking-widest text-brand-900/40">Active settings</p>
                  <h2 className="text-2xl font-sora font-black tracking-tight mt-1">
                    {String(entry.values.brandName ?? 'Site Settings')}
                  </h2>
                  <p className="text-sm text-brand-900/50 font-medium mt-1">
                    {String(entry.values.tagline ?? '')}
                  </p>
                </div>
                <StatusBadge status={entry.status} />
              </div>
              <dl className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                <div className="rounded-2xl bg-brand-50/70 p-4">
                  <dt className="text-[10px] font-black uppercase tracking-widest text-brand-900/40">Contact email</dt>
                  <dd className="font-bold text-brand-900 mt-1 break-all">{String(entry.values.contactEmail ?? '—')}</dd>
                </div>
                <div className="rounded-2xl bg-brand-50/70 p-4">
                  <dt className="text-[10px] font-black uppercase tracking-widest text-brand-900/40">Contact phone</dt>
                  <dd className="font-bold text-brand-900 mt-1">{String(entry.values.contactPhone ?? '—')}</dd>
                </div>
                <div className="rounded-2xl bg-brand-50/70 p-4">
                  <dt className="text-[10px] font-black uppercase tracking-widest text-brand-900/40">Last updated</dt>
                  <dd className="font-bold text-brand-900 mt-1">{formatDateTime(entry.updatedAt)}</dd>
                </div>
              </dl>
              <div className="flex items-center gap-3 flex-wrap">
                <AdminButton variant="primary" onClick={() => onEdit(entry.id)}>
                  <Settings size={14} /> Edit site settings
                </AdminButton>
                {entry.status !== 'published' && (
                  <AdminButton
                    variant="dark"
                    onClick={() => void quickAction(entry, 'publish')}
                    busy={actionBusy === `publish:${entry.id}`}
                  >
                    Publish now
                  </AdminButton>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <p className="text-sm text-brand-900/60 font-medium">
                Site settings have not been saved yet. The public site is using the bundled defaults.
              </p>
              <AdminButton variant="primary" onClick={() => onEdit(null)}>
                <Settings size={15} /> Open settings editor
              </AdminButton>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="px-5 md:px-8 py-7 md:py-9 max-w-[1200px] mx-auto space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.3em] text-brand-900/40">Collection</p>
          <h1 className="text-3xl font-sora font-black tracking-tight mt-1 flex items-center gap-3">
            <CmsIcon name={def.icon} size={26} /> {def.label}
          </h1>
          <p className="text-sm text-brand-900/50 font-medium mt-2 max-w-2xl">{def.description}</p>
        </div>
        <AdminButton variant="primary" onClick={() => onEdit(null)}>
          <Plus size={15} /> New {def.singular.toLowerCase()}
        </AdminButton>
      </div>

      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 px-5 py-3 text-xs font-bold text-red-700 flex items-center justify-between gap-3">
          <span>{error}</span>
          <AdminButton variant="secondary" size="sm" onClick={() => void onRefresh()}>Retry</AdminButton>
        </div>
      )}

      <div className="bg-white rounded-3xl border border-brand-900/10 shadow-sm p-4 md:p-5 space-y-4">
        <div className="flex flex-col md:flex-row gap-3 md:items-center">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-brand-900/35" />
            <input
              type="text"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={`Search ${def.label.toLowerCase()}…`}
              className="w-full rounded-full border border-brand-900/10 bg-brand-50/50 pl-11 pr-4 py-2.5 text-sm font-medium text-brand-900 outline-none focus:border-brand-gold focus:ring-2 focus:ring-brand-gold/30"
            />
          </div>
          <div className="flex items-center gap-1.5 flex-wrap">
            {STATUS_FILTERS.map((item) => {
              const count =
                item.value === 'all' ? counts.total : counts[item.value as keyof CollectionCounts];
              return (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => setFilter(item.value)}
                  className={`rounded-full px-3.5 py-2 text-[10px] font-black uppercase tracking-widest transition-colors ${
                    filter === item.value
                      ? 'bg-brand-900 text-white'
                      : 'bg-brand-900/5 text-brand-900/55 hover:bg-brand-900/10'
                  }`}
                >
                  {item.label} <span className="opacity-60">{count}</span>
                </button>
              );
            })}
          </div>
        </div>

        {loading ? (
          <div className="py-16 text-center text-xs font-black uppercase tracking-widest text-brand-900/40">
            Loading {def.label.toLowerCase()}…
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-16 text-center space-y-3">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-brand-900/5 flex items-center justify-center text-brand-900/30">
              <CmsIcon name={def.icon} size={24} />
            </div>
            {entries.length === 0 ? (
              <>
                <p className="text-sm font-bold text-brand-900/60">No {def.label.toLowerCase()} yet.</p>
                <p className="text-xs text-brand-900/40 font-medium max-w-md mx-auto">
                  Create your first {def.singular.toLowerCase()}, or import the website's bundled content from
                  the Dashboard.
                </p>
                <AdminButton variant="primary" size="sm" onClick={() => onEdit(null)}>
                  <Plus size={14} /> New {def.singular.toLowerCase()}
                </AdminButton>
              </>
            ) : (
              <p className="text-sm font-bold text-brand-900/60">Nothing matches your search or filter.</p>
            )}
          </div>
        ) : (
          <ul className="divide-y divide-brand-900/5">
            {filtered.map((entry) => {
              const title = String(entry.values[def.titleField] ?? 'Untitled');
              const subtitle = def.subtitleField ? String(entry.values[def.subtitleField] ?? '') : '';
              const publishing = actionBusy?.endsWith(`:${entry.id}`) || false;
              return (
                <li key={entry.id} className="py-4 flex flex-col md:flex-row md:items-center gap-3 md:gap-4">
                  <button
                    type="button"
                    onClick={() => onEdit(entry.id)}
                    className="flex items-start gap-3 text-left flex-1 min-w-0 group"
                  >
                    <div className="w-10 h-10 rounded-xl bg-brand-900/5 flex items-center justify-center text-brand-900/70 flex-shrink-0 group-hover:bg-brand-gold/25 transition-colors">
                      <CmsIcon name={def.icon} size={18} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-black text-brand-900 truncate group-hover:text-brand-gold transition-colors">
                        {title}
                      </p>
                      <div className="flex items-center gap-2 flex-wrap mt-1">
                        <StatusBadge status={entry.status} />
                        {subtitle && (
                          <span className="text-[11px] font-bold text-brand-900/40 truncate max-w-[260px]">
                            {subtitle}
                          </span>
                        )}
                        <span className="text-[10px] font-bold text-brand-900/30">
                          Updated {timeAgo(entry.updatedAt)}
                        </span>
                        {entry.status === 'scheduled' && entry.publishAt && (
                          <span className="text-[10px] font-bold text-sky-600">
                            goes live {formatDateTime(entry.publishAt)}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                  <div className="flex items-center gap-1.5 flex-shrink-0 pl-[52px] md:pl-0">
                    {entry.status !== 'published' && (
                      <AdminButton
                        variant="secondary"
                        size="sm"
                        onClick={() => void quickAction(entry, 'publish')}
                        busy={actionBusy === `publish:${entry.id}`}
                        disabled={publishing}
                      >
                        Publish
                      </AdminButton>
                    )}
                    {entry.status !== 'draft' && (
                      <AdminButton
                        variant="ghost"
                        size="sm"
                        onClick={() => void quickAction(entry, 'unpublish')}
                        busy={actionBusy === `unpublish:${entry.id}`}
                        disabled={publishing}
                      >
                        Unpublish
                      </AdminButton>
                    )}
                    <button
                      type="button"
                      onClick={() => void quickAction(entry, 'delete')}
                      disabled={publishing}
                      className="p-2 rounded-full text-red-500 hover:bg-red-50 transition-colors disabled:opacity-40"
                      aria-label={`Delete ${title}`}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Media library                                                       */
/* ------------------------------------------------------------------ */

interface MediaLibraryViewProps {
  api: CmsAdminApi;
  entries: AdminEntry[];
  loading: boolean;
  isLocal: boolean;
  notify: Notify;
  onChanged: () => Promise<void>;
  onEdit: (entryId: string) => void;
  onAddByUrl: () => void;
}

const MediaLibraryView: React.FC<MediaLibraryViewProps> = ({
  api,
  entries,
  loading,
  isLocal,
  notify,
  onChanged,
  onEdit,
  onAddByUrl,
}) => {
  const [query, setQuery] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadLabel, setUploadLabel] = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return entries;
    return entries.filter((entry) =>
      `${String(entry.values.title ?? '')} ${String(entry.values.alt ?? '')} ${String(entry.values.type ?? '')}`
        .toLowerCase()
        .includes(q)
    );
  }, [entries, query]);

  const handleUpload = async (files: FileList | null) => {
    if (!files || files.length === 0 || uploading) return;
    const list = Array.from(files);
    setUploading(true);
    let uploaded = 0;
    const errors: string[] = [];
    try {
      for (let i = 0; i < list.length; i += 1) {
        setUploadLabel(`Uploading ${i + 1} of ${list.length}…`);
        try {
          await uploadAndRegisterMedia(api, list[i]);
          uploaded += 1;
        } catch (err) {
          errors.push(`${list[i].name}: ${errorMessage(err)}`);
        }
      }
      if (uploaded > 0) {
        notify(`${uploaded} file${uploaded === 1 ? '' : 's'} uploaded to the media library.`, 'success');
        await onChanged();
      }
      if (errors.length > 0) notify(errors[0], 'error');
    } finally {
      setUploading(false);
      setUploadLabel('');
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleCopy = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      notify('URL copied to clipboard.', 'success');
    } catch {
      notify('Could not copy automatically — open the asset to copy its URL.', 'error');
    }
  };

  const handleDelete = async (entry: AdminEntry) => {
    if (deletingId) return;
    if (!window.confirm(`Delete “${String(entry.values.title ?? 'this asset')}” from the media library?`)) return;
    setDeletingId(entry.id);
    try {
      await api.deleteEntry('media', entry.id);
      notify('Asset deleted.', 'success');
      await onChanged();
    } catch (err) {
      notify(errorMessage(err), 'error');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="px-5 md:px-8 py-7 md:py-9 max-w-[1300px] mx-auto space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.3em] text-brand-900/40">Assets</p>
          <h1 className="text-3xl font-sora font-black tracking-tight mt-1 flex items-center gap-3">
            <ImageIcon size={26} /> Media Library
          </h1>
          <p className="text-sm text-brand-900/50 font-medium mt-2 max-w-2xl">
            Upload and organise images, documents and video used across the website. Any image field in the
            studio can pick from this library.
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <AdminButton variant="secondary" onClick={onAddByUrl}>
            <Plus size={14} /> Add by URL
          </AdminButton>
          <AdminButton variant="primary" onClick={() => fileInputRef.current?.click()} busy={uploading}>
            <Upload size={14} /> {uploading ? uploadLabel || 'Uploading…' : 'Upload files'}
          </AdminButton>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/*,application/pdf,video/*"
            className="hidden"
            onChange={(event) => void handleUpload(event.target.files)}
          />
        </div>
      </div>

      {isLocal && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 px-5 py-3 text-xs text-amber-900 font-medium flex items-start gap-2.5">
          <AlertTriangle size={16} className="flex-shrink-0 mt-0.5 text-amber-600" />
          <span>
            Demo mode compresses uploaded images and stores them in this browser only. For large files or
            documents, connect to live Firebase.
          </span>
        </div>
      )}

      <div className="relative max-w-md">
        <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-brand-900/35" />
        <input
          type="text"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search media by title or alt text…"
          className="w-full rounded-full border border-brand-900/10 bg-white pl-11 pr-4 py-2.5 text-sm font-medium text-brand-900 outline-none focus:border-brand-gold focus:ring-2 focus:ring-brand-gold/30"
        />
      </div>

      {loading ? (
        <div className="py-20 text-center text-xs font-black uppercase tracking-widest text-brand-900/40">
          Loading media library…
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-3xl border border-dashed border-brand-900/15 py-20 text-center space-y-3">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-brand-900/5 flex items-center justify-center text-brand-900/30">
            <ImageIcon size={24} />
          </div>
          <p className="text-sm font-bold text-brand-900/60">
            {entries.length === 0 ? 'No media assets yet.' : 'No media matches your search.'}
          </p>
          <p className="text-xs text-brand-900/40 font-medium">
            Upload files or add an asset by URL to start building your library.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map((entry) => {
            const title = String(entry.values.title ?? 'Untitled');
            const url = String(entry.values.url ?? '');
            const type = String(entry.values.type ?? 'image');
            return (
              <div
                key={entry.id}
                className="bg-white rounded-3xl border border-brand-900/10 shadow-sm overflow-hidden flex flex-col"
              >
                <div className="aspect-[4/3] bg-brand-50 flex items-center justify-center overflow-hidden">
                  {type === 'image' && url ? (
                    <img src={url} alt={String(entry.values.alt ?? title)} className="w-full h-full object-cover" />
                  ) : (
                    <div className="text-center">
                      <ImageIcon size={26} className="mx-auto text-brand-900/25" />
                      <p className="text-[10px] font-black uppercase tracking-widest text-brand-900/35 mt-2">
                        {type}
                      </p>
                    </div>
                  )}
                </div>
                <div className="p-4 flex flex-col gap-3 flex-1">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-black text-brand-900 leading-snug break-words">{title}</p>
                      <StatusBadge status={entry.status} />
                    </div>
                    <p className="text-[10px] font-bold text-brand-900/35 uppercase tracking-widest mt-1">
                      {type} · updated {timeAgo(entry.updatedAt)}
                    </p>
                  </div>
                  <div className="mt-auto flex items-center gap-1.5 flex-wrap">
                    <AdminButton variant="secondary" size="sm" onClick={() => void handleCopy(url)}>
                      Copy URL
                    </AdminButton>
                    <AdminButton variant="ghost" size="sm" onClick={() => onEdit(entry.id)}>
                      Edit
                    </AdminButton>
                    <button
                      type="button"
                      onClick={() => void handleDelete(entry)}
                      disabled={deletingId === entry.id}
                      className="ml-auto p-2 rounded-full text-red-500 hover:bg-red-50 transition-colors disabled:opacity-40"
                      aria-label={`Delete ${title}`}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default AdminStudio;
