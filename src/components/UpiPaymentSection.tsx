import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  ExternalLink,
  QrCode,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { devlearnFetch } from '../lib/studentClient';
import { loadAutofillData, saveAutofillData } from '../lib/cookiePrefs';

export const DEVLEARN_UPI_CONFIG = {
  upiId: '9052257955-2@ibl',
  payeeName: 'SHAIK MAHMAD SHARIF',
  pricePerRoundPerDayInr: 9,
  qrImage: '/assets/aistudio/WhatsApp_Image_2026-12-27_at_3.39.40_PM_15e7a9e3.jpeg',
};

export interface UpiVerifyResult {
  verified: boolean;
  status: string;
  referenceType: 'utr_12' | 'txn_23';
  rounds: Array<1 | 2 | 3>;
  days: number;
  amountInr: number;
  examLaunchPass?: string;
  message: string;
  referenceId: string;
}

const ROUND_OPTIONS: Array<{ round: 1 | 2 | 3; label: string; mcqs: number }> = [
  { round: 1, label: 'Round 1 · Beginner', mcqs: 20 },
  { round: 2, label: 'Round 2 · Intermediate', mcqs: 25 },
  { round: 3, label: 'Round 3 · Advanced', mcqs: 50 },
];

export function UpiPaymentSection({
  initialRounds = [1],
  initialDays = 1,
  lockRounds = false,
  onVerifiedLaunch,
  onCancel,
}: {
  initialRounds?: Array<1 | 2 | 3>;
  initialDays?: number;
  lockRounds?: boolean;
  onVerifiedLaunch?: (res: UpiVerifyResult) => void;
  onCancel?: () => void;
}) {
  const { user, profile, getIdToken, navigate, showToast } = useApp();
  const [selectedRounds, setSelectedRounds] = useState<Array<1 | 2 | 3>>(
    initialRounds.length > 0 ? initialRounds : [1]
  );
  const [days, setDays] = useState<number>(Math.max(1, Math.min(30, initialDays)));
  const [genuineConfirmed, setGenuineConfirmed] = useState(false);
  const [payerName, setPayerName] = useState(() => profile?.displayName || user?.displayName || loadAutofillData().fullName || '');
  const [payerEmail, setPayerEmail] = useState(() => profile?.email || user?.email || loadAutofillData().email || '');
  const [refId, setRefId] = useState('');
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [verifiedData, setVerifiedData] = useState<UpiVerifyResult | null>(null);

  useEffect(() => {
    const saved = loadAutofillData();
    if (!payerName) setPayerName(profile?.displayName || user?.displayName || saved.fullName || '');
    if (!payerEmail) setPayerEmail(profile?.email || user?.email || saved.email || '');
  }, [profile?.displayName, profile?.email, user?.displayName, user?.email, payerName, payerEmail]);

  const safeDays = Math.max(1, Math.min(30, days));
  const amountInr = selectedRounds.length * safeDays * DEVLEARN_UPI_CONFIG.pricePerRoundPerDayInr;
  const roundLabel = selectedRounds.map((r) => `R${r}`).join('+');

  const upiPayUrl = `upi://pay?pa=${encodeURIComponent(DEVLEARN_UPI_CONFIG.upiId)}&pn=${encodeURIComponent(
    DEVLEARN_UPI_CONFIG.payeeName
  )}&am=${amountInr}&cu=INR&tn=${encodeURIComponent(`DEVLEARN-${roundLabel}-${safeDays}d`)}`;

  const cleanRef = refId.replace(/\s+/g, '').toUpperCase();
  const hasLetter = /[A-Z]/.test(cleanRef);
  const hasDigit = /\d/.test(cleanRef);

  const toggleRound = (r: 1 | 2 | 3) => {
    if (lockRounds) return;
    setSelectedRounds((prev) => {
      if (prev.includes(r)) {
        return prev.length > 1 ? prev.filter((x) => x !== r) : prev;
      }
      return [...prev, r].sort((a, b) => a - b) as Array<1 | 2 | 3>;
    });
  };

  const copyUpiId = () => {
    navigator.clipboard?.writeText(DEVLEARN_UPI_CONFIG.upiId).catch(() => null);
    showToast(`Copied UPI ID: ${DEVLEARN_UPI_CONFIG.upiId}`, 'success');
  };

  const handleCheckPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setChecking(true);

    if (payerName.trim() || payerEmail.trim()) {
      saveAutofillData({
        fullName: payerName.trim() || undefined,
        email: payerEmail.trim() || undefined,
      });
    }

    try {
      await new Promise((r) => setTimeout(r, 850));
      const token = await getIdToken();
      const res = await devlearnFetch('/api/payments/upi/submit', {
        method: 'POST',
        idToken: token,
        studentName: payerName.trim() || profile?.displayName || user?.displayName || 'Guest Student',
        body: JSON.stringify({
          referenceId: cleanRef,
          rounds: selectedRounds,
          days: safeDays,
          confirmedGenuine: true,
          payerName: payerName.trim() || undefined,
          payerEmail: payerEmail.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.verified) {
        setError(data.error || 'Payment verification failed. Check your 12-digit UTR or 23-character Transaction ID.');
        return;
      }
      const result: UpiVerifyResult = {
        verified: true,
        status: data.status,
        referenceType: data.referenceType,
        rounds: data.rounds || selectedRounds,
        days: data.days || safeDays,
        amountInr: data.amountInr || amountInr,
        examLaunchPass: data.examLaunchPass,
        message: data.message,
        referenceId: cleanRef,
      };
      setVerifiedData(result);
      showToast('Payment reference verified! Starting 01:17 exam countdown...', 'success');
      if (onVerifiedLaunch) {
        onVerifiedLaunch(result);
      }
    } catch {
      setError('Unable to reach verification server. Please try again.');
    } finally {
      setChecking(false);
    }
  };

  // STEP 1: Mandatory Anti-Fraud Warning Box BEFORE revealing QR or UPI ID
  if (!genuineConfirmed) {
    return (
      <div className="rounded-2xl border-2 border-amber-400/60 bg-gradient-to-br from-amber-950/60 via-[#1E1216] to-[#121024] p-6 space-y-5 text-white shadow-[0_0_32px_-8px_rgba(245,158,11,0.45)]">
        {/* Round 1 / 2 / 3 Selector (₹9 per round per day) */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-amber-200">
              Select Exam Round(s) · ₹9 / Round / Day
            </span>
            <span className="font-mono text-sm font-bold text-emerald-300">
              Total: ₹{amountInr} ({selectedRounds.length} round{selectedRounds.length > 1 ? 's' : ''} × {safeDays} day{safeDays > 1 ? 's' : ''})
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {ROUND_OPTIONS.map((opt) => {
              const active = selectedRounds.includes(opt.round);
              return (
                <button
                  key={opt.round}
                  type="button"
                  disabled={lockRounds}
                  onClick={() => toggleRound(opt.round)}
                  className={`rounded-xl border px-3 py-2.5 text-left transition ${
                    lockRounds ? 'cursor-default' : 'cursor-pointer'
                  } ${
                    active
                      ? 'border-emerald-400 bg-emerald-500/20 text-white'
                      : 'border-white/15 bg-white/5 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold">{opt.label}</span>
                    <span className="font-mono text-xs font-semibold text-amber-300">₹9/day</span>
                  </div>
                  <p className="text-[10px] text-slate-300 mt-0.5">{opt.mcqs} MCQs · Exam Pass Only</p>
                </button>
              );
            })}
          </div>

          {!lockRounds && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-black/25 px-3.5 py-2.5 text-xs">
              <label htmlFor="upi-pass-days" className="text-slate-200 font-medium">
                Access duration (days):
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="upi-pass-days"
                  type="number"
                  min={1}
                  max={30}
                  value={safeDays}
                  onChange={(e) => setDays(Math.max(1, Math.min(30, Number(e.target.value) || 1)))}
                  className="w-16 rounded-lg border border-white/20 bg-[#0C1024] px-2 py-1 text-center font-mono text-xs text-white focus:border-amber-300 outline-none"
                />
                <span className="text-slate-300">day(s) = ₹{amountInr}</span>
              </div>
            </div>
          )}
        </div>

        {/* Warning box before showing QR / UPI */}
        <div className="flex items-start gap-3 rounded-xl border border-rose-400/40 bg-rose-950/35 p-4">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-400/20 text-amber-300">
            <ShieldAlert className="h-5 w-5" />
          </span>
          <div className="space-y-1.5">
            <h3 className="font-display text-base sm:text-lg font-bold text-amber-200">
              Important Payment Integrity Warning
            </h3>
            <p className="text-xs sm:text-sm text-amber-100/95 leading-relaxed">
              Before viewing the PhonePe QR scanner or UPI ID:{' '}
              <strong className="text-rose-300 underline decoration-rose-400/70">
                If your payment is wrong, fake, duplicated, or not found in our PhonePe bank statement, you will be
                suspended from the website.
              </strong>
            </p>
            <p className="text-[11px] text-slate-300">
              Fee applies strictly to <strong>Round 1, Round 2 &amp; Round 3 exams only (₹9 per round per day)</strong>.
              No sign-up required — once you submit your real <strong>12-digit UPI Reference ID</strong> or{' '}
              <strong>23-character Transaction ID</strong>, the <strong>01:17</strong> exam countdown starts immediately.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
          <div className="flex items-center gap-3">
            {onCancel && (
              <button
                type="button"
                onClick={onCancel}
                className="rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-white/10 cursor-pointer"
              >
                Cancel
              </button>
            )}
            <span className="text-[11px] text-slate-300">
              QR scanner unlocks only after you click &ldquo;I am Genuine&rdquo;.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setGenuineConfirmed(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-400 px-6 py-2.5 text-sm font-bold text-[#041d17] shadow-lg transition hover:brightness-110 cursor-pointer"
          >
            <ShieldCheck className="h-4 w-4" />
            I am Genuine — Show QR &amp; UPI
          </button>
        </div>
      </div>
    );
  }

  // STEP 3: Payment Reference Successfully Validated
  if (verifiedData) {
    return (
      <div className="rounded-2xl border border-emerald-400/50 bg-gradient-to-br from-emerald-950/70 to-[#0E182B] p-6 space-y-4 text-white">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="h-8 w-8 shrink-0 text-emerald-400" />
          <div className="space-y-1">
            <h3 className="font-display text-xl font-bold text-emerald-200">Successfully Received!</h3>
            <p className="text-xs text-slate-200 leading-relaxed">{verifiedData.message}</p>
            <p className="font-mono text-xs text-emerald-300 pt-1">
              {verifiedData.referenceType === 'utr_12' ? '12-Digit UTR' : '23-Char Txn ID'}: {verifiedData.referenceId}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() =>
              navigate(
                `/assessments?launch=1&ref=${encodeURIComponent(verifiedData.referenceId)}&rounds=${verifiedData.rounds.join(',')}`
              )
            }
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 px-5 py-2.5 text-sm font-bold text-white cursor-pointer"
          >
            Start 01:17 Exam Check-In →
          </button>
        </div>
      </div>
    );
  }

  // STEP 2: Reveal PhonePe QR + UPI ID (9052257955-2@ibl) + URL + Transaction/UTR Backend Check
  return (
    <div className="rounded-2xl border border-violet-400/40 bg-[#0D1128]/95 p-5 sm:p-6 space-y-5 text-white">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <QrCode className="h-5 w-5 text-violet-300" />
          <h3 className="font-display text-base font-bold">Scan &amp; Pay via PhonePe / UPI</h3>
        </div>
        <span className="rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-semibold text-emerald-200">
          ₹{amountInr} · {selectedRounds.map((r) => `Round ${r}`).join(', ')} ({safeDays}d × ₹9/round/day)
        </span>
      </div>

      <div className="grid gap-5 md:grid-cols-12 items-start">
        {/* Attached PhonePe QR Image */}
        <div className="md:col-span-5 flex flex-col items-center rounded-2xl border border-white/10 bg-black p-3 space-y-2">
          <img
            src={DEVLEARN_UPI_CONFIG.qrImage}
            alt="PhonePe UPI QR Code for SHAIK MAHMAD SHARIF"
            draggable={false}
            onContextMenu={(e) => e.preventDefault()}
            className="protected-media w-full max-w-[230px] rounded-xl object-contain"
          />
          <p className="text-[11px] font-semibold text-slate-200">{DEVLEARN_UPI_CONFIG.payeeName}</p>
        </div>

        {/* UPI Details + Deep Link + Verification Input */}
        <div className="md:col-span-7 space-y-4">
          <div className="rounded-xl border border-white/10 bg-white/5 p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Official UPI ID</p>
                <p className="font-mono text-sm font-bold text-cyan-200">{DEVLEARN_UPI_CONFIG.upiId}</p>
              </div>
              <button
                type="button"
                onClick={copyUpiId}
                className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/35 bg-cyan-500/15 px-3 py-1.5 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/25 cursor-pointer"
              >
                <Copy className="h-3.5 w-3.5" />
                Copy UPI
              </button>
            </div>

            <a
              href={upiPayUrl}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 py-2.5 text-xs font-bold text-white shadow-lg transition hover:brightness-110"
            >
              <Smartphone className="h-4 w-4" />
              Open PhonePe / GPay / Paytm (Pay ₹{amountInr})
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>

          <form onSubmit={handleCheckPayment} className="space-y-3">
            {/* Optional name/email fields (auto-filled from cookies if accepted) */}
            {!user && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  value={payerName}
                  onChange={(e) => setPayerName(e.target.value)}
                  placeholder="Your name (optional, auto-fills)"
                  className="w-full rounded-xl border border-white/15 bg-[#080B19] px-3 py-2 text-xs text-white placeholder-slate-500 outline-none focus:border-cyan-400"
                />
                <input
                  type="email"
                  value={payerEmail}
                  onChange={(e) => setPayerEmail(e.target.value)}
                  placeholder="Your Gmail / email (optional)"
                  className="w-full rounded-xl border border-white/15 bg-[#080B19] px-3 py-2 text-xs text-white placeholder-slate-500 outline-none focus:border-cyan-400"
                />
              </div>
            )}

            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="upi-ref-input" className="text-xs font-semibold text-slate-200">
                  Enter 12-Digit UPI Reference ID (UTR) OR 23-Char Transaction ID
                </label>
                <span className="font-mono text-[11px] text-amber-300">{cleanRef.length} chars</span>
              </div>
              <input
                id="upi-ref-input"
                type="text"
                required
                value={refId}
                onChange={(e) => setRefId(e.target.value)}
                placeholder="e.g. 436219847521 (12 digits) or T261227153940ABCD123456 (23 chars)"
                className="w-full rounded-xl border border-white/20 bg-[#080B19] px-3.5 py-2.5 font-mono text-xs text-white placeholder-slate-500 outline-none focus:border-cyan-400"
              />
              <p className="mt-1 text-[10px] text-slate-400">
                12 digits = numbers only · 23 chars = mix of letters &amp; numbers
                {cleanRef.length === 23 && (!hasLetter || !hasDigit) ? ' (must mix letters & numbers!)' : ''}
              </p>
            </div>

            {checking && (
              <div className="flex items-center gap-2.5 rounded-xl border border-cyan-400/40 bg-cyan-500/15 p-3 text-xs font-semibold text-cyan-200">
                <RefreshCw className="h-4 w-4 animate-spin text-cyan-300" />
                Checking whether your payment is genuine on the backend...
              </div>
            )}

            {error && (
              <div className="flex items-start gap-2 rounded-xl border border-rose-400/40 bg-rose-500/15 p-3 text-xs text-rose-200">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-rose-300" />
                <span>{error}</span>
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              {onCancel && (
                <button
                  type="button"
                  onClick={onCancel}
                  className="rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-xs font-semibold text-slate-300 hover:bg-white/10 cursor-pointer"
                >
                  Cancel
                </button>
              )}
              <button
                type="submit"
                disabled={checking || cleanRef.length < 12}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-400 py-3 text-sm font-bold text-[#051d17] shadow-lg transition hover:brightness-110 disabled:opacity-50 cursor-pointer"
              >
                {checking ? <RefreshCw className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
                {checking ? 'Checking Payment...' : 'Check Payment & Start 01:17 Timer'}
              </button>
            </div>

            <p className="text-[10px] leading-relaxed text-amber-200/85">
              Notice: Format &amp; uniqueness are verified immediately by our server. Final bank confirmation is
              completed by <strong>SharifShaik</strong> — wrong/fake payment IDs cause account suspension.
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}
