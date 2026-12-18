import React, { useEffect } from 'react';
import {
  Activity,
  BadgeCheck,
  BookOpen,
  Brain,
  Briefcase,
  Building2,
  Calculator,
  CalendarClock,
  CalendarDays,
  Clock,
  Cpu,
  DollarSign,
  FileBarChart,
  FileText,
  Globe,
  HeartHandshake,
  HelpCircle,
  Image as ImageIcon,
  Images,
  Key,
  Landmark,
  LayoutGrid,
  ListChecks,
  Newspaper,
  PenTool,
  PieChart,
  Quote,
  Route,
  Scale,
  Search,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
  UserCheck,
  Users,
  X,
  Zap,
} from 'lucide-react';
import type { CmsStatus, ValidationIssue } from '../../functions/src/cms/schema';

const ICONS: Record<string, React.ComponentType<{ size?: number | string; className?: string }>> = {
  Activity,
  BadgeCheck,
  BookOpen,
  Brain,
  Briefcase,
  Building2,
  Calculator,
  CalendarClock,
  CalendarDays,
  Clock,
  Cpu,
  DollarSign,
  FileBarChart,
  FileText,
  Globe,
  HeartHandshake,
  HelpCircle,
  Image: ImageIcon,
  Images,
  Key,
  Landmark,
  LayoutGrid,
  ListChecks,
  Newspaper,
  PenTool,
  PieChart,
  Quote,
  Route,
  Scale,
  Search,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
  UserCheck,
  Users,
  Zap,
};

export const CmsIcon: React.FC<{ name: string; size?: number; className?: string }> = ({
  name,
  size = 18,
  className,
}) => {
  const Icon = ICONS[name] || FileText;
  return <Icon size={size} className={className} />;
};

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-ZA', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function timeAgo(value: string | null | undefined): string {
  if (!value) return '';
  const date = new Date(value).getTime();
  if (Number.isNaN(date)) return '';
  const seconds = Math.round((Date.now() - date) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days}d ago`;
  return formatDateTime(value);
}

const STATUS_STYLES: Record<CmsStatus, string> = {
  draft: 'bg-amber-50 text-amber-800 border-amber-200',
  published: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  scheduled: 'bg-sky-50 text-sky-800 border-sky-200',
};

const STATUS_DOTS: Record<CmsStatus, string> = {
  draft: 'bg-amber-500',
  published: 'bg-emerald-500',
  scheduled: 'bg-sky-500',
};

export const StatusBadge: React.FC<{ status: CmsStatus; className?: string }> = ({
  status,
  className = '',
}) => (
  <span
    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-black uppercase tracking-widest ${STATUS_STYLES[status] || STATUS_STYLES.draft} ${className}`}
  >
    <span className={`w-1.5 h-1.5 rounded-full ${STATUS_DOTS[status] || STATUS_DOTS.draft}`} />
    {status}
  </span>
);

export const Modal: React.FC<{
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
  wide?: boolean;
}> = ({ open, title, subtitle, onClose, children, wide = false }) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[300] flex items-center justify-center bg-brand-900/60 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className={`bg-white rounded-3xl shadow-2xl w-full ${wide ? 'max-w-4xl' : 'max-w-lg'} max-h-[88vh] flex flex-col overflow-hidden animate-fadeIn`}
      >
        <div className="flex items-start justify-between gap-4 px-7 py-5 border-b border-brand-900/10">
          <div>
            <h2 className="text-lg font-sora font-black text-brand-900 tracking-tight">{title}</h2>
            {subtitle && <p className="text-xs text-brand-900/50 font-medium mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full text-brand-900/50 hover:text-brand-900 hover:bg-brand-900/5 transition-colors"
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>
        <div className="px-7 py-5 overflow-y-auto flex-1">{children}</div>
      </div>
    </div>
  );
};

/** Messages belonging to a field path (including nested children). */
export function issuesForPath(issues: ValidationIssue[], path: string): string[] {
  return issues
    .filter(
      (issue) =>
        issue.path === path ||
        issue.path.startsWith(`${path}.`) ||
        issue.path.startsWith(`${path}[`)
    )
    .map((issue) => issue.message);
}

export function normalizeIssues(details: unknown): ValidationIssue[] {
  if (!Array.isArray(details)) return [];
  return details.filter(
    (item): item is ValidationIssue =>
      typeof item === 'object' &&
      item !== null &&
      typeof (item as ValidationIssue).path === 'string' &&
      typeof (item as ValidationIssue).message === 'string'
  );
}

export const AdminButton: React.FC<
  React.ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: 'primary' | 'secondary' | 'dark' | 'danger' | 'ghost';
    size?: 'sm' | 'md';
    busy?: boolean;
  }
> = ({ variant = 'primary', size = 'md', busy = false, className = '', children, disabled, ...rest }) => {
  const variants: Record<string, string> = {
    primary: 'bg-brand-gold text-brand-900 hover:bg-brand-gold/90 shadow-sm',
    secondary: 'bg-white text-brand-900 border border-brand-900/15 hover:border-brand-900/40 hover:bg-brand-50',
    dark: 'bg-brand-900 text-white hover:bg-brand-900/90 shadow-sm',
    danger: 'bg-red-50 text-red-700 border border-red-200 hover:bg-red-100',
    ghost: 'text-brand-900/70 hover:text-brand-900 hover:bg-brand-900/5',
  };
  const sizes: Record<string, string> = {
    sm: 'px-3 py-1.5 text-[11px]',
    md: 'px-5 py-2.5 text-xs',
  };
  return (
    <button
      type={rest.type || 'button'}
      {...rest}
      disabled={disabled || busy}
      className={`inline-flex items-center justify-center gap-2 rounded-full font-black uppercase tracking-widest transition-all disabled:opacity-50 disabled:cursor-not-allowed ${variants[variant]} ${sizes[size]} ${className}`}
    >
      {busy && (
        <span className="w-3.5 h-3.5 rounded-full border-2 border-current border-t-transparent animate-spin" />
      )}
      {children}
    </button>
  );
};
