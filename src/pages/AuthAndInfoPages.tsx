import React, { useState } from 'react';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { Check, ExternalLink } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { db } from '../lib/firebase';

export function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const { signInWithGoogle, loginWithEmail, registerWithEmail, sendReset, navigate, showToast } = useApp();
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
        <h1 className="font-display text-2xl font-bold tracking-tight mb-1">
          {mode === 'login' ? 'Sign in to DEVPATH' : 'Create your DEVPATH account'}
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
              className="w-full px-3.5 py-2.5 text-sm border border-light-outline-variant dark:border-dark-outline-variant rounded-lg bg-[#FAFAFA] dark:bg-[#0D1320]"
            />
          )}
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email address"
            className="w-full px-3.5 py-2.5 text-sm border border-light-outline-variant dark:border-dark-outline-variant rounded-lg bg-[#FAFAFA] dark:bg-[#0D1320]"
          />
          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password (min 6 characters)"
            className="w-full px-3.5 py-2.5 text-sm border border-light-outline-variant dark:border-dark-outline-variant rounded-lg bg-[#FAFAFA] dark:bg-[#0D1320]"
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

export function PricingPage() {
  const { navigate } = useApp();
  const freeItems = [
    'All 20 career pathways and roadmaps',
    'All 13 programming language guides',
    'YouTube tutorial discovery (English, Hindi, Telugu)',
    'Original resume library & builder (PDF + DOCX)',
    'Skill progress tracking & saved resources',
    'Basic DEVPATH AI career guidance',
  ];
  const premiumItems = [
    'Extended DEVPATH AI usage limits',
    'Additional future resume customization themes',
    'Advanced learning analytics & semester plans',
    'Priority curated resource updates',
  ];

  return (
    <div className="max-w-[1000px] mx-auto px-6 py-14">
      <div className="max-w-2xl mb-10">
        <h1 className="font-display text-3xl font-bold tracking-tight mb-2">Free-first for every student</h1>
        <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
          Essential career roadmaps, language guides, tutorials, and resume exports stay free. Paid billing is not active — Premium entitlements are modeled in Firestore for future rollout.
        </p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="p-7 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col">
          <p className="text-xs text-slate-500 mb-1">For every college student</p>
          <h2 className="font-display text-2xl font-bold mb-1">Free Plan</h2>
          <p className="font-mono text-3xl font-semibold mb-6">$0</p>
          <ul className="space-y-2.5 text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant flex-1 mb-6">
            {freeItems.map((i) => (
              <li key={i} className="flex items-start gap-2">
                <Check className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                <span>{i}</span>
              </li>
            ))}
          </ul>
          <button type="button" onClick={() => navigate('/register')} className="w-full py-2.5 text-sm font-medium bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container hover:opacity-90 rounded-lg cursor-pointer">
            Get started free
          </button>
        </div>
        <div className="p-7 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col">
          <p className="text-xs text-slate-500 mb-1">Optional future tier</p>
          <h2 className="font-display text-2xl font-bold mb-1">Premium Entitlement</h2>
          <p className="font-mono text-xl font-semibold text-slate-500 mb-6">Payments disabled</p>
          <ul className="space-y-2.5 text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant flex-1 mb-6">
            {premiumItems.map((i) => (
              <li key={i} className="flex items-start gap-2">
                <Check className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                <span>{i}</span>
              </li>
            ))}
          </ul>
          <button type="button" onClick={() => navigate('/contact')} className="w-full py-2.5 text-sm font-medium border border-light-outline-variant dark:border-dark-outline-variant rounded-lg cursor-pointer">
            Request early access
          </button>
        </div>
      </div>
    </div>
  );
}

export function AboutPage() {
  return (
    <div className="max-w-3xl mx-auto px-6 py-14 space-y-6">
      <h1 className="font-display text-3xl font-bold tracking-tight">About DEVPATH & Attribution</h1>
      <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
        DEVPATH is a unified career preparation platform built to help college students choose a role, understand real prerequisites, follow structured roadmaps, discover tutorials in English, Hindi, or Telugu, craft ATS-readable resumes, and practice for interviews.
      </p>
      <div className="p-6 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant space-y-3 text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
        <h2 className="font-display font-semibold text-base text-light-on-surface dark:text-dark-on-surface">Content Sources & Integrity</h2>
        <p>· All roadmap explanations, project ideas, resume samples, and interview answers in DEVPATH are independently authored.</p>
        <p>
          · External structural references link directly to{' '}
          <a href="https://roadmap.sh/" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline inline-flex items-center gap-0.5">
            roadmap.sh <ExternalLink className="w-3 h-3" />
          </a>{' '}
          and official technology documentation.
        </p>
        <p>
          · Resume inspiration acknowledges{' '}
          <a href="https://resumod.co/sample-resumes" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline inline-flex items-center gap-0.5">
            Resumod <ExternalLink className="w-3 h-3" />
          </a>{' '}
          without copying protected templates.
        </p>
        <p>· YouTube tutorials are retrieved live via YouTube Data API v3 when configured, never fabricated.</p>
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
    <div className="max-w-xl mx-auto px-6 py-14">
      <h1 className="font-display text-3xl font-bold tracking-tight mb-2">Contact DEVPATH</h1>
      <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mb-6">
        Report a broken resource link, suggest a new career role, or share student feedback.
      </p>
      <form onSubmit={handleSubmit} className="p-6 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant space-y-4">
        <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" className="w-full px-3.5 py-2.5 text-sm border border-light-outline-variant dark:border-dark-outline-variant rounded-lg bg-[#FAFAFA] dark:bg-[#0D1320]" />
        <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Your email" className="w-full px-3.5 py-2.5 text-sm border border-light-outline-variant dark:border-dark-outline-variant rounded-lg bg-[#FAFAFA] dark:bg-[#0D1320]" />
        <input required value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Subject" className="w-full px-3.5 py-2.5 text-sm border border-light-outline-variant dark:border-dark-outline-variant rounded-lg bg-[#FAFAFA] dark:bg-[#0D1320]" />
        <textarea required rows={4} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="How can we help?" className="w-full px-3.5 py-2.5 text-sm border border-light-outline-variant dark:border-dark-outline-variant rounded-lg bg-[#FAFAFA] dark:bg-[#0D1320]" />
        <button type="submit" disabled={sending} className="px-5 py-2.5 text-sm font-medium bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container hover:opacity-90 rounded-lg cursor-pointer disabled:opacity-50">
          {sending ? 'Sending...' : 'Send message'}
        </button>
      </form>
    </div>
  );
}
