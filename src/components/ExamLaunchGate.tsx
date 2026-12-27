import React, { useEffect, useRef, useState } from 'react';
import { Maximize2, ShieldCheck, CheckCircle2, AlertTriangle } from 'lucide-react';

const TOTAL_SECONDS = 75; // 1 minute 15 seconds

/**
 * Circular SVG countdown timer (01:15) followed by an explicit Fullscreen permission
 * gate before entering the exam workspace.
 * Note: The active exam itself remains untimed once entered.
 */
export function ExamLaunchGate({
  title,
  subtitle,
  onEnterExam,
  onCancel,
}: {
  title: string;
  subtitle?: string;
  onEnterExam: () => void | Promise<void>;
  onCancel: () => void;
}) {
  const [secondsLeft, setSecondsLeft] = useState(TOTAL_SECONDS);
  const [fsError, setFsError] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(
    typeof document !== 'undefined' ? Boolean(document.fullscreenElement) : false
  );
  const enteredRef = useRef(false);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const t = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(t);
  }, [secondsLeft]);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const mm = Math.floor(secondsLeft / 60);
  const ss = secondsLeft % 60;
  const formatted = `${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;

  // SVG circular ring math
  const radius = 84;
  const circumference = 2 * Math.PI * radius;
  const progress = secondsLeft / TOTAL_SECONDS;
  const dashOffset = circumference * (1 - progress);

  const handleRequestFullscreenAndEnter = async () => {
    setFsError(null);
    try {
      if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
      }
      if (document.fullscreenElement) {
        setIsFullscreen(true);
        if (secondsLeft === 0 && !enteredRef.current) {
          enteredRef.current = true;
          await onEnterExam();
        }
      } else {
        setFsError('Fullscreen permission was not granted. Please allow fullscreen mode to enter the exam.');
      }
    } catch {
      setFsError(
        'Your browser blocked fullscreen mode. Click again to grant permission or ensure popups/fullscreen are enabled.'
      );
    }
  };

  useEffect(() => {
    if (secondsLeft === 0 && isFullscreen && document.fullscreenElement && !enteredRef.current) {
      enteredRef.current = true;
      void onEnterExam();
    }
  }, [secondsLeft, isFullscreen, onEnterExam]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#040611]/95 p-4 backdrop-blur-xl">
      <div className="w-full max-w-md rounded-3xl border border-violet-400/40 bg-gradient-to-br from-[#121638] via-[#110A2B] to-[#0B1B2E] p-7 text-center text-white shadow-[0_0_60px_-10px_rgba(139,92,246,0.65)] space-y-5">
        <div className="space-y-1">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-3 py-1 text-[11px] font-semibold text-emerald-200">
            <CheckCircle2 className="h-3.5 w-3.5" />
            {secondsLeft > 0 ? 'Preparing Exam Environment' : 'Ready — Fullscreen Required'}
          </span>
          <h2 className="font-display text-2xl font-bold tracking-tight pt-1">{title}</h2>
          {subtitle && <p className="text-xs text-slate-300">{subtitle}</p>}
        </div>

        {/* Glowing Circular Round Countdown Timer (1 min 15 sec) */}
        <div className="relative mx-auto flex h-52 w-52 items-center justify-center">
          <svg className="h-52 w-52 -rotate-90" viewBox="0 0 200 200" aria-label={`Countdown ${formatted}`}>
            <defs>
              <linearGradient id="dl-ring-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#34D399" />
                <stop offset="50%" stopColor="#38BDF8" />
                <stop offset="100%" stopColor="#A78BFA" />
              </linearGradient>
            </defs>
            <circle
              cx="100"
              cy="100"
              r={radius}
              stroke="rgba(255,255,255,0.1)"
              strokeWidth="12"
              fill="none"
            />
            <circle
              cx="100"
              cy="100"
              r={radius}
              stroke="url(#dl-ring-grad)"
              strokeWidth="12"
              strokeLinecap="round"
              fill="none"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              className="transition-[stroke-dashoffset] duration-700 ease-linear"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="font-mono text-5xl font-bold tracking-tight text-white tabular-nums">
              {formatted}
            </span>
            <span className="mt-1 text-[10px] font-semibold uppercase tracking-widest text-cyan-300">
              {secondsLeft > 0 ? 'Starts In' : 'Time Ready'}
            </span>
          </div>
        </div>

        <div className="rounded-xl border border-white/10 bg-white/5 p-3 text-left text-[11px] text-slate-300 space-y-1">
          <p className="flex items-center gap-1.5 font-semibold text-white">
            <ShieldCheck className="h-3.5 w-3.5 text-cyan-300" /> Fullscreen Exam Security Rule
          </p>
          <p>
            After the <strong>01:15</strong> countdown completes, allow <strong>Fullscreen Permission</strong> to enter.
            Leaving fullscreen or switching tabs 3 times suspends the exam for 10 minutes.
          </p>
        </div>

        {fsError && (
          <div className="flex items-start gap-2 rounded-xl border border-amber-400/40 bg-amber-500/15 p-3 text-left text-xs text-amber-200">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
            <span>{fsError}</span>
          </div>
        )}

        <div className="flex flex-col gap-2.5">
          {secondsLeft === 0 ? (
            <button
              type="button"
              onClick={() => void handleRequestFullscreenAndEnter()}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-400 via-cyan-400 to-violet-500 py-3.5 text-sm font-bold text-[#05141f] shadow-lg transition hover:brightness-110 cursor-pointer"
            >
              <Maximize2 className="h-4 w-4" />
              {isFullscreen ? 'Enter Exam Now' : 'Allow Fullscreen & Enter Exam'}
            </button>
          ) : isFullscreen ? (
            <div className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-500/15 py-3 text-xs font-semibold text-emerald-200">
              <CheckCircle2 className="h-4 w-4" />
              Fullscreen Ready — Entering in {formatted}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => void handleRequestFullscreenAndEnter()}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-cyan-400/40 bg-cyan-500/15 py-3 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-500/25 cursor-pointer"
            >
              <Maximize2 className="h-4 w-4" />
              Grant Fullscreen Early &amp; Wait ({formatted})
            </button>
          )}
          <button
            type="button"
            onClick={onCancel}
            className="text-xs text-slate-400 hover:text-white cursor-pointer"
          >
            Cancel &amp; return
          </button>
        </div>
      </div>
    </div>
  );
}
