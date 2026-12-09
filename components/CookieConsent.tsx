import React, { useCallback, useEffect, useState } from 'react';
import Button from './Button';
import { readConsent, saveConsent } from '../src/consent';
import { initAnalytics } from '../src/analytics';

const CookieConsent: React.FC = () => {
  const [record, setRecord] = useState(() => readConsent());

  useEffect(() => {
    const handler = () => setRecord(readConsent());
    window.addEventListener('iws:open-cookie-settings', handler);
    return () => window.removeEventListener('iws:open-cookie-settings', handler);
  }, []);

  const accept = useCallback(() => {
    saveConsent('accepted');
    initAnalytics();
    setRecord(readConsent());
  }, []);

  const decline = useCallback(() => {
    saveConsent('declined');
    setRecord(readConsent());
  }, []);

  // A saved choice never shows the banner again; the footer's
  // "Cookie settings" control re-opens it so the choice can be changed.
  if (record) return null;

  return (
    <div className="fixed bottom-0 w-full bg-white border-t border-gray-200 shadow-2xl p-4 z-50 flex flex-col md:flex-row items-center justify-between gap-4">
      <div className="text-sm text-gray-600">
        We use cookies to ensure you get the best experience on our website. You can accept or decline
        optional storage and analytics features — strictly necessary first-party storage is always used.
        See our <a href="#privacy" className="text-brand-600 underline">Privacy Policy</a>.
      </div>
      <div className="flex gap-2">
        <Button size="sm" onClick={accept}>Accept</Button>
        <Button size="sm" variant="outline" onClick={decline}>Decline</Button>
      </div>
    </div>
  );
};

export default CookieConsent;
