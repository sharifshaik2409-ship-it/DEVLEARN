import React, { useState } from 'react';
import { Camera, MapPin, Mic, ShieldCheck, X } from 'lucide-react';

export type PermissionKind = 'camera' | 'microphone' | 'location';

interface PermissionCopy {
  title: string;
  reason: string;
  privacyNote: string;
  fallbackNote: string;
}

const PERMISSION_COPY: Record<PermissionKind, PermissionCopy> = {
  camera: {
    title: 'Allow Camera Preview?',
    reason: 'Shows a private self-view mirror inside the interview room so you can practice eye contact and posture.',
    privacyNote: 'Your video never leaves your device, is never recorded, and is never sent to AI or stored on any server.',
    fallbackNote: 'If you deny or skip, the interview continues normally with voice or text.',
  },
  microphone: {
    title: 'Allow Microphone Access?',
    reason: 'Enables live voice answers and real-time audio level testing during your mock interview.',
    privacyNote: 'Only the text transcript you choose to submit is evaluated. You can mute or stop the mic anytime.',
    fallbackNote: 'If you deny or skip, you can type your interview answers instead.',
  },
  location: {
    title: 'Allow Optional Location?',
    reason: 'Helps filter nearby job opportunities, workshops, or regional career listings when you request them.',
    privacyNote: 'Location is strictly optional and never required to use NEXORA. You can enter a city manually anytime.',
    fallbackNote: 'Skip to continue without sharing location, or enter your city below.',
  },
};

export function PermissionPromptModal({
  open,
  kind,
  onAllow,
  onDeny,
  onNotNow,
  onManualLocation,
}: {
  open: boolean;
  kind: PermissionKind;
  onAllow: () => void | Promise<void>;
  onDeny: () => void;
  onNotNow: () => void;
  onManualLocation?: (city: string) => void;
}) {
  const [manualCity, setManualCity] = useState('');
  if (!open) return null;

  const copy = PERMISSION_COPY[kind];
  const Icon = kind === 'camera' ? Camera : kind === 'microphone' ? Mic : MapPin;

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="devlearn-permission-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-violet-400/40 bg-[#100926] p-5 sm:p-6 shadow-2xl space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-400/40 flex items-center justify-center text-cyan-300 shrink-0">
              <Icon className="w-5 h-5" />
            </div>
            <div>
              <h2 id="devlearn-permission-title" className="font-headline text-base font-bold text-white">
                {copy.title}
              </h2>
              <p className="text-[11px] text-cyan-300 font-semibold">Explicit Device Permission</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onNotNow}
            aria-label="Close permission dialog"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-2.5 text-xs leading-relaxed">
          <p className="text-slate-200">{copy.reason}</p>
          <p className="rounded-xl border border-emerald-400/30 bg-emerald-950/30 p-3 text-emerald-100 flex items-start gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5" />
            <span>{copy.privacyNote}</span>
          </p>
          <p className="text-slate-400">{copy.fallbackNote}</p>
        </div>

        {kind === 'location' && onManualLocation && (
          <div className="flex gap-2">
            <input
              type="text"
              value={manualCity}
              onChange={(e) => setManualCity(e.target.value)}
              placeholder="Or enter city manually (e.g. Hyderabad)"
              className="flex-1 rounded-xl border border-white/15 bg-[#08041A] px-3 py-2 text-xs text-white placeholder:text-slate-500"
            />
            <button
              type="button"
              disabled={!manualCity.trim()}
              onClick={() => {
                onManualLocation(manualCity.trim());
                setManualCity('');
              }}
              className="px-3 py-2 rounded-xl text-xs font-semibold border border-cyan-400/40 bg-cyan-500/15 text-cyan-100 cursor-pointer disabled:opacity-40"
            >
              Use City
            </button>
          </div>
        )}

        <div className="grid grid-cols-3 gap-2 pt-1">
          <button
            type="button"
            onClick={onDeny}
            className="px-3 py-2.5 rounded-xl text-xs font-semibold border border-rose-400/35 bg-rose-500/10 text-rose-200 hover:bg-rose-500/20 cursor-pointer"
          >
            Deny
          </button>
          <button
            type="button"
            onClick={onNotNow}
            className="px-3 py-2.5 rounded-xl text-xs font-semibold border border-white/20 bg-white/5 text-slate-200 hover:bg-white/10 cursor-pointer"
          >
            Not Now
          </button>
          <button
            type="button"
            onClick={() => void onAllow()}
            className="px-3 py-2.5 rounded-xl text-xs font-bold text-white explore-cta cursor-pointer"
          >
            Allow
          </button>
        </div>
      </div>
    </div>
  );
}
