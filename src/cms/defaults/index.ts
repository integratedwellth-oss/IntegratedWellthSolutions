import type {
  CmsPublicItem,
  CmsValues,
  SeedEntryInput,
} from '../../../functions/src/cms/schema';
import { getCollectionDef, isCmsCollection } from '../../../functions/src/cms/schema';
import { BLOG_POST_DEFAULTS } from './blog';
import {
  AUDIENCE_DEFAULTS,
  CHECKLIST_STEP_DEFAULTS,
  EVENT_DEFAULTS,
  GALLERY_DEFAULTS,
  JOURNEY_DEFAULTS,
  PAGE_DEFAULTS_ENTRIES,
  PILLAR_DEFAULTS,
  SITE_SETTINGS_DEFAULT,
  TEAM_DEFAULTS,
  TESTIMONIAL_DEFAULTS,
  TRUSTED_BY_DEFAULTS,
} from './common';
import { COMPLIANCE_DEADLINE_DEFAULTS, COMPLIANCE_FAQ_DEFAULTS } from './compliance';
import {
  PATHWAY_DEFAULTS,
  RISK_ROW_DEFAULTS,
  SERVICE_PACKAGE_DEFAULTS,
  VALUE_PROP_DEFAULTS,
} from './services';

const MEDIA_DEFAULTS: SeedEntryInput[] = [
  {
    id: 'media-founder-checklist-cover',
    status: 'published',
    values: {
      title: 'Founder Financial Self-Care Checklist Cover',
      url: 'https://res.cloudinary.com/dux7wudkk/image/upload/v1787250364/IntegratedWellthSolutions_Founder_Financial_Self_Care_Checklist_oechfv.png',
      alt: 'The Founder Financial Self-Care Checklist cover',
      type: 'image',
      tags: ['lead magnet', 'checklist'],
    },
  },
];

/**
 * Bundled content for every collection. Used for:
 *  - instant first paint before the CMS snapshot loads (and offline/no-Firebase fallback)
 *  - seeding the live CMS via the admin studio or `cmsSeedDefaults`
 */
export const DEFAULT_CMS_ENTRIES: Record<string, SeedEntryInput[]> = {
  siteSettings: [SITE_SETTINGS_DEFAULT],
  pages: PAGE_DEFAULTS_ENTRIES,
  blogPosts: BLOG_POST_DEFAULTS,
  pillars: PILLAR_DEFAULTS,
  servicePackages: SERVICE_PACKAGE_DEFAULTS,
  pathways: PATHWAY_DEFAULTS,
  valueProps: VALUE_PROP_DEFAULTS,
  riskRows: RISK_ROW_DEFAULTS,
  audiences: AUDIENCE_DEFAULTS,
  journeyPhases: JOURNEY_DEFAULTS,
  testimonials: TESTIMONIAL_DEFAULTS,
  trustedBy: TRUSTED_BY_DEFAULTS,
  galleryItems: GALLERY_DEFAULTS,
  teamMembers: TEAM_DEFAULTS,
  events: EVENT_DEFAULTS,
  complianceDeadlines: COMPLIANCE_DEADLINE_DEFAULTS,
  faqs: COMPLIANCE_FAQ_DEFAULTS,
  checklistSteps: CHECKLIST_STEP_DEFAULTS,
  media: MEDIA_DEFAULTS,
};

/** Returns bundled defaults for a collection in the delivery item shape. */
export function getDefaultCollectionItems(collectionId: string): CmsPublicItem[] {
  if (!isCmsCollection(collectionId)) return [];
  const entries = DEFAULT_CMS_ENTRIES[collectionId] || [];
  const def = getCollectionDef(collectionId);
  return entries.map((entry, index) => {
    const item: CmsPublicItem = {
      id: entry.id || `${collectionId}-${index + 1}`,
      values: { ...entry.values },
    };
    if (def?.slugField) {
      const slug = entry.values[def.slugField];
      if (typeof slug === 'string') item.slug = slug;
    }
    return item;
  });
}

export function getDefaultSingletonValues(collectionId: string): CmsValues {
  return getDefaultCollectionItems(collectionId)[0]?.values || {};
}

export function getSeedPayload(): Record<string, SeedEntryInput[]> {
  return DEFAULT_CMS_ENTRIES;
}
