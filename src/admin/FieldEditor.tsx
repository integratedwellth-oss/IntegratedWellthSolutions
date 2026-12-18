import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  Image as ImageIcon,
  ImagePlus,
  Library,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import type {
  FieldDef,
  ValidationIssue,
} from '../../functions/src/cms/schema';
import { slugify } from '../../functions/src/cms/schema';
import type { CmsAdminApi } from '../cms/types';
import { Markdown } from '../cms/markdown';
import { AdminButton, Modal, StatusBadge, issuesForPath } from './ui';
import { uploadAndRegisterMedia } from './mediaUtils';

export interface FieldEditorProps {
  field: FieldDef;
  value: unknown;
  onChange: (value: unknown) => void;
  path: string;
  issues: ValidationIssue[];
  api: CmsAdminApi;
  titleSource?: string;
}

const INPUT_CLASS =
  'w-full rounded-2xl border border-brand-900/15 bg-white px-4 py-3 text-sm font-medium text-brand-900 placeholder:text-brand-900/30 outline-none transition-all focus:border-brand-gold focus:ring-2 focus:ring-brand-gold/30';

function FieldLabel({
  field,
  htmlFor,
  extra,
}: {
  field: FieldDef;
  htmlFor?: string;
  extra?: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-3 mb-1.5">
      <label
        htmlFor={htmlFor}
        className="block text-[11px] font-black uppercase tracking-widest text-brand-900/70"
      >
        {field.label}
        {field.required && <span className="text-red-500 ml-1" aria-hidden="true">*</span>}
      </label>
      {extra}
    </div>
  );
}

function FieldMessages({ messages }: { messages: string[] }) {
  if (messages.length === 0) return null;
  return (
    <div className="mt-2 space-y-1">
      {messages.map((message, index) => (
        <p key={index} className="text-xs font-bold text-red-600">
          {message}
        </p>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Image field with library picker + upload                            */
/* ------------------------------------------------------------------ */

interface MediaEntryValues {
  title?: string;
  url?: string;
  alt?: string;
  type?: string;
  tags?: string[];
}

const ImageFieldEditor: React.FC<{
  field: FieldDef;
  value: unknown;
  onChange: (value: unknown) => void;
  path: string;
  issues: ValidationIssue[];
  api: CmsAdminApi;
}> = ({ field, value, onChange, path, issues, api }) => {
  const url = typeof value === 'string' ? value : '';
  const [pickerOpen, setPickerOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [broken, setBroken] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const inputId = `field-${path.replace(/[^a-zA-Z0-9_-]/g, '-')}`;

  useEffect(() => {
    setBroken(false);
  }, [url]);

  const handleFile = async (file: File | null | undefined) => {
    if (!file) return;
    setUploadError('');
    setUploading(true);
    try {
      const { url: uploadedUrl } = await uploadAndRegisterMedia(api, file);
      onChange(uploadedUrl);
      setPickerOpen(false);
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : 'Upload failed.');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div>
      <FieldLabel
        field={field}
        htmlFor={inputId}
        extra={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPickerOpen(true)}
              className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-brand-900/60 hover:text-brand-900 transition-colors"
            >
              <Library size={13} /> Library
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-brand-900/60 hover:text-brand-900 transition-colors disabled:opacity-50"
            >
              <Upload size={13} /> {uploading ? 'Uploading…' : 'Upload'}
            </button>
          </div>
        }
      />
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(event) => void handleFile(event.target.files?.[0])}
      />
      <div className="flex gap-3 items-start">
        <div className="w-24 h-24 rounded-2xl border border-dashed border-brand-900/20 bg-brand-50 flex items-center justify-center overflow-hidden flex-shrink-0">
          {url && !broken ? (
            <img
              src={url}
              alt=""
              className="w-full h-full object-cover"
              onError={() => setBroken(true)}
            />
          ) : (
            <ImageIcon size={22} className="text-brand-900/25" />
          )}
        </div>
        <div className="flex-1 min-w-0">
          <input
            id={inputId}
            type="text"
            value={url}
            onChange={(event) => onChange(event.target.value)}
            placeholder={field.placeholder || 'https://… or upload an image'}
            className={INPUT_CLASS}
          />
          <p className="text-[11px] text-brand-900/40 font-medium mt-1.5">
            Paste an image URL, pick from the library, or upload a new file.
          </p>
        </div>
      </div>
      {uploadError && <p className="mt-2 text-xs font-bold text-red-600">{uploadError}</p>}
      <FieldMessages messages={issuesForPath(issues, path)} />
      <MediaPickerModal
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        api={api}
        onSelect={(selectedUrl) => {
          onChange(selectedUrl);
          setPickerOpen(false);
        }}
      />
    </div>
  );
};

const MediaPickerModal: React.FC<{
  open: boolean;
  onClose: () => void;
  api: CmsAdminApi;
  onSelect: (url: string) => void;
}> = ({ open, onClose, api, onSelect }) => {
  const [items, setItems] = useState<
    Array<{ id: string; status: 'draft' | 'published' | 'scheduled'; values: MediaEntryValues }>
  >([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [uploading, setUploading] = useState(false);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const entries = await api.listEntries('media');
      setItems(entries.map((entry) => ({ id: entry.id, status: entry.status, values: entry.values as MediaEntryValues })));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load the media library.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter((item) => {
      const haystack = `${item.values.title || ''} ${item.values.alt || ''} ${(item.values.tags || []).join(' ')}`;
      return haystack.toLowerCase().includes(q);
    });
  }, [items, query]);

  const handleUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploading(true);
    setError('');
    try {
      for (const file of Array.from(files)) {
        await uploadAndRegisterMedia(api, file);
      }
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <Modal open={open} title="Media Library" subtitle="Pick an asset for this field" onClose={onClose} wide>
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search media…"
            className={INPUT_CLASS}
          />
          <label className="inline-flex items-center justify-center gap-2 rounded-full bg-brand-900 text-white px-5 py-3 text-xs font-black uppercase tracking-widest cursor-pointer hover:bg-brand-900/90 transition-colors whitespace-nowrap">
            <Upload size={14} /> {uploading ? 'Uploading…' : 'Upload files'}
            <input
              type="file"
              multiple
              accept="image/*,application/pdf,video/*"
              className="hidden"
              onChange={(event) => void handleUpload(event.target.files)}
              disabled={uploading}
            />
          </label>
        </div>
        {error && <p className="text-sm font-bold text-red-600">{error}</p>}
        {loading ? (
          <div className="py-16 text-center text-brand-900/40 text-sm font-bold uppercase tracking-widest">
            Loading library…
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-16 text-center text-brand-900/40 text-sm font-bold">
            No media assets yet. Upload your first file above.
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
            {filtered.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => item.values.url && onSelect(item.values.url)}
                className="group text-left rounded-2xl border border-brand-900/10 hover:border-brand-gold bg-white overflow-hidden transition-all hover:shadow-lg"
              >
                <div className="aspect-square bg-brand-50 flex items-center justify-center overflow-hidden">
                  {String(item.values.type) === 'image' && item.values.url ? (
                    <img
                      src={item.values.url}
                      alt={item.values.alt || item.values.title || ''}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                    />
                  ) : (
                    <ImagePlus size={26} className="text-brand-900/25" />
                  )}
                </div>
                <div className="p-3">
                  <p className="text-xs font-bold text-brand-900 truncate">{item.values.title || 'Untitled'}</p>
                  <div className="mt-1.5 flex items-center justify-between gap-2">
                    <span className="text-[10px] uppercase tracking-widest font-black text-brand-900/40">
                      {item.values.type || 'file'}
                    </span>
                    <StatusBadge status={item.status} />
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </Modal>
  );
};

/* ------------------------------------------------------------------ */
/* Repeater field                                                      */
/* ------------------------------------------------------------------ */

const RepeaterFieldEditor: React.FC<{
  field: FieldDef;
  value: unknown;
  onChange: (value: unknown) => void;
  path: string;
  issues: ValidationIssue[];
  api: CmsAdminApi;
}> = ({ field, value, onChange, path, issues, api }) => {
  const items = Array.isArray(value) ? (value as Array<Record<string, unknown>>) : [];
  const [collapsed, setCollapsed] = useState<Record<number, boolean>>({});
  const maxItems = field.maxItems ?? 100;

  const updateItem = (index: number, key: string, nextValue: unknown) => {
    const next = items.map((item, i) => {
      if (i !== index) return item;
      const copy: Record<string, unknown> = { ...(item || {}) };
      if (nextValue === undefined || nextValue === '') delete copy[key];
      else copy[key] = nextValue;
      return copy;
    });
    onChange(next);
  };

  const move = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  };

  const remove = (index: number) => {
    onChange(items.filter((_, i) => i !== index));
  };

  const add = () => {
    if (items.length >= maxItems) return;
    onChange([...items, {}]);
    setCollapsed((prev) => ({ ...prev, [items.length]: false }));
  };

  return (
    <div>
      <FieldLabel field={field} />
      {field.help && <p className="text-[11px] text-brand-900/40 font-medium mb-2">{field.help}</p>}
      <div className="space-y-3">
        {items.map((item, index) => {
          const isCollapsed = collapsed[index] === true;
          const itemPath = `${path}[${index}]`;
          const itemIssues = issues.filter((issue) => issue.path.startsWith(itemPath));
          const label = field.itemLabel || 'Item';
          const preview =
            String(
              item?.[(field.fields && field.fields[0]?.key) || 'label'] ??
                item?.['title'] ??
                item?.['label'] ??
                ''
            ) || '';
          return (
            <div
              key={index}
              className={`rounded-2xl border bg-brand-50/40 ${
                itemIssues.length > 0 ? 'border-red-300' : 'border-brand-900/10'
              }`}
            >
              <div className="flex items-center justify-between gap-2 px-4 py-2.5">
                <button
                  type="button"
                  onClick={() => setCollapsed((prev) => ({ ...prev, [index]: !isCollapsed }))}
                  className="flex items-center gap-2 text-left min-w-0"
                >
                  {isCollapsed ? (
                    <ChevronRight size={15} className="text-brand-900/50 flex-shrink-0" />
                  ) : (
                    <ChevronDown size={15} className="text-brand-900/50 flex-shrink-0" />
                  )}
                  <span className="text-xs font-black uppercase tracking-widest text-brand-900/70 truncate">
                    {label} {index + 1}
                    {preview ? ` — ${preview}` : ''}
                  </span>
                </button>
                <div className="flex items-center gap-1 flex-shrink-0">
                  <button
                    type="button"
                    onClick={() => move(index, -1)}
                    disabled={index === 0}
                    className="p-1.5 rounded-lg text-brand-900/50 hover:text-brand-900 hover:bg-white disabled:opacity-30"
                    aria-label={`Move ${label} up`}
                  >
                    <ArrowUp size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => move(index, 1)}
                    disabled={index === items.length - 1}
                    className="p-1.5 rounded-lg text-brand-900/50 hover:text-brand-900 hover:bg-white disabled:opacity-30"
                    aria-label={`Move ${label} down`}
                  >
                    <ArrowDown size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => remove(index)}
                    className="p-1.5 rounded-lg text-red-500 hover:bg-red-50"
                    aria-label={`Remove ${label}`}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
              {!isCollapsed && (
                <div className="px-4 pb-4 pt-1 space-y-4 border-t border-brand-900/5">
                  {(field.fields || []).map((child) => (
                    <FieldEditor
                      key={child.key}
                      field={child}
                      value={item?.[child.key]}
                      onChange={(nextValue) => updateItem(index, child.key, nextValue)}
                      path={`${itemPath}.${child.key}`}
                      issues={issues}
                      api={api}
                    />
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
      <div className="mt-3">
        <AdminButton
          type="button"
          variant="secondary"
          size="sm"
          onClick={add}
          disabled={items.length >= maxItems}
        >
          <Plus size={14} /> Add {field.itemLabel || 'item'}
        </AdminButton>
      </div>
      <FieldMessages messages={issuesForPath(issues, path)} />
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Main recursive field renderer                                       */
/* ------------------------------------------------------------------ */

export const FieldEditor: React.FC<FieldEditorProps> = ({
  field,
  value,
  onChange,
  path,
  issues,
  api,
  titleSource,
}) => {
  const id = `field-${path.replace(/[^a-zA-Z0-9_-]/g, '-')}`;
  const messages = issuesForPath(issues, path);

  if (field.type === 'image') {
    return (
      <ImageFieldEditor
        field={field}
        value={value}
        onChange={onChange}
        path={path}
        issues={issues}
        api={api}
      />
    );
  }

  if (field.type === 'object') {
    const record = typeof value === 'object' && value !== null && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : {};
    return (
      <div>
        <FieldLabel field={field} />
        <div
          className={`rounded-2xl border p-4 md:p-5 space-y-4 bg-brand-50/30 ${
            messages.length > 0 && !(field.fields || []).some((f) => issuesForPath(issues, `${path}.${f.key}`).length > 0)
              ? 'border-red-300'
              : 'border-brand-900/10'
          }`}
        >
          {(field.fields || []).map((child) => (
            <FieldEditor
              key={child.key}
              field={child}
              value={record[child.key]}
              onChange={(nextValue) => {
                const next: Record<string, unknown> = { ...record };
                if (nextValue === undefined) delete next[child.key];
                else next[child.key] = nextValue;
                onChange(next);
              }}
              path={`${path}.${child.key}`}
              issues={issues}
              api={api}
            />
          ))}
        </div>
        <FieldMessages messages={messages} />
      </div>
    );
  }

  if (field.type === 'repeater') {
    return (
      <RepeaterFieldEditor
        field={field}
        value={value}
        onChange={onChange}
        path={path}
        issues={issues}
        api={api}
      />
    );
  }

  const errorRing = messages.length > 0 ? 'border-red-300 ring-2 ring-red-100' : '';

  switch (field.type) {
    case 'textarea':
      return (
        <div>
          <FieldLabel field={field} htmlFor={id} />
          <textarea
            id={id}
            value={typeof value === 'string' ? value : ''}
            onChange={(event) => onChange(event.target.value)}
            placeholder={field.placeholder}
            rows={4}
            className={`${INPUT_CLASS} ${errorRing} leading-relaxed resize-y`}
          />
          <FieldHelp field={field} value={value} />
          <FieldMessages messages={messages} />
        </div>
      );

    case 'markdown':
      return (
        <MarkdownFieldEditor
          field={field}
          value={value}
          onChange={onChange}
          path={path}
          messages={messages}
        />
      );

    case 'number': {
      const numeric = typeof value === 'number' ? value : value === 0 ? 0 : '';
      return (
        <div>
          <FieldLabel field={field} htmlFor={id} />
          <input
            id={id}
            type="number"
            value={Number.isNaN(numeric as number) ? '' : numeric}
            min={field.min}
            max={field.max}
            step="any"
            onChange={(event) => {
              const raw = event.target.value;
              onChange(raw === '' ? undefined : Number(raw));
            }}
            placeholder={field.placeholder}
            className={`${INPUT_CLASS} ${errorRing}`}
          />
          <FieldHelp field={field} value={value} />
          <FieldMessages messages={messages} />
        </div>
      );
    }

    case 'boolean': {
      return (
        <div>
          <label
            htmlFor={id}
            className="flex items-center justify-between gap-4 rounded-2xl border border-brand-900/10 bg-brand-50/40 px-4 py-3 cursor-pointer"
          >
            <span>
              <span className="block text-[11px] font-black uppercase tracking-widest text-brand-900/70">
                {field.label}
              </span>
              {field.help && (
                <span className="block text-[11px] text-brand-900/40 font-medium mt-0.5">{field.help}</span>
              )}
            </span>
            <span
              className={`relative w-11 h-6 rounded-full transition-colors flex-shrink-0 ${
                value === true ? 'bg-brand-900' : 'bg-brand-900/15'
              }`}
            >
              <input
                id={id}
                type="checkbox"
                checked={value === true}
                onChange={(event) => onChange(event.target.checked)}
                className="sr-only"
              />
              <span
                className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${
                  value === true ? 'translate-x-5' : ''
                }`}
              />
            </span>
          </label>
          <FieldMessages messages={messages} />
        </div>
      );
    }

    case 'select': {
      const options = field.options || [];
      const current = typeof value === 'string' ? value : '';
      return (
        <div>
          <FieldLabel field={field} htmlFor={id} />
          <select
            id={id}
            value={current}
            onChange={(event) => onChange(event.target.value === '' ? undefined : event.target.value)}
            className={`${INPUT_CLASS} ${errorRing} appearance-none`}
          >
            {!field.required && <option value="">— None —</option>}
            {field.required && !current && <option value="">Select…</option>}
            {options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <FieldHelp field={field} value={value} />
          <FieldMessages messages={messages} />
        </div>
      );
    }

    case 'list': {
      const listValue = Array.isArray(value) ? (value as unknown[]).map(String) : [];
      return (
        <div>
          <FieldLabel field={field} htmlFor={id} />
          <textarea
            id={id}
            value={listValue.join('\n')}
            onChange={(event) => {
              const lines = event.target.value.split('\n');
              onChange(lines);
            }}
            rows={Math.min(10, Math.max(3, listValue.length + 1))}
            placeholder={field.placeholder || 'One item per line'}
            className={`${INPUT_CLASS} ${errorRing} leading-relaxed resize-y`}
          />
          <p className="text-[11px] text-brand-900/40 font-medium mt-1.5">
            One item per line. {listValue.filter((line) => line.trim()).length} item(s) — empty lines are ignored on save.
          </p>
          <FieldMessages messages={messages} />
        </div>
      );
    }

    case 'date':
      return (
        <div>
          <FieldLabel field={field} htmlFor={id} />
          <input
            id={id}
            type="date"
            value={typeof value === 'string' ? value : ''}
            onChange={(event) => onChange(event.target.value || undefined)}
            className={`${INPUT_CLASS} ${errorRing}`}
          />
          <FieldHelp field={field} value={value} />
          <FieldMessages messages={messages} />
        </div>
      );

    case 'datetime':
      return (
        <div>
          <FieldLabel field={field} htmlFor={id} />
          <input
            id={id}
            type="datetime-local"
            value={typeof value === 'string' ? value : ''}
            onChange={(event) => onChange(event.target.value || undefined)}
            className={`${INPUT_CLASS} ${errorRing}`}
          />
          <FieldHelp field={field} value={value} />
          <FieldMessages messages={messages} />
        </div>
      );

    case 'slug':
      return (
        <div>
          <FieldLabel
            field={field}
            htmlFor={id}
            extra={
              titleSource ? (
                <button
                  type="button"
                  onClick={() => onChange(slugify(titleSource))}
                  className="text-[10px] font-black uppercase tracking-widest text-brand-900/60 hover:text-brand-900 transition-colors"
                >
                  Generate from title
                </button>
              ) : undefined
            }
          />
          <input
            id={id}
            type="text"
            value={typeof value === 'string' ? value : ''}
            onChange={(event) => onChange(event.target.value.toLowerCase())}
            placeholder={field.placeholder || 'lowercase-slug'}
            className={`${INPUT_CLASS} ${errorRing} font-mono`}
          />
          <FieldHelp field={field} value={value} />
          <FieldMessages messages={messages} />
        </div>
      );

    case 'text':
    case 'url':
    case 'email':
    default: {
      const inputType = field.type === 'email' ? 'email' : field.type === 'url' ? 'url' : 'text';
      return (
        <div>
          <FieldLabel field={field} htmlFor={id} />
          <input
            id={id}
            type={inputType}
            value={typeof value === 'string' ? value : ''}
            onChange={(event) => onChange(event.target.value === '' ? undefined : event.target.value)}
            placeholder={field.placeholder}
            className={`${INPUT_CLASS} ${errorRing}`}
          />
          <FieldHelp field={field} value={value} />
          <FieldMessages messages={messages} />
        </div>
      );
    }
  }
};

function FieldHelp({ field, value }: { field: FieldDef; value: unknown }) {
  const length = typeof value === 'string' ? value.length : 0;
  if (!field.help && !field.maxLength) return null;
  return (
    <p className="text-[11px] text-brand-900/40 font-medium mt-1.5 flex justify-between gap-3">
      <span>{field.help}</span>
      {field.maxLength && (
        <span className={length > field.maxLength ? 'text-red-600 font-bold' : ''}>
          {length}/{field.maxLength}
        </span>
      )}
    </p>
  );
}

const MarkdownFieldEditor: React.FC<{
  field: FieldDef;
  value: unknown;
  onChange: (value: unknown) => void;
  path: string;
  messages: string[];
}> = ({ field, value, onChange, path, messages }) => {
  const [tab, setTab] = useState<'write' | 'preview'>('write');
  const text = typeof value === 'string' ? value : '';
  const id = `field-${path.replace(/[^a-zA-Z0-9_-]/g, '-')}`;
  const tabs = ['write', 'preview'] as const;

  return (
    <div>
      <FieldLabel
        field={field}
        htmlFor={id}
        extra={
          <div className="inline-flex rounded-full bg-brand-900/5 p-0.5">
            {tabs.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setTab(item)}
                className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest transition-colors ${
                  tab === item ? 'bg-brand-900 text-white' : 'text-brand-900/50 hover:text-brand-900'
                }`}
              >
                {item}
              </button>
            ))}
          </div>
        }
      />
      {tab === 'write' ? (
        <textarea
          id={id}
          value={text}
          onChange={(event) => onChange(event.target.value)}
          placeholder={field.placeholder || 'Write in Markdown — ## headings, **bold**, lists, links…'}
          rows={14}
          className={`${INPUT_CLASS} ${messages.length > 0 ? 'border-red-300 ring-2 ring-red-100' : ''} font-mono text-[13px] leading-relaxed resize-y`}
        />
      ) : (
        <div className="rounded-2xl border border-brand-900/10 bg-white p-5 min-h-[200px] max-h-[520px] overflow-y-auto">
          {text.trim() ? (
            <Markdown content={text} className="text-base" />
          ) : (
            <p className="text-sm text-brand-900/40 font-medium">Nothing to preview yet.</p>
          )}
        </div>
      )}
      <p className="text-[11px] text-brand-900/40 font-medium mt-1.5">
        Markdown supported: # headings, **bold**, *italic*, lists, &gt; quotes, links, `code`.
      </p>
      <FieldMessages messages={messages} />
    </div>
  );
};
