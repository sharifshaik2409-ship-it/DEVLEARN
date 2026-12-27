import React, { useCallback, useEffect, useState } from 'react';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { AlertCircle, ArrowLeft, Check, Crown, ExternalLink, Lock, Mail, Phone, RefreshCw, ShieldCheck, Sparkles } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { db } from '../lib/firebase';
import { devlearnFetch } from '../lib/studentClient';
import { DEVELOPER_INFO, DeveloperCard } from '../components/DeveloperCard';
import { UpiPaymentSection } from '../components/UpiPaymentSection';

interface RazorpaySuccessResponse {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

interface RazorpayInstance {
  open: () => void;
  on: (event: string, handler: (resp: { error?: { description?: string } }) => void) => void;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RazorpayInstance;
  }
}

function loadRazorpayScript(): Promise<boolean> {
  if (typeof window !== 'undefined' && window.Razorpay) return Promise.resolve(true);
  return new Promise((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>('script[data-razorpay-checkout="true"]');
    if (existing) {
      existing.addEventListener('load', () => resolve(Boolean(window.Razorpay)), { once: true });
      existing.addEventListener('error', () => resolve(false), { once: true });
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.setAttribute('data-razorpay-checkout', 'true');
    script.onload = () => resolve(Boolean(window.Razorpay));
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const { signInWithGoogle, loginWithEmail, registerWithEmail, sendReset, navigate, goBack, showToast } = useApp();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGoogle = async () => {
    setError(null);
    setLoading(true);
    try {
      await signInWithGoogle();
      navigate('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google sign-in failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (mode === 'register') {
        await registerWithEmail(name, email, password);
      } else {
        await loginWithEmail(email, password);
      }
      navigate('/dashboard');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Authentication failed.';
      setError(
        msg.includes('operation-not-allowed')
          ? 'Email/Password sign-in is not yet enabled in your Firebase Console. Use Google Sign-In above, or enable Email/Password under Firebase Console > Authentication > Sign-in method.'
          : msg
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-6 py-16">
      <div className="p-8 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant">
        <button
          type="button"
          onClick={goBack}
          aria-label="Go back"
          className="mb-4 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border border-light-outline-variant dark:border-violet-400/30 bg-light-surface-container dark:bg-white/[0.06] text-light-on-surface dark:text-white hover:border-violet-400 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Back</span>
        </button>
        <h1 className="font-display text-2xl font-bold tracking-tight mb-1">
          {mode === 'login' ? 'Sign in to DEVLEARN' : 'Create your DEVLEARN account'}
        </h1>
        <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mb-6">
          Save roadmap progress, multilingual videos, interview prep, and resume drafts.
        </p>

        <button
          type="button"
          onClick={handleGoogle}
          disabled={loading}
          className="w-full py-2.5 px-4 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-light-surface-container-low dark:bg-dark-surface-container-low hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-50 mb-5"
        >
          Continue with Google
        </button>

        <div className="relative text-center mb-5">
          <div className="border-t border-light-outline-variant dark:border-dark-outline-variant" />
          <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 px-2 text-xs text-slate-400 bg-light-surface-container-low dark:bg-dark-surface-container-low">
            or with email
          </span>
        </div>

        <form onSubmit={handleEmailSubmit} className="space-y-3">
          {mode === 'register' && (
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Full name"
              className="w-full px-3.5 py-2.5 text-sm border border-light-outline-variant dark:border-dark-outline-variant rounded-lg bg-[#F4F0FF] dark:bg-[#170F38]"
            />
          )}
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email address"
            className="w-full px-3.5 py-2.5 text-sm border border-light-outline-variant dark:border-dark-outline-variant rounded-lg bg-[#F4F0FF] dark:bg-[#170F38]"
          />
          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password (min 6 characters)"
            className="w-full px-3.5 py-2.5 text-sm border border-light-outline-variant dark:border-dark-outline-variant rounded-lg bg-[#F4F0FF] dark:bg-[#170F38]"
          />
          {error && (
            <p className="text-xs text-rose-600 dark:text-rose-400 leading-relaxed">{error}</p>
          )}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 text-sm font-medium bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container hover:opacity-90 rounded-lg cursor-pointer disabled:opacity-50"
          >
            {mode === 'login' ? 'Sign in' : 'Create account'}
          </button>
        </form>

        <div className="mt-5 flex items-center justify-between text-xs text-slate-500">
          {mode === 'login' ? (
            <>
              <button type="button" onClick={() => navigate('/register')} className="hover:text-blue-600 cursor-pointer">
                Need an account? Register
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!email.trim()) return showToast('Enter your email above first.', 'info');
                  sendReset(email).catch((err) => showToast(err instanceof Error ? err.message : 'Reset failed', 'error'));
                }}
                className="hover:text-blue-600 cursor-pointer"
              >
                Forgot password?
              </button>
            </>
          ) : (
            <button type="button" onClick={() => navigate('/login')} className="hover:text-blue-600 cursor-pointer">
              Already have an account? Sign in
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

interface PaymentPlan {
  id: string;
  label: string;
  days: number;
  amountInr: number;
  tag: string;
}

interface PaymentConfig {
  configured: boolean;
  currency: string;
  pricePerDayInr: number;
  plans: PaymentPlan[];
  keyId: string | null;
  merchantName: string;
}

interface PaymentRecord {
  id: string;
  razorpayOrderId: string;
  razorpayPaymentId: string | null;
  days: number;
  amountInr: number;
  status: 'created' | 'verified' | 'failed';
  createdAt: string;
  verifiedAt: string | null;
}

interface PremiumStatus {
  isPremium: boolean;
  expiresAt: string | null;
  daysRemaining: number;
  totalDaysPurchased: number;
  payments: PaymentRecord[];
}

export function PricingPage() {
  const { navigate, user, profile, getIdToken, showToast } = useApp();
  const [config, setConfig] = useState<PaymentConfig>({
    configured: false,
    currency: 'INR',
    pricePerDayInr: 9,
    plans: [
      { id: 'day-1', label: '1 Day Trial Pass', days: 1, amountInr: 9, tag: 'Flexible' },
      { id: 'day-7', label: '7 Days Sprint', days: 7, amountInr: 63, tag: 'Weekly' },
      { id: 'day-30', label: '30 Days Pro Pass', days: 30, amountInr: 270, tag: 'Popular' },
      { id: 'day-90', label: '90 Days Semester Pass', days: 90, amountInr: 810, tag: 'Best Focus' },
    ],
    keyId: null,
    merchantName: 'DEVLEARN by SharifShaik',
  });
  const [status, setStatus] = useState<PremiumStatus | null>(null);
  const [selectedDays, setSelectedDays] = useState<number>(30);
  const [loadingPay, setLoadingPay] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const refreshBilling = useCallback(async () => {
    try {
      const cfgRes = await fetch('/api/payments/config');
      if (cfgRes.ok) setConfig((await cfgRes.json()) as PaymentConfig);
    } catch {
      // keep defaults
    }
    try {
      const token = await getIdToken();
      const stRes = await devlearnFetch('/api/payments/status', {
        idToken: token,
        studentName: profile?.displayName || user?.displayName || 'Student',
      });
      if (stRes.ok) setStatus((await stRes.json()) as PremiumStatus);
    } catch {
      // ignore
    }
  }, [getIdToken, profile?.displayName, user?.displayName]);

  useEffect(() => {
    void refreshBilling();
  }, [refreshBilling]);

  const totalAmountInr = Math.max(1, Math.min(365, selectedDays)) * config.pricePerDayInr;

  const handleRazorpayCheckout = async () => {
    setErrorMsg(null);
    setLoadingPay(true);
    try {
      const token = await getIdToken();
      const orderRes = await devlearnFetch('/api/payments/razorpay/order', {
        method: 'POST',
        idToken: token,
        studentName: profile?.displayName || user?.displayName || 'Student',
        body: JSON.stringify({ days: Math.max(1, Math.min(365, selectedDays)) }),
      });
      const orderData = (await orderRes.json()) as {
        orderId?: string;
        amountPaise?: number;
        amountInr?: number;
        currency?: string;
        days?: number;
        keyId?: string;
        prefillName?: string;
        prefillEmail?: string;
        error?: string;
      };

      if (!orderRes.ok || !orderData.orderId || !orderData.keyId) {
        setErrorMsg(orderData.error || 'Unable to start Razorpay checkout right now.');
        return;
      }

      const loaded = await loadRazorpayScript();
      if (!loaded || !window.Razorpay) {
        setErrorMsg('Could not load official Razorpay Checkout. Check your internet connection or ad blocker.');
        return;
      }

      const rzp = new window.Razorpay({
        key: orderData.keyId,
        amount: orderData.amountPaise,
        currency: orderData.currency || 'INR',
        name: 'DEVLEARN by SharifShaik',
        description: `DEVLEARN Premium Pass — ${orderData.days} day(s) @ ₹9/day`,
        order_id: orderData.orderId,
        prefill: {
          name: orderData.prefillName || profile?.displayName || '',
          email: orderData.prefillEmail || profile?.email || user?.email || '',
        },
        theme: { color: '#7C3AED' },
        handler: async (resp: RazorpaySuccessResponse) => {
          try {
            const verifyToken = await getIdToken();
            const verifyRes = await devlearnFetch('/api/payments/razorpay/verify', {
              method: 'POST',
              idToken: verifyToken,
              studentName: profile?.displayName || user?.displayName || 'Student',
              body: JSON.stringify({
                razorpay_order_id: resp.razorpay_order_id,
                razorpay_payment_id: resp.razorpay_payment_id,
                razorpay_signature: resp.razorpay_signature,
              }),
            });
            const verifyData = (await verifyRes.json()) as { verified?: boolean; daysAdded?: number; error?: string };
            if (!verifyRes.ok || !verifyData.verified) {
              setErrorMsg(verifyData.error || 'Payment verification failed. Contact support with your payment ID.');
              return;
            }
            showToast(`Premium activated! Added ${verifyData.daysAdded} day(s) via Razorpay.`, 'success');
            await refreshBilling();
          } catch {
            setErrorMsg('Network error verifying payment. Contact support if money was deducted.');
          }
        },
      });

      rzp.on('payment.failed', (fail) => {
        setErrorMsg(fail.error?.description || 'Payment failed or was cancelled.');
      });
      rzp.open();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to initiate payment.');
    } finally {
      setLoadingPay(false);
    }
  };

  const freeItems = [
    'All 44 career pathways and roadmaps',
    'All 13 programming language guides',
    'YouTube tutorial discovery (English, Hindi, Telugu)',
    'Original resume library & builder (PDF + DOCX)',
    'Skill progress tracking & Career Gap Analyzer',
    'Basic DEVLEARN AI career guidance',
  ];
  const premiumItems = [
    'Just ₹9 per day — pay only for the days you choose',
    'Priority extended AI career & resume reviews',
    'Full 3-round Skill Assessment & Certificate access',
    'Premium portfolio templates & Career Passport themes',
    'Personal Execution Engine & advanced analytics',
    'Direct developer priority support via SharifShaik',
  ];

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/40 bg-amber-400/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-widest text-amber-200 mb-3">
            <Crown className="h-3.5 w-3.5" />
            ₹9 / Day · Razorpay Approved Payments
          </span>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-light-on-surface dark:text-white">
            Student-Friendly Pricing
          </h1>
          <p className="mt-2 text-sm text-light-on-surface-variant dark:text-slate-300">
            Core roadmaps stay free forever. Upgrade to DEVLEARN Premium for just{' '}
            <strong className="text-amber-300">₹9 per day</strong> with secure, server-verified Razorpay payments (UPI,
            Cards, NetBanking &amp; Wallets).
          </p>
        </div>

        <div
          className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold ${
            config.configured
              ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
              : 'border-amber-400/40 bg-amber-500/15 text-amber-200'
          }`}
        >
          <ShieldCheck className="h-4 w-4 shrink-0" />
          <span>{config.configured ? 'Razorpay Checkout Live & Verified' : 'Razorpay Keys Pending Setup'}</span>
        </div>
      </div>

      {/* Active Premium Status Banner */}
      {status?.isPremium && status.expiresAt && (
        <div className="rounded-2xl border border-emerald-400/40 bg-gradient-to-r from-emerald-950/70 to-teal-950/60 p-5 text-white flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-300">
              <Sparkles className="h-5 w-5" />
            </span>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-300">Premium Membership Active</p>
              <p className="text-lg font-bold">
                {status.daysRemaining} day(s) remaining · Valid until{' '}
                {new Date(status.expiresAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
              </p>
            </div>
          </div>
          <span className="rounded-full border border-emerald-400/35 bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-200">
            Verified via Razorpay
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Free Tier */}
        <div className="lg:col-span-5 p-6 sm:p-7 rounded-2xl bg-light-surface-container-low dark:bg-[#111632]/90 border border-light-outline-variant dark:border-white/10 flex flex-col">
          <p className="text-xs text-slate-400 mb-1">Always Free</p>
          <h2 className="font-display text-2xl font-bold text-light-on-surface dark:text-white mb-1">Free Plan</h2>
          <p className="font-mono text-4xl font-bold text-light-on-surface dark:text-white mb-5">
            ₹0 <span className="text-xs font-normal text-slate-400">/ forever</span>
          </p>
          <ul className="space-y-2.5 text-sm text-light-on-surface-variant dark:text-slate-300 flex-1 mb-6">
            {freeItems.map((i) => (
              <li key={i} className="flex items-start gap-2">
                <Check className="w-4 h-4 text-emerald-400 mt-0.5 shrink-0" />
                <span>{i}</span>
              </li>
            ))}
          </ul>
          <button
            type="button"
            onClick={() => navigate('/careers')}
            className="w-full py-2.5 text-sm font-semibold border border-light-outline-variant dark:border-white/20 rounded-xl hover:bg-white/5 cursor-pointer"
          >
            Continue Free
          </button>
        </div>

        {/* Premium ₹9/Day Razorpay Tier */}
        <div className="lg:col-span-7 p-6 sm:p-7 rounded-2xl bg-gradient-to-br from-[#1A1344] via-[#13183A] to-[#0C2138] border border-violet-400/50 text-white shadow-[0_0_40px_-10px_rgba(139,92,246,0.6)] flex flex-col space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-amber-300">DEVLEARN Premium</p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold mt-0.5">₹9 / Day Pass</h2>
            </div>
            <div className="text-right">
              <p className="text-[11px] uppercase tracking-wider text-slate-300">Total Payable</p>
              <p className="font-mono text-3xl font-bold text-amber-300">₹{totalAmountInr}</p>
              <p className="text-[11px] text-slate-300">
                {selectedDays} day(s) × ₹{config.pricePerDayInr}/day
              </p>
            </div>
          </div>

          {/* Quick Day Plan Selector */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {config.plans.map((p) => {
              const active = selectedDays === p.days;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSelectedDays(p.days)}
                  className={`rounded-xl border p-3 text-left transition cursor-pointer ${
                    active
                      ? 'border-amber-300 bg-amber-400/20 shadow-[0_0_20px_-6px_rgba(251,191,36,0.7)]'
                      : 'border-white/15 bg-white/5 hover:bg-white/10'
                  }`}
                >
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-amber-200">{p.tag}</p>
                  <p className="mt-1 text-sm font-bold text-white">{p.days} {p.days === 1 ? 'Day' : 'Days'}</p>
                  <p className="font-mono text-xs text-slate-200">₹{p.amountInr}</p>
                </button>
              );
            })}
          </div>

          {/* Custom Days Input */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#0A0E22]/70 px-4 py-3">
            <label htmlFor="custom-days" className="text-xs font-medium text-slate-200">
              Custom duration (1–365 days at ₹9/day):
            </label>
            <div className="flex items-center gap-2">
              <input
                id="custom-days"
                type="number"
                min={1}
                max={365}
                value={selectedDays}
                onChange={(e) => setSelectedDays(Math.max(1, Math.min(365, Number(e.target.value) || 1)))}
                className="w-20 rounded-lg border border-white/20 bg-[#121632] px-2.5 py-1.5 text-center font-mono text-sm text-white outline-none focus:border-amber-300"
              />
              <span className="text-xs text-slate-300">days = ₹{totalAmountInr}</span>
            </div>
          </div>

          <ul className="grid sm:grid-cols-2 gap-2 text-xs text-slate-200">
            {premiumItems.map((i) => (
              <li key={i} className="flex items-start gap-2">
                <Check className="w-3.5 h-3.5 text-amber-300 mt-0.5 shrink-0" />
                <span>{i}</span>
              </li>
            ))}
          </ul>

          {errorMsg && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-400/40 bg-rose-500/15 p-3 text-xs text-rose-200">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-300" />
              <span>{errorMsg}</span>
            </div>
          )}

          {!config.configured && (
            <div className="flex items-start gap-2 rounded-xl border border-amber-400/35 bg-amber-500/10 p-3 text-xs text-amber-100">
              <Lock className="h-4 w-4 shrink-0 mt-0.5 text-amber-300" />
              <span>
                Approved Razorpay checkout activates automatically once{' '}
                <code className="font-mono text-amber-200">RAZORPAY_KEY_ID</code> and{' '}
                <code className="font-mono text-amber-200">RAZORPAY_KEY_SECRET</code> are added in{' '}
                <strong>Settings &gt; Secrets</strong>. No fake charges are processed in preview mode.
              </span>
            </div>
          )}

          <button
            type="button"
            disabled={loadingPay}
            onClick={handleRazorpayCheckout}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 via-orange-400 to-fuchsia-500 py-3.5 text-sm font-bold text-[#140B29] shadow-lg shadow-amber-900/30 transition hover:brightness-110 disabled:opacity-50 cursor-pointer"
          >
            {loadingPay ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Crown className="h-4 w-4" />}
            {loadingPay ? 'Preparing Secure Razorpay Order...' : `Pay ₹${totalAmountInr} with Razorpay`}
          </button>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-300 pt-1">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-300" />
              UPI · Cards · NetBanking · Wallets · HMAC-SHA256 Verified
            </span>
            <span>Amount calculated strictly on server</span>
          </div>
        </div>
      </div>

      {/* Direct PhonePe / UPI QR Payment Flow (Warning Gate -> QR -> 12/23-Char Check -> Exam Launch) */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-xl font-bold text-light-on-surface dark:text-white">
              Direct UPI / PhonePe Scanner Payment
            </h2>
            <p className="text-xs text-light-on-surface-variant dark:text-slate-400">
              Pay ₹{totalAmountInr} ({selectedDays} day{selectedDays > 1 ? 's' : ''} × ₹9/day) via PhonePe QR &amp; verify your 12-digit UTR or 23-char Transaction ID to launch the exam countdown.
            </p>
          </div>
        </div>
        <UpiPaymentSection
          amountInr={totalAmountInr}
          days={selectedDays}
          onVerifiedLaunch={(res) => {
            showToast('Payment reference verified! Launching 1:15 exam check-in...', 'success');
            navigate(`/assessments?launch=1&ref=${encodeURIComponent(res.referenceId)}`);
          }}
        />
      </div>

      {/* Verified Payment History */}
      {status && status.payments.length > 0 && (
        <div className="rounded-2xl border border-white/10 bg-[#121629]/85 p-5 space-y-3">
          <h3 className="font-display text-sm font-bold text-white">Your Razorpay Payment History</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="border-b border-white/10 text-[11px] uppercase text-slate-400">
                <tr>
                  <th className="py-2 pr-4">Order ID</th>
                  <th className="py-2 pr-4">Duration</th>
                  <th className="py-2 pr-4">Amount</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {status.payments.map((p) => (
                  <tr key={p.id}>
                    <td className="py-2 pr-4 font-mono text-[11px]">{p.razorpayOrderId}</td>
                    <td className="py-2 pr-4">{p.days} day(s)</td>
                    <td className="py-2 pr-4 font-mono">₹{p.amountInr}</td>
                    <td className="py-2 pr-4">
                      <span
                        className={`rounded-md px-2 py-0.5 text-[10px] font-semibold uppercase ${
                          p.status === 'verified'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-amber-500/15 text-amber-200'
                        }`}
                      >
                        {p.status}
                      </span>
                    </td>
                    <td className="py-2">{new Date(p.createdAt).toLocaleDateString('en-IN')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Developer & Billing Support Card */}
      <DeveloperCard />
    </div>
  );
}

export function AboutPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-6">
      <h1 className="font-display text-3xl font-bold tracking-tight">About DEVLEARN &amp; Attribution</h1>
      <p className="text-sm text-light-on-surface-variant dark:text-slate-300 leading-relaxed">
        DEVLEARN is a unified career preparation platform developed by <strong>SharifShaik</strong> to help students
        choose a role, follow structured roadmaps, discover full-length tutorials in English, Hindi, or Telugu, craft
        ATS-readable resumes, take 3-round assessments, and earn QR-verifiable certificates.
      </p>

      <DeveloperCard />

      <div className="p-6 rounded-2xl bg-light-surface-container-low dark:bg-[#111632]/90 border border-light-outline-variant dark:border-white/10 space-y-3 text-sm text-light-on-surface-variant dark:text-slate-300">
        <h2 className="font-display font-semibold text-base text-light-on-surface dark:text-white">
          Content Sources &amp; Security
        </h2>
        <p>· All roadmap explanations, project ideas, resume samples, and interview answers in DEVLEARN are independently authored.</p>
        <p>
          · External structural references link directly to{' '}
          <a href="https://roadmap.sh/" target="_blank" rel="noopener noreferrer" className="text-cyan-400 hover:underline inline-flex items-center gap-0.5">
            roadmap.sh <ExternalLink className="w-3 h-3" />
          </a>{' '}
          and official technology documentation.
        </p>
        <p>
          · Resume inspiration acknowledges{' '}
          <a href="https://resumod.co/sample-resumes" target="_blank" rel="noopener noreferrer" className="text-cyan-400 hover:underline inline-flex items-center gap-0.5">
            Resumod <ExternalLink className="w-3 h-3" />
          </a>{' '}
          without copying protected templates.
        </p>
        <p>· YouTube tutorials are retrieved live via YouTube Data API v3 when configured, never fabricated.</p>
        <p>· Payments are processed exclusively through Razorpay with server-side amount calculation and HMAC-SHA256 signature verification.</p>
      </div>
    </div>
  );
}

export function ContactPage() {
  const { user, profile, showToast, navigate } = useApp();
  const [name, setName] = useState(profile?.displayName || '');
  const [email, setEmail] = useState(profile?.email || '');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      showToast('Please sign in to submit a contact message.', 'info');
      navigate('/login');
      return;
    }
    setSending(true);
    try {
      await addDoc(collection(db, 'contact_messages'), {
        userId: user.uid,
        name: name.trim().slice(0, 120),
        email: email.trim().slice(0, 200),
        subject: subject.trim().slice(0, 180),
        message: message.trim().slice(0, 2000),
        status: 'open',
        createdAt: serverTimestamp(),
      });
      setSubject('');
      setMessage('');
      showToast('Message submitted. Thank you for the feedback.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to send message.', 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight mb-2">Contact DEVLEARN</h1>
        <p className="text-sm text-light-on-surface-variant dark:text-slate-300">
          Reach out directly to developer <strong>{DEVELOPER_INFO.name}</strong> for support, Razorpay billing help,
          partnerships, or feedback.
        </p>
      </div>

      <DeveloperCard />

      <div className="grid gap-6 md:grid-cols-12">
        <div className="md:col-span-5 space-y-3">
          <a
            href={DEVELOPER_INFO.phoneHref}
            className="flex items-center gap-3 rounded-2xl border border-cyan-400/30 bg-[#111632]/90 p-4 text-white hover:border-cyan-300 transition"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500/20 text-cyan-300">
              <Phone className="h-5 w-5" />
            </span>
            <div>
              <p className="text-[11px] uppercase tracking-wider text-slate-400">Direct Phone</p>
              <p className="font-mono text-sm font-bold text-cyan-200">{DEVELOPER_INFO.phone}</p>
            </div>
          </a>
          <a
            href={DEVELOPER_INFO.emailHref}
            className="flex items-center gap-3 rounded-2xl border border-violet-400/30 bg-[#111632]/90 p-4 text-white hover:border-violet-300 transition"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/20 text-violet-300">
              <Mail className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p className="text-[11px] uppercase tracking-wider text-slate-400">Direct Email</p>
              <p className="truncate text-sm font-bold text-violet-200">{DEVELOPER_INFO.email}</p>
            </div>
          </a>
        </div>

        <form
          onSubmit={handleSubmit}
          className="md:col-span-7 p-6 rounded-2xl bg-light-surface-container-low dark:bg-[#111632]/90 border border-light-outline-variant dark:border-white/10 space-y-4"
        >
          <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" className="w-full px-3.5 py-2.5 text-sm border border-light-outline-variant dark:border-white/15 rounded-xl bg-[#F4F0FF] dark:bg-[#0B0E1D]" />
          <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Your email" className="w-full px-3.5 py-2.5 text-sm border border-light-outline-variant dark:border-white/15 rounded-xl bg-[#F4F0FF] dark:bg-[#0B0E1D]" />
          <input required value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Subject" className="w-full px-3.5 py-2.5 text-sm border border-light-outline-variant dark:border-white/15 rounded-xl bg-[#F4F0FF] dark:bg-[#0B0E1D]" />
          <textarea required rows={4} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="How can we help?" className="w-full px-3.5 py-2.5 text-sm border border-light-outline-variant dark:border-white/15 rounded-xl bg-[#F4F0FF] dark:bg-[#0B0E1D]" />
          <button type="submit" disabled={sending} className="px-5 py-2.5 text-sm font-semibold explore-cta text-white hover:opacity-95 rounded-xl cursor-pointer disabled:opacity-50">
            {sending ? 'Sending...' : 'Send message'}
          </button>
        </form>
      </div>
    </div>
  );
}
