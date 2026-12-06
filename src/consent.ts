/**
 * First-party cookie consent helpers.
 *
 * No third-party script may be injected unless `hasConsent()` returns true.
 * The choice is stored locally with a timestamp and version, and can be
 * changed at any time from the footer's "Cookie settings" control.
 */

export type ConsentChoice = 'accepted' | 'declined';

export interface ConsentRecord {
  choice: ConsentChoice;
  ts: string;
  version: number;
}

export const CONSENT_KEY = 'wellth_cookie_consent';
export const CONSENT_VERSION = 1;
export const COOKIE_SETTINGS_EVENT = 'iws:open-cookie-settings';

type ReadableStorage = Pick<Storage, 'getItem'>;
type WritableStorage = Pick<Storage, 'setItem'>;

const defaultStorage = (): Storage => window.localStorage;

export const readConsent = (storage: ReadableStorage = defaultStorage()): ConsentRecord | null => {
  try {
    const raw = storage.getItem(CONSENT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ConsentRecord>;
    if (
      (parsed.choice === 'accepted' || parsed.choice === 'declined') &&
      typeof parsed.ts === 'string' &&
      typeof parsed.version === 'number'
    ) {
      return parsed as ConsentRecord;
    }
    return null;
  } catch {
    return null;
  }
};

export const saveConsent = (
  choice: ConsentChoice,
  storage: WritableStorage = defaultStorage(),
): ConsentRecord => {
  const record: ConsentRecord = {
    choice,
    ts: new Date().toISOString(),
    version: CONSENT_VERSION,
  };
  storage.setItem(CONSENT_KEY, JSON.stringify(record));
  return record;
};

export const hasConsent = (storage: ReadableStorage = defaultStorage()): boolean =>
  readConsent(storage)?.choice === 'accepted';

export const openCookieSettings = (): void => {
  window.dispatchEvent(new Event(COOKIE_SETTINGS_EVENT));
};

/**
 * Inject an optional third-party script only after consent.
 * Safe to call repeatedly; an existing element is left untouched.
 */
export const loadOptionalScript = (src: string, id: string): void => {
  if (!hasConsent()) return;
  if (document.getElementById(id)) return;
  const script = document.createElement('script');
  script.id = id;
  script.src = src;
  script.async = true;
  script.dataset.consent = 'analytics';
  document.head.appendChild(script);
};
