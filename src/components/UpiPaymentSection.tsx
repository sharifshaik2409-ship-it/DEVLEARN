import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  ExternalLink,
  Lock,
  QrCode,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { devlearnFetch } from '../lib/studentClient';

export const DEVLEARN_UPI_CONFIG = {
  upiId: '9052257955-2@ibl',
  payeeName: 'SHAIK MAHMAD SHARIF',
  qrImage: '/assets/aistudio/WhatsApp_Image_2026-12-27_at_3.39.40_PM_15e7a9e3.jpeg',
};

export interface UpiVerifyResult {
  verified: boolean;
  status: string;
  referenceType: 'utr_12' | 'txn_23';
  examLaunchPass?: string;
  message: string;
  referenceId: string;
}

export function UpiPaymentSection({
  amountInr,
  days,
  onVerifiedLaunch,
}: {
  amountInr: number;
  days: number;
  onVerifiedLaunch?: (res: UpiVerifyResult) => void;
}) {
  const { user, profile, getIdToken, navigate, showToast } = useApp();
  const [genuineConfirmed, setGenuineConfirmed] = useState(false);
  const [refId, setRefId] = useState('');
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [verifiedData, setVerifiedData] = useState<UpiVerifyResult | null>(null);

  const upiPayUrl = `upi://pay?pa=${encodeURIComponent(DEVLEARN_UPI_CONFIG.upiId)}&pn=${encodeURIComponent(
    DEVLEARN_UPI_CONFIG.payeeName
  )}&am=${amountInr}&cu=INR&tn=${encodeURIComponent(`DEVLEARN-${days}d`)}`;

  const cleanRef = refId.replace(/\s+/g, '').toUpperCase();
  const hasLetter = /[A-Z]/.test(cleanRef);
  const hasDigit = /\d/.test(cleanRef);

  const copyUpiId = () => {
    navigator.clipboard?.writeText(DEVLEARN_UPI_CONFIG.upiId).catch(() => null);
    showToast(`Copied UPI ID: ${DEVLEARN_UPI_CONFIG.upiId}`, 'success');
  };

  const handleCheckPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!user) {
      setError('Please sign in first to store and verify your payment.');
      return;
    }

    setChecking(true);
    try {
      // Brief deliberate verification beat so user clearly sees the genuineness check state
      await new Promise((r) => setTimeout(r, 950));
      const token = await getIdToken();
      const res = await devlearnFetch('/api/payments/upi/submit', {
        method: 'POST',
        idToken: token,
        studentName: profile?.displayName || user?.displayName || 'Student',
        body: JSON.stringify({
          referenceId: cleanRef,
          days,
          confirmedGenuine: true,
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
        examLaunchPass: data.examLaunchPass,
        message: data.message,
        referenceId: cleanRef,
      };
      setVerifiedData(result);
      showToast('Payment reference successfully received!', 'success');
      if (onVerifiedLaunch) {
        onVerifiedLaunch(result);
      }
    } catch {
      setError('Unable to reach verification server. Please try again.');
    } finally {
      setChecking(false);
    }
  };

  // STEP 0: Ask Sign-In First to Store Payment & Progress Data
  if (!user) {
    return (
      <div className="rounded-2xl border border-cyan-400/40 bg-[#0D132B]/90 p-6 text-center space-y-3">
        <Lock className="mx-auto h-9 w-9 text-cyan-300" />
        <h3 className="font-display text-lg font-bold text-white">Sign In First to Save Your Payment &amp; Progress</h3>
        <p className="mx-auto max-w-md text-xs text-slate-300 leading-relaxed">
          To securely store your UPI payment reference, exam attempts, and verified certificates under your name,
          please sign in before revealing the payment QR scanner.
        </p>
        <button
          type="button"
          onClick={() => navigate('/login')}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 px-6 py-2.5 text-sm font-bold text-white cursor-pointer"
        >
          Sign In / Create Account →
        </button>
      </div>
    );
  }

  // STEP 1: Mandatory Anti-Fraud Warning Box BEFORE revealing QR or UPI ID
  if (!genuineConfirmed) {
    return (
      <div className="rounded-2xl border-2 border-amber-400/60 bg-gradient-to-br from-amber-950/60 via-[#1E1216] to-[#121024] p-6 space-y-4 text-white shadow-[0_0_32px_-8px_rgba(245,158,11,0.45)]">
        <div className="flex items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-400/20 text-amber-300">
            <ShieldAlert className="h-6 w-6" />
          </span>
          <div className="space-y-1.5">
            <h3 className="font-display text-lg font-bold text-amber-200">
              Important Payment Integrity Warning
            </h3>
            <p className="text-xs sm:text-sm text-amber-100/95 leading-relaxed">
              Before viewing the PhonePe QR code or UPI ID, please read carefully:{' '}
              <strong className="text-rose-300 underline decoration-rose-400/70">
                If your payment is wrong, fake, duplicated, or not found in our PhonePe bank statement, your account
                will be suspended from the website.
              </strong>
            </p>
            <p className="text-[11px] text-slate-300">
              Pay the exact amount (<strong>₹{amountInr}</strong> for <strong>{days} day(s)</strong>) and submit your
              real <strong>12-digit UPI Reference ID (UTR)</strong> or <strong>23-character Transaction ID</strong>.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
          <span className="text-[11px] text-slate-300">
            QR &amp; UPI link unlock only after confirming below.
          </span>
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
            onClick={() => navigate(`/assessments?launch=1&ref=${encodeURIComponent(verifiedData.referenceId)}`)}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 px-5 py-2.5 text-sm font-bold text-white cursor-pointer"
          >
            Start 1:15 Exam Check-In →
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
        <span className="rounded-full border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-200">
          Amount: ₹{amountInr} ({days} day{days > 1 ? 's' : ''})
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

            <button
              type="submit"
              disabled={checking || cleanRef.length < 12}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-400 py-3 text-sm font-bold text-[#051d17] shadow-lg transition hover:brightness-110 disabled:opacity-50 cursor-pointer"
            >
              {checking ? <RefreshCw className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
              {checking ? 'Checking Payment...' : 'Check Payment & Proceed to Exam'}
            </button>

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
