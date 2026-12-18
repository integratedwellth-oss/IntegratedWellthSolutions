import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  CMS_COLLECTIONS,
  type CmsPublicItem,
  type CmsValues,
} from '../../functions/src/cms/schema';
import { getInitialCollection, loadAllPublicContent, loadPublicCollection } from './delivery';
import { getDefaultCollectionItems, getDefaultSingletonValues } from './defaults';
import type { LoadedCollection } from './delivery';

/* ------------------------------------------------------------------ */
/* Typed views of the siteSettings singleton                           */
/* ------------------------------------------------------------------ */

export interface SocialLink {
  platform: string;
  url: string;
}

export interface NavLink {
  label: string;
  hash: string;
}

export interface SiteSettings {
  brandName: string;
  brandAccent: string;
  tagline: string;
  shortDescription: string;
  contactEmail: string;
  contactPhone: string;
  whatsappNumber: string;
  website: string;
  address: string;
  calendlyUrl: string;
  logoUrl: string;
  faviconUrl: string;
  socialLinks: SocialLink[];
  navLinks: NavLink[];
  footer: {
    blurb: string;
    ctaLabel: string;
    ctaTitle: string;
    ctaHash: string;
    legalLinks: NavLink[];
  };
  alertBar: {
    enabled: boolean;
    label: string;
    message: string;
    ctaLabel: string;
    ctaHash: string;
  };
  announcementPopup: {
    enabled: boolean;
    badge: string;
    title: string;
    titleHighlight: string;
    subtitle: string;
    description: string;
    image: string;
    primaryCtaLabel: string;
    secondaryCtaLabel: string;
    delaySeconds: number;
  };
  hero: {
    badge: string;
    titleLead: string;
    titleHighlight: string;
    titleTail: string;
    paragraphLead: string;
    paragraphHighlight: string;
    paragraphTail: string;
    primaryCtaLabel: string;
    secondaryCtaLabel: string;
    imageUrl: string;
    imageAlt: string;
    cardCaption: string;
    cardStatus: string;
    cardTitle: string;
    cardHighlight: string;
  };
  seo: {
    title: string;
    description: string;
    ogImage: string;
    canonicalUrl: string;
    keywords: string[];
  };
}

export interface ContactInfo {
  email: string;
  phone: string;
  website: string;
  address: string;
  calendlyUrl: string;
  whatsappNumber: string;
}

const DEFAULT_SETTINGS = getDefaultSingletonValues('siteSettings') as unknown as SiteSettings;
const DEFAULTS = getDefaultCollectionItems;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function mergeSection<T extends object>(base: T, override: unknown): T {
  if (!isRecord(override)) return base;
  const merged: Record<string, unknown> = { ...(base as Record<string, unknown>) };
  for (const [key, value] of Object.entries(override)) {
    if (value === undefined || value === null) continue;
    const baseValue = (base as Record<string, unknown>)[key];
    merged[key] = isRecord(baseValue) && isRecord(value) ? { ...baseValue, ...value } : value;
  }
  return merged as T;
}

/** Merges live site settings over bundled defaults (section by section). */
export function mergeSiteSettings(raw: CmsValues | null | undefined): SiteSettings {
  if (!raw) return DEFAULT_SETTINGS;
  const merged: Record<string, unknown> = { ...DEFAULT_SETTINGS };
  for (const [key, value] of Object.entries(raw)) {
    if (value === undefined || value === null) continue;
    const baseValue = (DEFAULT_SETTINGS as unknown as Record<string, unknown>)[key];
    merged[key] =
      isRecord(baseValue) && isRecord(value) ? mergeSection(baseValue, value) : value;
  }
  return merged as unknown as SiteSettings;
}

/* ------------------------------------------------------------------ */
/* Context                                                             */
/* ------------------------------------------------------------------ */

export interface CmsContextValue {
  collections: Record<string, LoadedCollection>;
  loading: boolean;
  lastLoadedAt: number | null;
  refresh: (collectionId?: string) => Promise<void>;
}

function buildInitialCollections(): Record<string, LoadedCollection> {
  const initial: Record<string, LoadedCollection> = {};
  for (const def of CMS_COLLECTIONS) {
    initial[def.id] = getInitialCollection(def.id);
  }
  return initial;
}

const CmsContext = createContext<CmsContextValue | null>(null);

export const CmsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [collections, setCollections] = useState<Record<string, LoadedCollection>>(buildInitialCollections);
  const [loading, setLoading] = useState(true);
  const [lastLoadedAt, setLastLoadedAt] = useState<number | null>(null);
  const mountedRef = useRef(true);

  const refresh = useCallback(async (collectionId?: string) => {
    if (collectionId) {
      const loaded = await loadPublicCollection(collectionId);
      if (!mountedRef.current) return;
      setCollections((prev) => ({ ...prev, [collectionId]: loaded }));
    } else {
      const all = await loadAllPublicContent();
      if (!mountedRef.current) return;
      setCollections(all);
    }
    if (mountedRef.current) {
      setLastLoadedAt(Date.now());
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    setLoading(true);
    refresh().finally(() => {
      if (mountedRef.current) setLoading(false);
    });
    return () => {
      mountedRef.current = false;
    };
  }, [refresh]);

  // Admin studio / demo edits dispatch this event so the public UI refreshes live.
  useEffect(() => {
    const onUpdated = (event: Event) => {
      const detail = (event as CustomEvent<{ collection?: string }>).detail;
      void refresh(detail?.collection || undefined);
    };
    const onFocus = () => {
      // Re-check live content when the tab regains focus (cheap: one doc read each).
      if (document.visibilityState === 'visible') void refresh();
    };
    window.addEventListener('iws:cms-updated', onUpdated);
    window.addEventListener('focus', onFocus);
    return () => {
      window.removeEventListener('iws:cms-updated', onUpdated);
      window.removeEventListener('focus', onFocus);
    };
  }, [refresh]);

  const value = useMemo<CmsContextValue>(
    () => ({ collections, loading, lastLoadedAt, refresh }),
    [collections, loading, lastLoadedAt, refresh]
  );

  return <CmsContext.Provider value={value}>{children}</CmsContext.Provider>;
};

/* ------------------------------------------------------------------ */
/* Hooks                                                               */
/* ------------------------------------------------------------------ */

export function useCmsContext(): CmsContextValue | null {
  return useContext(CmsContext);
}

/**
 * Delivery items (id + values) for a collection. Works without a provider
 * (falls back to bundled defaults) so isolated component renders stay safe.
 */
export function useCmsItems(collectionId: string): CmsPublicItem[] {
  const ctx = useContext(CmsContext);
  const ctxItems = ctx?.collections[collectionId]?.items;
  if (ctxItems) return ctxItems;
  return DEFAULTS(collectionId);
}

/** Typed values for every item in a collection. */
export function useCmsValues<T extends CmsValues = CmsValues>(collectionId: string): T[] {
  const items = useCmsItems(collectionId);
  return useMemo(() => items.map((item) => item.values as T), [items]);
}

/** Live site settings merged over bundled defaults. */
export function useSiteSettings(): SiteSettings {
  const items = useCmsItems('siteSettings');
  const raw = items[0]?.values;
  return useMemo(() => mergeSiteSettings(raw), [raw]);
}

/** Contact details for CTAs, footer, popups and forms. */
export function useContactInfo(): ContactInfo {
  const settings = useSiteSettings();
  return useMemo(
    () => ({
      email: settings.contactEmail,
      phone: settings.contactPhone,
      website: settings.website,
      address: settings.address,
      calendlyUrl: settings.calendlyUrl,
      whatsappNumber: settings.whatsappNumber,
    }),
    [settings]
  );
}

/* ------------------------------------------------------------------ */
/* Page meta (SEO)                                                     */
/* ------------------------------------------------------------------ */

interface PageMetaEntry {
  [key: string]: unknown;
  slug?: string;
  seoTitle?: string;
  seoDescription?: string;
  ogImage?: string;
  noindex?: boolean;
  heroEyebrow?: string;
  heroTitle?: string;
  heroSubtitle?: string;
}

export interface ResolvedPageMeta {
  slug: string;
  seoTitle: string;
  seoDescription: string;
  ogImage: string;
  noindex: boolean;
  heroEyebrow: string;
  heroTitle: string;
  heroSubtitle: string;
}

/** Looks up page meta for a route slug, falling back to bundled pages + default SEO. */
export function usePageMeta(slug: string): ResolvedPageMeta {
  const pages = useCmsValues<PageMetaEntry>('pages');
  const settings = useSiteSettings();
  return useMemo(() => {
    const defaults = DEFAULTS('pages')
      .map((item) => item.values as PageMetaEntry)
      .find((page) => page.slug === slug);
    const live = pages.find((page) => page.slug === slug);
    const merged = { ...(defaults || {}), ...(live || {}) };
    return {
      slug,
      seoTitle: merged.seoTitle || settings.seo.title,
      seoDescription: merged.seoDescription || settings.seo.description,
      ogImage: merged.ogImage || settings.seo.ogImage || '',
      noindex: Boolean(merged.noindex),
      heroEyebrow: merged.heroEyebrow || '',
      heroTitle: merged.heroTitle || '',
      heroSubtitle: merged.heroSubtitle || '',
    };
  }, [pages, slug, settings]);
}

function setMetaTag(selector: string, attrs: Record<string, string>): void {
  if (typeof document === 'undefined') return;
  let element = document.head.querySelector(selector) as HTMLMetaElement | HTMLLinkElement | null;
  if (!element) {
    const isLink = selector.startsWith('link');
    element = document.createElement(isLink ? 'link' : 'meta');
    document.head.appendChild(element);
  }
  for (const [name, value] of Object.entries(attrs)) {
    element.setAttribute(name, value);
  }
}

/**
 * Applies a page's SEO metadata to the document head. Keeps canonical, OG,
 * Twitter and robots tags in sync with the CMS `pages` collection.
 */
export function useApplyPageMeta(slug: string): ResolvedPageMeta {
  const meta = usePageMeta(slug);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.title = meta.seoTitle;

    setMetaTag('meta[name="description"]', { name: 'description', content: meta.seoDescription });
    setMetaTag('meta[property="og:title"]', { property: 'og:title', content: meta.seoTitle });
    setMetaTag('meta[property="og:description"]', {
      property: 'og:description',
      content: meta.seoDescription,
    });
    if (meta.ogImage) {
      setMetaTag('meta[property="og:image"]', { property: 'og:image', content: meta.ogImage });
      setMetaTag('meta[name="twitter:image"]', { name: 'twitter:image', content: meta.ogImage });
    }
    setMetaTag('meta[name="twitter:title"]', { name: 'twitter:title', content: meta.seoTitle });
    setMetaTag('meta[name="twitter:description"]', {
      name: 'twitter:description',
      content: meta.seoDescription,
    });
    setMetaTag('meta[name="robots"]', {
      name: 'robots',
      content: meta.noindex ? 'noindex, nofollow' : 'index, follow',
    });

    let canonicalHref = '';
    if (typeof window !== 'undefined' && window.location) {
      const canonical = document.head.querySelector('link[rel="canonical"]');
      const base = canonical?.getAttribute('href') || window.location.origin + '/';
      const path = meta.slug && meta.slug !== 'home' ? `#${meta.slug}` : '';
      canonicalHref = base.split('#')[0] + path;
    }
    if (canonicalHref) {
      setMetaTag('link[rel="canonical"]', { rel: 'canonical', href: canonicalHref });
    }
  }, [meta]);

  return meta;
}
