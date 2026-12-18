/**
 * IWS Headless CMS — canonical content schema + validator.
 *
 * This file is the single source of truth for:
 *  - Collection definitions (used by the admin studio to auto-generate forms)
 *  - Field validation (enforced in Cloud Functions before any DB write)
 *  - TypeScript types shared between the studio, delivery client and backend
 *
 * It is pure TypeScript with no runtime dependencies so it can be imported
 * from both the Vite frontend and the Cloud Functions runtime.
 */

export type FieldType =
  | 'text'
  | 'textarea'
  | 'markdown'
  | 'number'
  | 'boolean'
  | 'select'
  | 'date'
  | 'datetime'
  | 'image'
  | 'url'
  | 'email'
  | 'slug'
  | 'list'
  | 'object'
  | 'repeater';

export interface FieldOption {
  value: string;
  label: string;
}

export interface FieldDef {
  key: string;
  label: string;
  type: FieldType;
  required?: boolean;
  help?: string;
  placeholder?: string;
  options?: readonly FieldOption[];
  /** Item label shown in list/repeater editors */
  itemLabel?: string;
  /** Child fields for `object` and `repeater` */
  fields?: readonly FieldDef[];
  maxLength?: number;
  min?: number;
  max?: number;
  maxItems?: number;
}

export interface CollectionDef {
  id: string;
  label: string;
  singular: string;
  description: string;
  /** Lucide icon name for the studio sidebar */
  icon: string;
  /** Singleton collections hold exactly one document (e.g. site settings). */
  singleton?: boolean;
  /** Field used as the entry title in lists. */
  titleField: string;
  /** Optional secondary field (subtitle / slug) shown in lists. */
  subtitleField?: string;
  /** Field that must be unique across the collection (e.g. slug). */
  slugField?: string;
  fields: readonly FieldDef[];
}

export type CmsStatus = 'draft' | 'published' | 'scheduled';

export type CmsValues = Record<string, unknown>;
export type CmsFieldValue = unknown;

/** Seed payload accepted by the `cmsSeedDefaults` callable. */
export interface SeedEntryInput {
  id?: string;
  values: CmsValues;
  status?: CmsStatus;
}

/** Published delivery item returned by the public API / snapshots. */
export interface CmsPublicItem {
  id: string;
  slug?: string;
  values: CmsValues;
  publishedAt?: string | null;
  updatedAt?: string | null;
}

export interface ValidationIssue {
  path: string;
  message: string;
}

export type ValidationResult =
  | { ok: true; values: CmsValues }
  | { ok: false; errors: ValidationIssue[] };

export const CMS_ICON_OPTIONS: readonly FieldOption[] = [
  { value: 'ShieldCheck', label: 'Shield Check' },
  { value: 'ShieldAlert', label: 'Shield Alert' },
  { value: 'Calculator', label: 'Calculator' },
  { value: 'Brain', label: 'Brain' },
  { value: 'UserCheck', label: 'User Check' },
  { value: 'Users', label: 'Users' },
  { value: 'Briefcase', label: 'Briefcase' },
  { value: 'TrendingUp', label: 'Trending Up' },
  { value: 'Sparkles', label: 'Sparkles' },
  { value: 'Target', label: 'Target' },
  { value: 'Cpu', label: 'CPU' },
  { value: 'Zap', label: 'Zap' },
  { value: 'HeartHandshake', label: 'Heart Handshake' },
  { value: 'Building2', label: 'Building' },
  { value: 'FileText', label: 'File Text' },
  { value: 'LayoutGrid', label: 'Layout Grid' },
  { value: 'Activity', label: 'Activity' },
  { value: 'Scale', label: 'Scale' },
  { value: 'BookOpen', label: 'Book Open' },
  { value: 'PieChart', label: 'Pie Chart' },
  { value: 'FileBarChart', label: 'Bar Chart' },
  { value: 'Globe', label: 'Globe' },
  { value: 'Search', label: 'Search' },
  { value: 'PenTool', label: 'Pen Tool' },
  { value: 'Key', label: 'Key' },
  { value: 'DollarSign', label: 'Dollar Sign' },
  { value: 'Landmark', label: 'Landmark' },
  { value: 'Clock', label: 'Clock' },
];

const SOCIAL_OPTIONS: readonly FieldOption[] = [
  { value: 'facebook', label: 'Facebook' },
  { value: 'instagram', label: 'Instagram' },
  { value: 'tiktok', label: 'TikTok' },
  { value: 'linkedin', label: 'LinkedIn' },
  { value: 'x', label: 'X (Twitter)' },
  { value: 'youtube', label: 'YouTube' },
  { value: 'whatsapp', label: 'WhatsApp' },
  { value: 'other', label: 'Other' },
];

const RISK_OPTIONS: readonly FieldOption[] = [
  { value: 'Low', label: 'Low' },
  { value: 'Medium', label: 'Medium' },
  { value: 'High', label: 'High' },
  { value: 'Critical', label: 'Critical' },
];

const EVENT_STATUS_OPTIONS: readonly FieldOption[] = [
  { value: 'upcoming', label: 'Upcoming' },
  { value: 'past', label: 'Past' },
];

const EVENT_FORMAT_OPTIONS: readonly FieldOption[] = [
  { value: 'In-Person', label: 'In-Person' },
  { value: 'Online', label: 'Online' },
  { value: 'Hybrid', label: 'Hybrid' },
];

const SERVICE_CATEGORY_OPTIONS: readonly FieldOption[] = [
  { value: 'core', label: 'Core Package' },
  { value: 'payg', label: 'Pay-As-You-Go' },
  { value: 'consultation', label: 'Consultation' },
];

const SERVICE_TYPE_OPTIONS: readonly FieldOption[] = [
  { value: 'once-off', label: 'Once-off' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'annual', label: 'Annual' },
  { value: 'turnaround', label: 'Turnaround' },
];

const MEDIA_TYPE_OPTIONS: readonly FieldOption[] = [
  { value: 'image', label: 'Image' },
  { value: 'document', label: 'Document' },
  { value: 'video', label: 'Video' },
];

const SOCIAL_LINK_FIELDS: readonly FieldDef[] = [
  { key: 'platform', label: 'Platform', type: 'select', options: SOCIAL_OPTIONS, required: true },
  { key: 'url', label: 'URL', type: 'url', required: true, placeholder: 'https://…' },
];

const LINK_FIELDS: readonly FieldDef[] = [
  { key: 'label', label: 'Label', type: 'text', required: true, maxLength: 80 },
  { key: 'hash', label: 'Link / Hash', type: 'text', required: true, placeholder: '#services' },
];

export const CMS_COLLECTIONS: readonly CollectionDef[] = [
  {
    id: 'siteSettings',
    label: 'Site Settings',
    singular: 'Site Settings',
    description:
      'Brand, contact details, navigation, footer, announcement bar, popup, hero and default SEO.',
    icon: 'Settings',
    singleton: true,
    titleField: 'brandName',
    subtitleField: 'tagline',
    fields: [
      { key: 'brandName', label: 'Brand Name', type: 'text', required: true, maxLength: 100 },
      { key: 'brandAccent', label: 'Brand Accent Word', type: 'text', maxLength: 60, help: 'Coloured part of the wordmark, e.g. "Wellth".' },
      { key: 'tagline', label: 'Tagline', type: 'text', maxLength: 160 },
      { key: 'shortDescription', label: 'Short Description', type: 'textarea', maxLength: 500 },

      { key: 'contactEmail', label: 'Contact Email', type: 'email', required: true },
      { key: 'contactPhone', label: 'Contact Phone', type: 'text', required: true, maxLength: 40 },
      { key: 'whatsappNumber', label: 'WhatsApp Number', type: 'text', maxLength: 40 },
      { key: 'website', label: 'Website URL', type: 'url', placeholder: 'https://integratedwellth.co.za' },
      { key: 'address', label: 'Address', type: 'text', maxLength: 200 },
      { key: 'calendlyUrl', label: 'Booking / Calendly URL', type: 'url', placeholder: 'https://calendly.com/…' },
      { key: 'logoUrl', label: 'Logo URL', type: 'image' },
      { key: 'faviconUrl', label: 'Favicon URL', type: 'image' },

      {
        key: 'socialLinks',
        label: 'Social Links',
        type: 'repeater',
        fields: SOCIAL_LINK_FIELDS,
        maxItems: 12,
      },
      {
        key: 'navLinks',
        label: 'Navigation Links',
        type: 'repeater',
        fields: LINK_FIELDS,
        maxItems: 20,
      },
      {
        key: 'footer',
        label: 'Footer',
        type: 'object',
        fields: [
          { key: 'blurb', label: 'Blurb', type: 'textarea', maxLength: 400 },
          { key: 'ctaLabel', label: 'CTA Eyebrow', type: 'text', maxLength: 80 },
          { key: 'ctaTitle', label: 'CTA Title', type: 'text', maxLength: 120 },
          { key: 'ctaHash', label: 'CTA Link / Hash', type: 'text', maxLength: 200 },
          {
            key: 'legalLinks',
            label: 'Legal Links',
            type: 'repeater',
            fields: LINK_FIELDS,
            maxItems: 12,
          },
        ],
      },
      {
        key: 'alertBar',
        label: 'Bottom Alert Bar',
        type: 'object',
        fields: [
          { key: 'enabled', label: 'Enabled', type: 'boolean' },
          { key: 'label', label: 'Label', type: 'text', maxLength: 60 },
          { key: 'message', label: 'Message', type: 'text', maxLength: 200 },
          { key: 'ctaLabel', label: 'CTA Label', type: 'text', maxLength: 60 },
          { key: 'ctaHash', label: 'CTA Link / Hash', type: 'text', maxLength: 200 },
        ],
      },
      {
        key: 'announcementPopup',
        label: 'Announcement Popup',
        type: 'object',
        fields: [
          { key: 'enabled', label: 'Enabled', type: 'boolean' },
          { key: 'badge', label: 'Badge', type: 'text', maxLength: 100 },
          { key: 'title', label: 'Title', type: 'text', maxLength: 160 },
          { key: 'titleHighlight', label: 'Highlighted Title Words', type: 'text', maxLength: 160 },
          { key: 'subtitle', label: 'Subtitle', type: 'text', maxLength: 160 },
          { key: 'description', label: 'Description', type: 'textarea', maxLength: 600 },
          { key: 'image', label: 'Image URL', type: 'image' },
          { key: 'primaryCtaLabel', label: 'Primary CTA Label', type: 'text', maxLength: 100 },
          { key: 'secondaryCtaLabel', label: 'Secondary CTA Label', type: 'text', maxLength: 100 },
          { key: 'delaySeconds', label: 'Delay (seconds)', type: 'number', min: 0, max: 120 },
        ],
      },
      {
        key: 'hero',
        label: 'Homepage Hero',
        type: 'object',
        fields: [
          { key: 'badge', label: 'Badge', type: 'text', maxLength: 100 },
          { key: 'titleLead', label: 'Headline (lead)', type: 'text', maxLength: 160 },
          { key: 'titleHighlight', label: 'Headline (gold highlight)', type: 'text', maxLength: 160 },
          { key: 'titleTail', label: 'Headline (tail)', type: 'text', maxLength: 160 },
          { key: 'paragraphLead', label: 'Paragraph (lead)', type: 'textarea', maxLength: 400 },
          { key: 'paragraphHighlight', label: 'Paragraph (underlined highlight)', type: 'text', maxLength: 120 },
          { key: 'paragraphTail', label: 'Paragraph (tail)', type: 'textarea', maxLength: 400 },
          { key: 'primaryCtaLabel', label: 'Primary CTA Label', type: 'text', maxLength: 100 },
          { key: 'secondaryCtaLabel', label: 'Secondary CTA Label', type: 'text', maxLength: 100 },
          { key: 'imageUrl', label: 'Background Image URL', type: 'image' },
          { key: 'imageAlt', label: 'Background Image Alt', type: 'text', maxLength: 200 },
          { key: 'cardCaption', label: 'Floating Card Caption', type: 'text', maxLength: 80 },
          { key: 'cardStatus', label: 'Floating Card Status', type: 'text', maxLength: 80 },
          { key: 'cardTitle', label: 'Floating Card Title', type: 'text', maxLength: 120 },
          { key: 'cardHighlight', label: 'Floating Card Highlight', type: 'text', maxLength: 120 },
        ],
      },
      {
        key: 'seo',
        label: 'Default SEO',
        type: 'object',
        fields: [
          { key: 'title', label: 'Title', type: 'text', maxLength: 200 },
          { key: 'description', label: 'Description', type: 'textarea', maxLength: 400 },
          { key: 'ogImage', label: 'Social Share Image', type: 'image' },
          { key: 'canonicalUrl', label: 'Canonical URL', type: 'url' },
          { key: 'keywords', label: 'Keywords', type: 'list', maxItems: 30 },
        ],
      },
    ],
  },

  {
    id: 'pages',
    label: 'Pages & SEO',
    singular: 'Page',
    description: 'Per-route titles, meta descriptions, share images and hero copy.',
    icon: 'FileText',
    titleField: 'label',
    subtitleField: 'slug',
    slugField: 'slug',
    fields: [
      { key: 'slug', label: 'Route Slug', type: 'slug', required: true, help: 'Matches the app view/hash, e.g. "services".' },
      { key: 'label', label: 'Page Name', type: 'text', required: true, maxLength: 100 },
      { key: 'seoTitle', label: 'SEO Title', type: 'text', required: true, maxLength: 200 },
      { key: 'seoDescription', label: 'Meta Description', type: 'textarea', required: true, maxLength: 400 },
      { key: 'ogImage', label: 'Share Image', type: 'image' },
      { key: 'heroEyebrow', label: 'Hero Eyebrow', type: 'text', maxLength: 120 },
      { key: 'heroTitle', label: 'Hero Title', type: 'text', maxLength: 200 },
      { key: 'heroSubtitle', label: 'Hero Subtitle', type: 'textarea', maxLength: 500 },
      { key: 'noindex', label: 'Hide from Search Engines', type: 'boolean' },
    ],
  },

  {
    id: 'blogPosts',
    label: 'Blog Posts',
    singular: 'Blog Post',
    description: 'Insights and intel articles shown in the Intel Hub.',
    icon: 'Newspaper',
    titleField: 'title',
    subtitleField: 'category',
    slugField: 'slug',
    fields: [
      { key: 'title', label: 'Title', type: 'text', required: true, maxLength: 220 },
      { key: 'slug', label: 'Slug', type: 'slug', required: true },
      { key: 'category', label: 'Category', type: 'text', required: true, maxLength: 80 },
      { key: 'date', label: 'Display Date', type: 'text', required: true, maxLength: 60, placeholder: 'August 2026' },
      { key: 'publishedDate', label: 'Published Date', type: 'date', help: 'Used for ordering (newest first).' },
      { key: 'excerpt', label: 'Excerpt', type: 'textarea', required: true, maxLength: 500 },
      { key: 'content', label: 'Content (Markdown)', type: 'markdown', required: true },
      { key: 'image', label: 'Featured Image', type: 'image', required: true },
      { key: 'imageAlt', label: 'Image Alt Text', type: 'text', maxLength: 200 },
      { key: 'author', label: 'Author', type: 'text', required: true, maxLength: 100 },
      { key: 'authorRole', label: 'Author Role', type: 'text', maxLength: 160 },
      { key: 'featured', label: 'Featured Post', type: 'boolean' },
      { key: 'tags', label: 'Tags', type: 'list', maxItems: 20 },
      { key: 'seoTitle', label: 'SEO Title', type: 'text', maxLength: 200 },
      { key: 'seoDescription', label: 'Meta Description', type: 'textarea', maxLength: 400 },
    ],
  },

  {
    id: 'pillars',
    label: 'Pillars',
    singular: 'Pillar',
    description: 'The three strategic pillars in the homepage "Pillars of Precision" section.',
    icon: 'LayoutGrid',
    titleField: 'title',
    subtitleField: 'iconName',
    fields: [
      { key: 'title', label: 'Title', type: 'text', required: true, maxLength: 120 },
      { key: 'description', label: 'Description', type: 'textarea', required: true, maxLength: 600 },
      { key: 'iconName', label: 'Icon', type: 'select', options: CMS_ICON_OPTIONS, required: true },
      { key: 'order', label: 'Order', type: 'number', min: 0, max: 999 },
    ],
  },

  {
    id: 'servicePackages',
    label: 'Service Catalogue',
    singular: 'Service Package',
    description: 'Priced services and packages shown on the Services page.',
    icon: 'Briefcase',
    titleField: 'title',
    subtitleField: 'code',
    fields: [
      { key: 'code', label: 'Code', type: 'text', required: true, maxLength: 20, placeholder: '01' },
      { key: 'category', label: 'Category', type: 'select', options: SERVICE_CATEGORY_OPTIONS, required: true },
      { key: 'title', label: 'Title', type: 'text', required: true, maxLength: 160 },
      { key: 'subtitle', label: 'Subtitle', type: 'text', required: true, maxLength: 200 },
      { key: 'description', label: 'Description', type: 'textarea', required: true, maxLength: 800 },
      { key: 'type', label: 'Billing Type', type: 'select', options: SERVICE_TYPE_OPTIONS, required: true },
      { key: 'turnaround', label: 'Turnaround', type: 'text', maxLength: 60 },
      { key: 'regularPrice', label: 'Regular Price (R)', type: 'number', required: true, min: 0, max: 10000000 },
      { key: 'specialPrice', label: 'Special Price (R)', type: 'number', required: true, min: 0, max: 10000000 },
      { key: 'savingsLabel', label: 'Savings Label', type: 'text', maxLength: 60 },
      { key: 'isRecommended', label: 'Recommended', type: 'boolean' },
      { key: 'modules', label: 'Included Modules', type: 'list', maxItems: 30 },
      { key: 'requirements', label: 'What We Need From You', type: 'textarea', maxLength: 800 },
      { key: 'bestFor', label: 'Best For', type: 'text', maxLength: 200 },
      { key: 'order', label: 'Order', type: 'number', min: 0, max: 9999 },
    ],
  },

  {
    id: 'pathways',
    label: 'Monthly Pathways',
    singular: 'Pathway Plan',
    description: 'Monthly retainer plans shown on the Services page.',
    icon: 'TrendingUp',
    titleField: 'name',
    subtitleField: 'turnoverLimit',
    fields: [
      { key: 'name', label: 'Plan Name', type: 'text', required: true, maxLength: 80 },
      { key: 'turnoverLimit', label: 'Turnover Limit', type: 'text', required: true, maxLength: 120 },
      { key: 'badge', label: 'Badge', type: 'text', maxLength: 80 },
      { key: 'monthlyPrice', label: 'Monthly Price (R)', type: 'number', required: true, min: 0, max: 10000000 },
      { key: 'targetDescription', label: 'Target Description', type: 'textarea', required: true, maxLength: 500 },
      { key: 'simpleHeadline', label: 'Simple Headline', type: 'text', required: true, maxLength: 160 },
      { key: 'features', label: 'Features', type: 'list', maxItems: 30 },
      { key: 'plainEnglishBenefit', label: 'Plain-English Benefit', type: 'textarea', required: true, maxLength: 800 },
      { key: 'isPopular', label: 'Most Popular', type: 'boolean' },
      { key: 'order', label: 'Order', type: 'number', min: 0, max: 999 },
    ],
  },

  {
    id: 'valueProps',
    label: 'Why This Works',
    singular: 'Value Proposition',
    description: 'Differentiator cards on the Services page.',
    icon: 'Sparkles',
    titleField: 'title',
    subtitleField: 'tag',
    fields: [
      { key: 'title', label: 'Title', type: 'text', required: true, maxLength: 120 },
      { key: 'tag', label: 'Tag', type: 'text', required: true, maxLength: 80 },
      { key: 'description', label: 'Description', type: 'textarea', required: true, maxLength: 600 },
      { key: 'order', label: 'Order', type: 'number', min: 0, max: 999 },
    ],
  },

  {
    id: 'riskRows',
    label: 'Risk Table',
    singular: 'Risk Row',
    description: 'The compliance risk comparison table on the Services page.',
    icon: 'ShieldAlert',
    titleField: 'risk',
    subtitleField: 'consequence',
    fields: [
      { key: 'risk', label: 'Risk', type: 'text', required: true, maxLength: 120 },
      { key: 'consequence', label: 'Consequence', type: 'text', required: true, maxLength: 200 },
      { key: 'solution', label: 'Our Solution', type: 'text', required: true, maxLength: 200 },
      { key: 'order', label: 'Order', type: 'number', min: 0, max: 999 },
    ],
  },

  {
    id: 'audiences',
    label: 'Audiences',
    singular: 'Audience',
    description: 'Tabs and summaries for "Who We Help".',
    icon: 'Users',
    titleField: 'label',
    subtitleField: 'slug',
    slugField: 'slug',
    fields: [
      { key: 'slug', label: 'Slug', type: 'slug', required: true },
      { key: 'label', label: 'Label', type: 'text', required: true, maxLength: 80 },
      { key: 'content', label: 'Summary', type: 'textarea', required: true, maxLength: 400 },
      { key: 'services', label: 'Key Services', type: 'list', maxItems: 20 },
      { key: 'image', label: 'Image URL', type: 'image' },
      { key: 'order', label: 'Order', type: 'number', min: 0, max: 999 },
    ],
  },

  {
    id: 'journeyPhases',
    label: 'Strategic Journey',
    singular: 'Journey Phase',
    description: 'The four-phase protocol on the homepage.',
    icon: 'Route',
    titleField: 'title',
    subtitleField: 'number',
    fields: [
      { key: 'number', label: 'Number', type: 'text', required: true, maxLength: 4, placeholder: '01' },
      { key: 'title', label: 'Title', type: 'text', required: true, maxLength: 120 },
      { key: 'meta', label: 'Meta Label', type: 'text', maxLength: 40, placeholder: 'STEP ONE' },
      { key: 'tagline', label: 'Tagline', type: 'text', maxLength: 120 },
      { key: 'description', label: 'Description', type: 'textarea', required: true, maxLength: 800 },
      { key: 'iconName', label: 'Icon', type: 'select', options: CMS_ICON_OPTIONS, required: true },
      {
        key: 'lenses',
        label: 'Lenses',
        type: 'repeater',
        maxItems: 8,
        fields: [
          { key: 'label', label: 'Label', type: 'text', required: true, maxLength: 80 },
          { key: 'description', label: 'Description', type: 'textarea', required: true, maxLength: 400 },
        ],
      },
      { key: 'deliverable', label: 'Deliverable', type: 'text', required: true, maxLength: 160 },
      { key: 'order', label: 'Order', type: 'number', min: 0, max: 999 },
    ],
  },

  {
    id: 'testimonials',
    label: 'Testimonials',
    singular: 'Testimonial',
    description: 'Client testimonials shown across the site.',
    icon: 'Quote',
    titleField: 'name',
    subtitleField: 'role',
    fields: [
      { key: 'name', label: 'Client Name', type: 'text', required: true, maxLength: 120 },
      { key: 'role', label: 'Role / Company', type: 'text', required: true, maxLength: 160 },
      { key: 'quote', label: 'Quote', type: 'textarea', required: true, maxLength: 1500 },
      { key: 'type', label: 'Type', type: 'text', required: true, maxLength: 80 },
      { key: 'order', label: 'Order', type: 'number', min: 0, max: 999 },
    ],
  },

  {
    id: 'trustedBy',
    label: 'Trusted Badges',
    singular: 'Trusted Badge',
    description: 'Standards and bodies shown in the "Aligned with Industry Standards" strip.',
    icon: 'BadgeCheck',
    titleField: 'name',
    subtitleField: 'label',
    fields: [
      { key: 'name', label: 'Name', type: 'text', required: true, maxLength: 60 },
      { key: 'label', label: 'Label', type: 'text', required: true, maxLength: 80 },
      { key: 'caption', label: 'Caption', type: 'text', maxLength: 80, help: 'Defaults to "Verified Entity".' },
      { key: 'iconName', label: 'Icon', type: 'select', options: CMS_ICON_OPTIONS, required: true },
      { key: 'order', label: 'Order', type: 'number', min: 0, max: 999 },
    ],
  },

  {
    id: 'galleryItems',
    label: 'Gallery',
    singular: 'Gallery Item',
    description: 'Photos in the homepage Gallery carousel.',
    icon: 'Images',
    titleField: 'title',
    subtitleField: 'description',
    fields: [
      { key: 'title', label: 'Title', type: 'text', required: true, maxLength: 120 },
      { key: 'description', label: 'Description', type: 'textarea', required: true, maxLength: 400 },
      { key: 'image', label: 'Image URL', type: 'image', required: true },
      { key: 'alt', label: 'Alt Text', type: 'text', maxLength: 200 },
      { key: 'order', label: 'Order', type: 'number', min: 0, max: 999 },
    ],
  },

  {
    id: 'teamMembers',
    label: 'Team',
    singular: 'Team Member',
    description: 'Team profiles shown on the Team page.',
    icon: 'UserCheck',
    titleField: 'name',
    subtitleField: 'role',
    fields: [
      { key: 'name', label: 'Name', type: 'text', required: true, maxLength: 120 },
      { key: 'role', label: 'Role', type: 'text', required: true, maxLength: 160 },
      { key: 'credentials', label: 'Credentials', type: 'text', maxLength: 200 },
      { key: 'bio', label: 'Bio', type: 'textarea', required: true, maxLength: 1200 },
      { key: 'image', label: 'Photo URL', type: 'image', required: true },
      { key: 'email', label: 'Email', type: 'email' },
      { key: 'featured', label: 'Featured (Founder)', type: 'boolean' },
      { key: 'order', label: 'Order', type: 'number', min: 0, max: 999 },
    ],
  },

  {
    id: 'events',
    label: 'Events & Workshops',
    singular: 'Event',
    description: 'Workshops, webinars and events.',
    icon: 'CalendarDays',
    titleField: 'title',
    subtitleField: 'date',
    slugField: 'slug',
    fields: [
      { key: 'title', label: 'Title', type: 'text', required: true, maxLength: 180 },
      { key: 'slug', label: 'Slug', type: 'slug', required: true },
      { key: 'date', label: 'Date (display)', type: 'text', required: true, maxLength: 120, placeholder: 'Monday, 6 July 2026' },
      { key: 'time', label: 'Time', type: 'text', maxLength: 80, placeholder: '18h00 - 20h00' },
      { key: 'location', label: 'Location', type: 'text', maxLength: 160 },
      { key: 'format', label: 'Format', type: 'select', options: EVENT_FORMAT_OPTIONS },
      { key: 'description', label: 'Description', type: 'textarea', required: true, maxLength: 1200 },
      { key: 'image', label: 'Image URL', type: 'image' },
      { key: 'ctaLabel', label: 'CTA Label', type: 'text', maxLength: 80 },
      { key: 'ctaUrl', label: 'CTA URL / Hash', type: 'text', maxLength: 400 },
      { key: 'status', label: 'Status', type: 'select', options: EVENT_STATUS_OPTIONS, required: true },
      { key: 'featured', label: 'Featured', type: 'boolean' },
      { key: 'price', label: 'Price', type: 'text', maxLength: 60 },
      { key: 'order', label: 'Order', type: 'number', min: 0, max: 999 },
    ],
  },

  {
    id: 'complianceDeadlines',
    label: 'Compliance Calendar',
    singular: 'Deadline',
    description: 'Statutory deadlines shown on the 2026 Compliance Calendar page.',
    icon: 'CalendarClock',
    titleField: 'task',
    subtitleField: 'dueDate',
    fields: [
      { key: 'month', label: 'Month Group', type: 'text', required: true, maxLength: 40, placeholder: 'July 2026' },
      { key: 'day', label: 'Day Label', type: 'text', required: true, maxLength: 12, placeholder: '07' },
      { key: 'dueDate', label: 'Due Date', type: 'date', required: true },
      { key: 'entity', label: 'Entity', type: 'text', required: true, maxLength: 80 },
      { key: 'task', label: 'Task', type: 'text', required: true, maxLength: 160 },
      { key: 'risk', label: 'Risk', type: 'select', options: RISK_OPTIONS, required: true },
      { key: 'description', label: 'Description', type: 'textarea', required: true, maxLength: 800 },
      { key: 'order', label: 'Order', type: 'number', min: 0, max: 9999 },
    ],
  },

  {
    id: 'faqs',
    label: 'FAQs',
    singular: 'FAQ',
    description: 'Frequently asked questions used on the compliance calendar and other pages.',
    icon: 'HelpCircle',
    titleField: 'question',
    subtitleField: 'category',
    fields: [
      { key: 'question', label: 'Question', type: 'text', required: true, maxLength: 300 },
      { key: 'answer', label: 'Answer', type: 'textarea', required: true, maxLength: 2500 },
      { key: 'category', label: 'Category', type: 'text', maxLength: 80, placeholder: 'Compliance' },
      { key: 'order', label: 'Order', type: 'number', min: 0, max: 999 },
    ],
  },

  {
    id: 'checklistSteps',
    label: 'Founder Checklist',
    singular: 'Checklist Step',
    description: 'Steps in the Founder Financial Self-Care interactive checklist.',
    icon: 'ListChecks',
    titleField: 'title',
    subtitleField: 'number',
    fields: [
      { key: 'number', label: 'Number', type: 'text', required: true, maxLength: 4, placeholder: '01' },
      { key: 'title', label: 'Title', type: 'text', required: true, maxLength: 160 },
      { key: 'psychology', label: 'The Psychology', type: 'textarea', required: true, maxLength: 800 },
      { key: 'action', label: 'The Action', type: 'textarea', required: true, maxLength: 800 },
      { key: 'benefit', label: 'The Benefit', type: 'textarea', required: true, maxLength: 600 },
      { key: 'diagnosticQuestion', label: 'Diagnostic Question', type: 'text', required: true, maxLength: 300 },
      { key: 'order', label: 'Order', type: 'number', min: 0, max: 999 },
    ],
  },

  {
    id: 'media',
    label: 'Media Library',
    singular: 'Media Asset',
    description: 'Uploaded and referenced images, documents and video files.',
    icon: 'Image',
    titleField: 'title',
    subtitleField: 'type',
    fields: [
      { key: 'title', label: 'Title', type: 'text', required: true, maxLength: 160 },
      { key: 'url', label: 'URL', type: 'image', required: true },
      { key: 'alt', label: 'Alt Text', type: 'text', maxLength: 240 },
      { key: 'type', label: 'Type', type: 'select', options: MEDIA_TYPE_OPTIONS, required: true },
      { key: 'tags', label: 'Tags', type: 'list', maxItems: 20 },
    ],
  },
];

export const CMS_COLLECTION_IDS: readonly string[] = CMS_COLLECTIONS.map((c) => c.id);

const COLLECTION_MAP: Record<string, CollectionDef> = Object.fromEntries(
  CMS_COLLECTIONS.map((c) => [c.id, c])
);

export function getCollectionDef(collectionId: string): CollectionDef | undefined {
  return COLLECTION_MAP[collectionId];
}

export function isCmsCollection(collectionId: string): boolean {
  return Object.prototype.hasOwnProperty.call(COLLECTION_MAP, collectionId);
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const URL_RE = /^(https?:\/\/[^\s]+|mailto:[^\s]+|tel:[^\s]+)$/i;
const HASH_OR_PATH_RE = /^[/#][^\s]*$/;

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isMissing(value: unknown): boolean {
  return (
    value === undefined ||
    value === null ||
    (typeof value === 'string' && value.trim() === '') ||
    (Array.isArray(value) && value.length === 0)
  );
}

export function isValidSlug(value: string): boolean {
  return SLUG_RE.test(value) && value.length <= 120;
}

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120);
}

export function isValidUrlOrPath(value: string): boolean {
  return URL_RE.test(value) || HASH_OR_PATH_RE.test(value);
}

function validateField(
  field: FieldDef,
  raw: unknown,
  path: string,
  errors: ValidationIssue[]
): unknown {
  const label = path || field.key;
  const missing = isMissing(raw);

  if (missing) {
    if (field.required && field.type !== 'boolean') {
      errors.push({ path: label, message: `${field.label} is required.` });
    }
    return undefined;
  }

  switch (field.type) {
    case 'text':
    case 'textarea':
    case 'markdown':
    case 'image':
    case 'url':
    case 'email':
    case 'slug':
    case 'date':
    case 'datetime': {
      if (typeof raw !== 'string') {
        errors.push({ path: label, message: `${field.label} must be text.` });
        return undefined;
      }
      const value = field.type === 'markdown' || field.type === 'textarea' ? raw.replace(/\r\n/g, '\n').trim() : raw.trim();
      // Local demo-mode uploads are stored as small base64 image data URLs.
      if (field.type === 'image' && value.startsWith('data:')) {
        const dataUrlRe = /^data:image\/[a-z0-9.+-]+;base64,[a-z0-9+/=]+$/i;
        if (!dataUrlRe.test(value) || value.length > 400000) {
          errors.push({
            path: label,
            message: `${field.label} data URL must be a base64 image under 400 KB.`,
          });
          return undefined;
        }
        return value;
      }
      const limit =
        field.maxLength ??
        (field.type === 'markdown' ? 100000 : field.type === 'textarea' ? 20000 : field.type === 'image' ? 2000 : 1000);
      if (value.length > limit) {
        errors.push({ path: label, message: `${field.label} must be ${limit} characters or fewer.` });
        return undefined;
      }
      if (field.type === 'email' && !EMAIL_RE.test(value)) {
        errors.push({ path: label, message: `${field.label} must be a valid email address.` });
        return undefined;
      }
      if (field.type === 'slug' && !isValidSlug(value)) {
        errors.push({
          path: label,
          message: `${field.label} must use lowercase letters, numbers and single hyphens only.`,
        });
        return undefined;
      }
      if (field.type === 'date' && !DATE_RE.test(value)) {
        errors.push({ path: label, message: `${field.label} must be a YYYY-MM-DD date.` });
        return undefined;
      }
      if (field.type === 'datetime') {
        if (Number.isNaN(Date.parse(value))) {
          errors.push({ path: label, message: `${field.label} must be a valid date/time.` });
          return undefined;
        }
      }
      if (field.type === 'url' && !isValidUrlOrPath(value)) {
        errors.push({ path: label, message: `${field.label} must be an http(s) URL, hash or path.` });
        return undefined;
      }
      if (field.type === 'image' && !isValidUrlOrPath(value)) {
        errors.push({ path: label, message: `${field.label} must be an http(s) URL or site path.` });
        return undefined;
      }
      return value;
    }

    case 'number': {
      if (typeof raw !== 'number' || !Number.isFinite(raw)) {
        errors.push({ path: label, message: `${field.label} must be a number.` });
        return undefined;
      }
      if (field.min !== undefined && raw < field.min) {
        errors.push({ path: label, message: `${field.label} must be at least ${field.min}.` });
        return undefined;
      }
      if (field.max !== undefined && raw > field.max) {
        errors.push({ path: label, message: `${field.label} must be at most ${field.max}.` });
        return undefined;
      }
      return raw;
    }

    case 'boolean': {
      if (typeof raw !== 'boolean') {
        errors.push({ path: label, message: `${field.label} must be true or false.` });
        return undefined;
      }
      return raw;
    }

    case 'select': {
      if (typeof raw !== 'string') {
        errors.push({ path: label, message: `${field.label} must be one of the allowed options.` });
        return undefined;
      }
      const allowed = (field.options ?? []).some((o) => o.value === raw);
      if (!allowed) {
        errors.push({ path: label, message: `${field.label} has an unsupported value.` });
        return undefined;
      }
      return raw;
    }

    case 'list': {
      if (!Array.isArray(raw)) {
        errors.push({ path: label, message: `${field.label} must be a list.` });
        return undefined;
      }
      const maxItems = field.maxItems ?? 100;
      if (raw.length > maxItems) {
        errors.push({ path: label, message: `${field.label} may contain at most ${maxItems} items.` });
        return undefined;
      }
      const items: string[] = [];
      raw.forEach((item, index) => {
        if (typeof item !== 'string') {
          errors.push({ path: `${label}[${index}]`, message: 'List items must be text.' });
          return;
        }
        const value = item.trim();
        if (!value) return;
        if (value.length > 1000) {
          errors.push({ path: `${label}[${index}]`, message: 'List item must be 1000 characters or fewer.' });
          return;
        }
        items.push(value);
      });
      if (field.required && items.length === 0) {
        errors.push({ path: label, message: `${field.label} needs at least one item.` });
        return undefined;
      }
      return items;
    }

    case 'object': {
      if (!isPlainObject(raw)) {
        errors.push({ path: label, message: `${field.label} must be an object.` });
        return undefined;
      }
      const result = validateFields(field.fields ?? [], raw, path, errors);
      return result;
    }

    case 'repeater': {
      if (!Array.isArray(raw)) {
        errors.push({ path: label, message: `${field.label} must be a list.` });
        return undefined;
      }
      const maxItems = field.maxItems ?? 100;
      if (raw.length > maxItems) {
        errors.push({ path: label, message: `${field.label} may contain at most ${maxItems} items.` });
        return undefined;
      }
      const result: Record<string, unknown>[] = [];
      raw.forEach((item, index) => {
        const itemPath = `${label}[${index}]`;
        if (!isPlainObject(item)) {
          errors.push({ path: itemPath, message: `${field.label} items must be objects.` });
          return;
        }
        result.push(validateFields(field.fields ?? [], item, itemPath, errors));
      });
      if (field.required && result.length === 0) {
        errors.push({ path: label, message: `${field.label} needs at least one item.` });
        return undefined;
      }
      return result;
    }

    default: {
      errors.push({ path: label, message: `Unsupported field type.` });
      return undefined;
    }
  }
}

function validateFields(
  fields: readonly FieldDef[],
  raw: Record<string, unknown>,
  prefix: string,
  errors: ValidationIssue[]
): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const field of fields) {
    const path = prefix ? `${prefix}.${field.key}` : field.key;
    const value = validateField(field, raw[field.key], path, errors);
    if (value !== undefined) {
      result[field.key] = value;
    }
  }
  return result;
}

/**
 * Validates and sanitises a CMS entry payload for a collection.
 * Unknown keys are stripped (allow-list), required fields enforced,
 * strings length-limited and enums checked. Never throws.
 */
export function validateCmsValues(collectionId: string, input: unknown): ValidationResult {
  const def = getCollectionDef(collectionId);
  if (!def) {
    return { ok: false, errors: [{ path: '', message: `Unknown collection "${collectionId}".` }] };
  }
  if (!isPlainObject(input)) {
    return { ok: false, errors: [{ path: '', message: 'Entry values must be an object.' }] };
  }
  const errors: ValidationIssue[] = [];
  const values = validateFields(def.fields, input, '', errors);
  if (errors.length > 0) {
    return { ok: false, errors };
  }
  return { ok: true, values };
}

/** Validates an ISO datetime string for scheduling (server-side time check happens in the engine). */
export function isValidScheduleTime(value: unknown): value is string {
  return typeof value === 'string' && !Number.isNaN(Date.parse(value));
}
