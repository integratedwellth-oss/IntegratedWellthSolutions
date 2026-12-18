import { describe, it, expect } from 'vitest';
import {
  CMS_COLLECTIONS,
  getCollectionDef,
  isValidScheduleTime,
  isValidSlug,
  isValidUrlOrPath,
  slugify,
  validateCmsValues,
} from '../functions/src/cms/schema';
import { DEFAULT_CMS_ENTRIES, getDefaultCollectionItems } from '../src/cms/defaults';

const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

function getDefaultValues(collectionId: string): Record<string, unknown> {
  const entry = DEFAULT_CMS_ENTRIES[collectionId]?.[0];
  if (!entry) throw new Error(`No default entry for ${collectionId}`);
  return clone(entry.values as Record<string, unknown>);
}

describe('CMS schema — bundled defaults', () => {
  it('defines every collection with unique ids and valid fields', () => {
    const ids = CMS_COLLECTIONS.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const collection of CMS_COLLECTIONS) {
      expect(collection.fields.length).toBeGreaterThan(0);
      expect(DEFAULT_CMS_ENTRIES[collection.id]?.length || 0).toBeGreaterThan(0);
    }
  });

  it('validates every bundled default entry against the canonical schema', () => {
    for (const collection of CMS_COLLECTIONS) {
      for (const entry of DEFAULT_CMS_ENTRIES[collection.id]) {
        const result = validateCmsValues(collection.id, entry.values);
        if (!result.ok) {
          throw new Error(
            `${collection.id}/${entry.id}: ${result.errors.map((e) => `${e.path}: ${e.message}`).join('; ')}`
          );
        }
        expect(result.ok).toBe(true);
      }
    }
  });

  it('keeps slug values unique inside each default collection', () => {
    for (const collection of CMS_COLLECTIONS) {
      if (!collection.slugField) continue;
      const slugs = DEFAULT_CMS_ENTRIES[collection.id]
        .map((entry) => entry.values[collection.slugField as string])
        .filter((slug): slug is string => typeof slug === 'string');
      expect(new Set(slugs).size).toBe(slugs.length);
    }
  });

  it('exposes default delivery items in the public shape', () => {
    const audiences = getDefaultCollectionItems('audiences');
    expect(audiences.length).toBeGreaterThan(0);
    expect(audiences[0]).toMatchObject({ id: expect.any(String), slug: expect.any(String), values: expect.any(Object) });
    expect(getDefaultCollectionItems('unknownCollection')).toEqual([]);
  });
});

describe('CMS schema — validation rules', () => {
  it('rejects unknown collections and non-object payloads', () => {
    expect(validateCmsValues('notACollection', {}).ok).toBe(false);
    expect(validateCmsValues('pillars', null).ok).toBe(false);
    expect(validateCmsValues('pillars', []).ok).toBe(false);
    expect(getCollectionDef('notACollection')).toBeUndefined();
  });

  it('reports required fields with their field path', () => {
    const result = validateCmsValues('pillars', {});
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.map((e) => e.path).sort()).toEqual(['description', 'iconName', 'title']);
    }
  });

  it('strips unknown keys and trims strings', () => {
    const result = validateCmsValues('pillars', {
      title: '  Financial Integrity  ',
      description: '  Robust accounting.  ',
      iconName: 'ShieldCheck',
      order: 2,
      injected: 'should be removed',
    });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.values).toEqual({
        title: 'Financial Integrity',
        description: 'Robust accounting.',
        iconName: 'ShieldCheck',
        order: 2,
      });
      expect(result.values).not.toHaveProperty('injected');
    }
  });

  it('validates slugs and normalises markdown line endings', () => {
    const base = getDefaultValues('blogPosts');
    expect(validateCmsValues('blogPosts', { ...base, slug: 'Bad Slug!' }).ok).toBe(false);
    expect(validateCmsValues('blogPosts', { ...base, slug: 'valid-slug-2026' }).ok).toBe(true);

    const result = validateCmsValues('blogPosts', { ...base, content: '## Heading\r\n\r\nBody text' });
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.values.content).toBe('## Heading\n\nBody text');
  });

  it('enforces select options, numbers and boolean types', () => {
    const pillar = getDefaultValues('pillars');
    const badOption = validateCmsValues('pillars', { ...pillar, iconName: 'NotAnIcon' });
    expect(badOption.ok).toBe(false);
    if (!badOption.ok) expect(badOption.errors[0].path).toBe('iconName');

    const service = getDefaultValues('servicePackages');
    const badNumber = validateCmsValues('servicePackages', { ...service, regularPrice: -1 });
    expect(badNumber.ok).toBe(false);
    if (!badNumber.ok) expect(badNumber.errors[0].path).toBe('regularPrice');

    const badBoolean = validateCmsValues('pillars', { ...pillar, order: 'first' });
    expect(badBoolean.ok).toBe(false);
    if (!badBoolean.ok) expect(badBoolean.errors[0].path).toBe('order');

    const badFlag = validateCmsValues('siteSettings', {
      ...getDefaultValues('siteSettings'),
      alertBar: { ...(getDefaultValues('siteSettings').alertBar as object), enabled: 'yes' },
    });
    expect(badFlag.ok).toBe(false);
    if (!badFlag.ok) expect(badFlag.errors[0].path).toBe('alertBar.enabled');
  });

  it('validates emails, URLs and nested repeaters', () => {
    const team = getDefaultValues('teamMembers');
    expect(validateCmsValues('teamMembers', { ...team, email: 'not-an-email' }).ok).toBe(false);
    expect(validateCmsValues('teamMembers', { ...team, image: 'javascript:alert(1)' }).ok).toBe(false);
    expect(validateCmsValues('teamMembers', { ...team, image: '/images/team.jpg' }).ok).toBe(true);

    const settings = getDefaultValues('siteSettings');
    expect(validateCmsValues('siteSettings', { ...settings, website: 'ftp://example.com' }).ok).toBe(false);
    expect(validateCmsValues('siteSettings', { ...settings, website: 'https://example.com' }).ok).toBe(true);

    const badRepeater = validateCmsValues('siteSettings', {
      ...settings,
      navLinks: [{ label: 'Home' }],
    });
    expect(badRepeater.ok).toBe(false);
    if (!badRepeater.ok) expect(badRepeater.errors[0].path).toBe('navLinks[0].hash');
  });

  it('accepts small base64 image data URLs and rejects oversized or non-image data URLs', () => {
    const gallery = getDefaultValues('galleryItems');
    const smallDataUrl = `data:image/jpeg;base64,${'A'.repeat(64)}`;
    const ok = validateCmsValues('galleryItems', { ...gallery, image: smallDataUrl });
    expect(ok.ok).toBe(true);
    if (ok.ok) expect(ok.values.image).toBe(smallDataUrl);

    const hugeDataUrl = `data:image/jpeg;base64,${'A'.repeat(400001)}`;
    const huge = validateCmsValues('galleryItems', { ...gallery, image: hugeDataUrl });
    expect(huge.ok).toBe(false);
    if (!huge.ok) expect(huge.errors[0].path).toBe('image');

    expect(
      validateCmsValues('galleryItems', { ...gallery, image: 'data:text/html;base64,PHNjcmlwdD4=' }).ok
    ).toBe(false);
    expect(
      validateCmsValues('galleryItems', { ...gallery, image: 'data:image/png,notbase64' }).ok
    ).toBe(false);
  });

  it('trims list items and drops empty entries', () => {
    const settings = getDefaultValues('siteSettings');
    const result = validateCmsValues('siteSettings', {
      ...settings,
      seo: { ...(settings.seo as object), keywords: ['  tax ', '', '  ', 'accounting'] },
    });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect((result.values.seo as { keywords: string[] }).keywords).toEqual(['tax', 'accounting']);
    }
  });
});

describe('CMS schema — helpers', () => {
  it('validates slugs', () => {
    expect(isValidSlug('who-we-help')).toBe(true);
    expect(isValidSlug('services2026')).toBe(true);
    expect(isValidSlug('Bad-Slug')).toBe(false);
    expect(isValidSlug('-leading')).toBe(false);
    expect(isValidSlug('double--hyphen')).toBe(false);
    expect(isValidSlug('has space')).toBe(false);
    expect(isValidSlug('a'.repeat(121))).toBe(false);
  });

  it('slugifies titles', () => {
    expect(slugify('South Africa’s 2026 Tax Compliance Blueprint!')).toBe(
      'south-africa-s-2026-tax-compliance-blueprint'
    );
    expect(slugify('  --Hello   World--  ')).toBe('hello-world');
    expect(slugify('Café & Crème')).toBe('cafe-creme');
  });

  it('accepts http(s), mailto, tel, hashes and site paths as URLs', () => {
    expect(isValidUrlOrPath('https://example.com/a')).toBe(true);
    expect(isValidUrlOrPath('mailto:hello@example.com')).toBe(true);
    expect(isValidUrlOrPath('tel:+27123456789')).toBe(true);
    expect(isValidUrlOrPath('#services')).toBe(true);
    expect(isValidUrlOrPath('/images/logo.png')).toBe(true);
    expect(isValidUrlOrPath('javascript:alert(1)')).toBe(false);
    expect(isValidUrlOrPath('ftp://example.com')).toBe(false);
  });

  it('validates schedule timestamps', () => {
    expect(isValidScheduleTime('2026-12-31T10:00:00.000Z')).toBe(true);
    expect(isValidScheduleTime('not a date')).toBe(false);
    expect(isValidScheduleTime(12345)).toBe(false);
  });
});
