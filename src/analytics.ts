/**
 * Consent-gated Google Analytics 4.
 *
 * Nothing is loaded, and no cookie is set, until the visitor has accepted
 * optional cookies (see src/consent.ts). Declining keeps GA completely off.
 */

import { hasConsent } from './consent';

const MEASUREMENT_ID: string | undefined =
  import.meta.env.VITE_GA_MEASUREMENT_ID || import.meta.env.VITE_FIREBASE_MEASUREMENT_ID;

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

let initialised = false;

export const initAnalytics = (): void => {
  if (!MEASUREMENT_ID || !hasConsent() || initialised) return;
  if (document.getElementById('ga4-script')) { initialised = true; return; }
  initialised = true;

  window.dataLayer = window.dataLayer || [];
  // Standard gtag shim: pushes the arguments object, exactly like the snippet.
  // eslint-disable-next-line prefer-rest-params
  window.gtag = function gtag() { window.dataLayer!.push(arguments); } as (...args: unknown[]) => void;

  window.gtag('js', new Date());
  window.gtag('config', MEASUREMENT_ID, { anonymize_ip: true });

  const script = document.createElement('script');
  script.id = 'ga4-script';
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${MEASUREMENT_ID}`;
  script.dataset.consent = 'analytics';
  document.head.appendChild(script);

  // Hash-based routing: report each view change as a page_view.
  window.addEventListener('hashchange', () => {
    window.gtag?.('event', 'page_view', {
      page_path: window.location.pathname + window.location.hash,
      page_location: window.location.href,
    });
  });
};

export const trackEvent = (name: string, params: Record<string, unknown> = {}): void => {
  if (!hasConsent() || typeof window.gtag !== 'function') return;
  window.gtag('event', name, params);
};
