/**
 * Safe cookie consent & non-sensitive profile auto-fill helper.
 * NEVER store passwords, auth tokens, payment secrets, or sensitive credentials here.
 */

export type CookieConsentValue = 'accepted' | 'declined' | null;

export interface AutofillProfile {
  fullName?: string;
  email?: string;
  phone?: string;
  location?: string;
  college?: string;
  graduationYear?: string;
  linkedin?: string;
  github?: string;
}

const CONSENT_COOKIE = 'devlearn_cookie_consent';
const AUTOFILL_COOKIE = 'devlearn_autofill';
const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;
const ALLOWED_KEYS: Array<keyof AutofillProfile> = [
  'fullName',
  'email',
  'phone',
  'location',
  'college',
  'graduationYear',
  'linkedin',
  'github',
];

function readCookie(name: string): string | null {
  if (typeof document === 'undefined') return null;
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = document.cookie.match(new RegExp(`(?:^|;\\s*)${escaped}=([^;]*)`));
  if (!match) return null;
  try {
    return decodeURIComponent(match[1]);
  } catch {
    return null;
  }
}

function writeCookie(name: string, value: string, maxAgeSeconds: number): void {
  if (typeof document === 'undefined') return;
  const secure = typeof window !== 'undefined' && window.location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=${maxAgeSeconds}; SameSite=Lax${secure}`;
}

function deleteCookie(name: string): void {
  if (typeof document === 'undefined') return;
  document.cookie = `${name}=; path=/; max-age=0; SameSite=Lax`;
}

export function getCookieConsent(): CookieConsentValue {
  const val = readCookie(CONSENT_COOKIE);
  if (val === 'accepted' || val === 'declined') return val;
  return null;
}

export function setCookieConsent(value: 'accepted' | 'declined'): void {
  writeCookie(CONSENT_COOKIE, value, ONE_YEAR_SECONDS);
  if (value === 'declined') {
    deleteCookie(AUTOFILL_COOKIE);
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('devlearn:cookie-consent', { detail: value }));
  }
}

export function loadAutofillData(): AutofillProfile {
  if (getCookieConsent() !== 'accepted') return {};
  const raw = readCookie(AUTOFILL_COOKIE);
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const clean: AutofillProfile = {};
    for (const key of ALLOWED_KEYS) {
      const val = parsed[key];
      if (typeof val === 'string' && val.trim()) {
        clean[key] = val.trim().slice(0, 160);
      }
    }
    return clean;
  } catch {
    return {};
  }
}

export function saveAutofillData(partial: Partial<AutofillProfile>): void {
  if (getCookieConsent() !== 'accepted') return;
  const current = loadAutofillData();
  const next: AutofillProfile = { ...current };
  for (const key of ALLOWED_KEYS) {
    const val = partial[key];
    if (typeof val === 'string' && val.trim()) {
      next[key] = val.trim().slice(0, 160);
    }
  }
  const serialized = JSON.stringify(next);
  // Keep cookie comfortably under the 4KB browser limit
  if (serialized.length <= 3200) {
    writeCookie(AUTOFILL_COOKIE, serialized, ONE_YEAR_SECONDS);
  }
}

export function clearAutofillData(): void {
  deleteCookie(AUTOFILL_COOKIE);
}
