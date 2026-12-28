import React, { useEffect, useState } from 'react';
import { Cookie, ShieldCheck, X } from 'lucide-react';
import { getCookieConsent, setCookieConsent } from '../lib/cookiePrefs';

export function CookieConsentBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    setVisible(getCookieConsent() === null);
    const onChange = () => setVisible(getCookieConsent() === null);
    window.addEventListener('devlearn:cookie-consent', onChange);
    return () => window.removeEventListener('devlearn:cookie-consent', onChange);
  }, []);

  if (!visible) return null;

  const acceptAll = () => {
    setCookieConsent('accepted');
    setVisible(false);
  };

  const declineOptional = () => {
    setCookieConsent('declined');
    setVisible(false);
  };

  return (
    <div
      role="dialog"
      aria-live="polite"
      aria-label="Cookie consent"
      className="fixed bottom-4 left-4 right-4 z-[60] mx-auto max-w-3xl rounded-2xl border border-violet-400/50 bg-[#0F1228]/95 p-4 sm:p-5 text-white shadow-[0_12px_48px_-10px_rgba(124,58,237,0.65)] backdrop-blur-xl"
    >
      <div className="flex flex-col sm:flex-row sm:items-center gap-4">
        <div className="flex items-start gap-3 flex-1 min-w-0">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500/30 to-cyan-500/30 border border-violet-300/30 text-cyan-200">
            <Cookie className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="space-y-1">
            <h2 className="font-display text-sm font-bold text-white flex items-center gap-1.5">
              Allow Cookies for Auto-Fill &amp; Saved Details
            </h2>
            <p className="text-xs text-slate-300 leading-relaxed">
              Allow all cookies to save your non-sensitive details (name, email, phone, location, and links) in your
              browser so forms auto-fill automatically next time you visit — even without signing up. We never store
              passwords in cookies.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={declineOptional}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/5 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10 transition cursor-pointer"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            Essential Only
          </button>
          <button
            type="button"
            onClick={acceptAll}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-500 via-fuchsia-500 to-cyan-400 px-4 py-2 text-xs font-bold text-white shadow-lg hover:brightness-110 transition cursor-pointer"
          >
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Allow All Cookies
          </button>
        </div>
      </div>
    </div>
  );
}
