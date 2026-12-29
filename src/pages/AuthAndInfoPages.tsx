import React, { useCallback, useEffect, useState } from 'react';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { ArrowLeft, Check, Crown, ExternalLink, Mail, Phone, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { db } from '../lib/firebase';
import { devlearnFetch } from '../lib/studentClient';
import { loadAutofillData, saveAutofillData } from '../lib/cookiePrefs';
import { DEVELOPER_INFO, DeveloperCard } from '../components/DeveloperCard';
import { UpiPaymentSection } from '../components/UpiPaymentSection';

export function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const { signInWithGoogle, loginWithEmail, registerWithEmail, sendReset, navigate, goBack, showToast } = useApp();
  const [name, setName] = useState(() => loadAutofillData().fullName || '');
  const [email, setEmail] = useState(() => loadAutofillData().email || '');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const saved = loadAutofillData();
    if (!name && saved.fullName) setName(saved.fullName);
    if (!email && saved.email) setEmail(saved.email);
  }, [name, email]);

  const handleGoogle = async () => {
    setError(null);
    setLoading(true);
    try {
      await signInWithGoogle();
      navigate('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google / Gmail sign-in failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    // Save only non-sensitive name/email in cookies if user allowed all cookies (NEVER password!)
    saveAutofillData({
      fullName: mode === 'register' ? name.trim() : undefined,
      email: email.trim(),
    });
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
          ? 'Direct email/password signup is disabled in Firebase Console. Click "Continue with Google / Gmail" above — it works immediately!'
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

        <span className="inline-block mb-2 rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-200">
          Optional — Not Required to Use NEXORA
        </span>

        <h1 className="font-display text-2xl font-bold tracking-tight mb-1">
          {mode === 'login' ? 'Sign in with Gmail / Email' : 'Create an optional account'}
        </h1>
        <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mb-5">
          Sign in with your Gmail account to sync progress across devices, or continue without signing up — your forms
          can still auto-fill using cookies.
        </p>

        <button
          type="button"
          onClick={handleGoogle}
          disabled={loading}
          className="w-full py-3 px-4 text-sm font-bold rounded-xl bg-gradient-to-r from-violet-600 via-fuchsia-600 to-cyan-500 text-white shadow-lg hover:brightness-110 transition cursor-pointer disabled:opacity-50 mb-4 inline-flex items-center justify-center gap-2"
        >
          <Mail className="w-4 h-4" aria-hidden="true" />
          <span>{loading ? 'Opening Gmail Sign-In...' : 'Continue with Google / Gmail'}</span>
        </button>

        <button
          type="button"
          onClick={() => navigate('/')}
          className="w-full py-2.5 px-4 text-xs font-semibold rounded-xl border border-light-outline-variant dark:border-white/20 text-light-on-surface dark:text-slate-200 hover:bg-white/5 transition cursor-pointer mb-5"
        >
          Continue without signing up →
        </button>

        <div className="relative text-center mb-5">
          <div className="border-t border-light-outline-variant dark:border-dark-outline-variant" />
          <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 px-2 text-xs text-slate-400 bg-light-surface-container-low dark:bg-dark-surface-container-low">
            or with Gmail / email &amp; password
          </span>
        </div>

        <form onSubmit={handleEmailSubmit} className="space-y-3">
          {mode === 'register' && (
            <input
              type="text"
              required
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Full name"
              className="w-full px-3.5 py-2.5 text-sm border border-light-outline-variant dark:border-dark-outline-variant rounded-lg bg-[#F4F0FF] dark:bg-[#170F38]"
            />
          )}
          <input
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Gmail or email address"
            className="w-full px-3.5 py-2.5 text-sm border border-light-outline-variant dark:border-dark-outline-variant rounded-lg bg-[#F4F0FF] dark:bg-[#170F38]"
          />
          <input
            type="password"
            required
            minLength={6}
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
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

interface UpiSubmissionSummary {
  id: string;
  referenceId: string;
  referenceType: 'utr_12' | 'txn_23';
  rounds: Array<1 | 2 | 3>;
  days: number;
  amountInr: number;
  status: 'pending_review' | 'approved' | 'rejected_suspended';
  submittedAt: string;
}

interface PaymentStatus {
  isPremium: boolean;
  expiresAt: string | null;
  daysRemaining: number;
  submissions: UpiSubmissionSummary[];
}

export function PricingPage() {
  const { navigate } = useApp();

  const freeFeatures = [
    'All 44 career pathways and interactive roadmaps',
    'All 13 programming language guides & tutorials',
    'All Round 1, Round 2 & Round 3 exams and certificates — ₹0',
    'NEXORA 5X Project Accelerator (33 roles, 330 unique projects)',
    'AI Interview Meeting Studio (voice & text practice)',
    'Career Game Arena (32 games × 90 rounds = 2,880 challenges)',
    'Resume library, builder (PDF + DOCX), and Career Gap Analyzer',
    'Optional Gmail sign-in & cookie auto-fill',
  ];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="space-y-2">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-widest text-emerald-200">
          <ShieldCheck className="h-3.5 w-3.5" /> 100% Free Forever
        </span>
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-light-on-surface dark:text-white">
          Full Free Access for Every Student
        </h1>
        <p className="text-sm text-light-on-surface-variant dark:text-slate-300">
          The payment system has been completely removed. Every course, roadmap, exam round, interview simulator, project lab, and game arena challenge is free with no charges or payment gates.
        </p>
      </div>

      <div className="p-6 rounded-2xl bg-gradient-to-br from-[#1A1344] via-[#13183A] to-[#0C2138] border border-emerald-400/45 text-white space-y-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-300">All-Access Student Plan</p>
            <h2 className="font-display text-2xl font-bold mt-0.5">Complete NEXORA Platform</h2>
          </div>
          <p className="font-mono text-4xl font-bold text-emerald-300">
            ₹0 <span className="text-xs font-normal text-slate-200">/ forever</span>
          </p>
        </div>

        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-sm text-slate-100">
          {freeFeatures.map((item) => (
            <li key={item} className="flex items-start gap-2">
              <Check className="w-4 h-4 text-emerald-400 mt-0.5 shrink-0" />
              <span>{item}</span>
            </li>
          ))}
        </ul>

        <div className="flex flex-wrap gap-3 pt-2">
          <button
            type="button"
            onClick={() => navigate('/assessments')}
            className="px-5 py-2.5 text-sm font-bold rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 transition cursor-pointer"
          >
            Start Free Exams →
          </button>
          <button
            type="button"
            onClick={() => navigate('/careers')}
            className="px-5 py-2.5 text-sm font-semibold rounded-xl border border-white/25 text-white hover:bg-white/10 transition cursor-pointer"
          >
            Explore Career Roadmaps
          </button>
        </div>
      </div>

      <DeveloperCard />
    </div>
  );
}

export function AboutPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-6">
      <h1 className="font-display text-3xl font-bold tracking-tight">About NEXORA &amp; Attribution</h1>
      <p className="text-sm text-light-on-surface-variant dark:text-slate-300 leading-relaxed">
        NEXORA is a unified career preparation platform developed by <strong>SharifShaik</strong> to help students
        choose a role, follow structured roadmaps, discover full-length tutorials in English, Hindi, or Telugu, craft
        ATS-readable resumes, take 3-round assessments, and earn QR-verifiable certificates.
      </p>

      <DeveloperCard />

      <div className="p-6 rounded-2xl bg-light-surface-container-low dark:bg-[#111632]/90 border border-light-outline-variant dark:border-white/10 space-y-3 text-sm text-light-on-surface-variant dark:text-slate-300">
        <h2 className="font-display font-semibold text-base text-light-on-surface dark:text-white">
          Content Sources &amp; Security
        </h2>
        <p>· All roadmap explanations, project ideas, resume samples, and interview answers in NEXORA are independently authored.</p>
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
        <p>· Exam passes (₹9 per round per day for Round 1, 2 &amp; 3) use direct PhonePe / UPI QR verification with backend 12-digit UTR and 23-character Transaction ID checks.</p>
      </div>
    </div>
  );
}

export function ContactPage() {
  const { user, profile, showToast, navigate } = useApp();
  const [name, setName] = useState(() => profile?.displayName || loadAutofillData().fullName || '');
  const [email, setEmail] = useState(() => profile?.email || loadAutofillData().email || '');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    const saved = loadAutofillData();
    if (!name && (profile?.displayName || saved.fullName)) setName(profile?.displayName || saved.fullName || '');
    if (!email && (profile?.email || saved.email)) setEmail(profile?.email || saved.email || '');
  }, [profile?.displayName, profile?.email, name, email]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    saveAutofillData({ fullName: name.trim(), email: email.trim() });
    if (!user) {
      showToast('Please sign in with Gmail (optional) to submit via the form, or email/call directly above.', 'info');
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
        <h1 className="font-display text-3xl font-bold tracking-tight mb-2">Contact NEXORA</h1>
        <p className="text-sm text-light-on-surface-variant dark:text-slate-300">
          Reach out directly to developer <strong>{DEVELOPER_INFO.name}</strong> for support, UPI exam payment help,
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
          <input required autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" className="w-full px-3.5 py-2.5 text-sm border border-light-outline-variant dark:border-white/15 rounded-xl bg-[#F4F0FF] dark:bg-[#0B0E1D]" />
          <input required autoComplete="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Your email" className="w-full px-3.5 py-2.5 text-sm border border-light-outline-variant dark:border-white/15 rounded-xl bg-[#F4F0FF] dark:bg-[#0B0E1D]" />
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
