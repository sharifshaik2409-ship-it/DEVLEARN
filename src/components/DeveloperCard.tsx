import React from 'react';
import { motion } from 'framer-motion';
import { Crown, Mail, Phone, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const DEVELOPER_INFO = {
  name: 'SharifShaik',
  displayName: 'Sharif Shaik',
  role: 'Founder, Full-Stack Developer & Program Director',
  phone: '9052257955',
  phoneHref: 'tel:+919052257955',
  email: 'sharifshaik2409@gmail.com',
  emailHref: 'mailto:sharifshaik2409@gmail.com',
  avatarUrl: '/assets/aistudio/my_image__e99d9705.jpeg',
};

export function DeveloperCard({ compact = false }: { compact?: boolean }) {
  const { navigate } = useApp();

  if (compact) {
    return (
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-violet-400/35 bg-gradient-to-r from-[#1A0D3D] via-[#130A2E] to-[#260D4A] px-4 py-3 shadow-[0_0_26px_-10px_rgba(192,132,252,0.55)]">
        <div className="relative shrink-0">
          <div className="h-12 w-12 rounded-full bg-gradient-to-tr from-amber-300 via-fuchsia-500 to-cyan-400 p-[2px] shadow-[0_0_20px_rgba(217,70,239,0.65)]">
            <img
              src={DEVELOPER_INFO.avatarUrl}
              alt={DEVELOPER_INFO.name}
              draggable={false}
              onContextMenu={(e) => e.preventDefault()}
              className="protected-media h-full w-full rounded-full object-cover object-[50%_18%]"
            />
          </div>
          <span
            className="absolute -bottom-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full border border-[#0B061E] bg-emerald-400 text-[#052319]"
            title="Verified Developer"
          >
            <ShieldCheck className="h-2.5 w-2.5" />
          </span>
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-medium text-fuchsia-200">Developed by</p>
          <p className="truncate font-display text-sm font-bold text-white">
            {DEVELOPER_INFO.name}
          </p>
          <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-[#CFC6EE]">
            <a href={DEVELOPER_INFO.phoneHref} className="inline-flex items-center gap-1 hover:text-cyan-300">
              <Phone className="h-3 w-3 text-cyan-300" />
              {DEVELOPER_INFO.phone}
            </a>
            <a href={DEVELOPER_INFO.emailHref} className="inline-flex items-center gap-1 hover:text-fuchsia-300">
              <Mail className="h-3 w-3 text-fuchsia-300" />
              {DEVELOPER_INFO.email}
            </a>
          </div>
        </div>
      </div>
    );
  }

  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.4 }}
      className="relative overflow-hidden rounded-3xl border border-violet-400/40 bg-gradient-to-br from-[#1C0D40] via-[#130A30] to-[#270D4A] p-6 sm:p-8 text-white shadow-[0_0_55px_-16px_rgba(168,85,247,0.68)]"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-fuchsia-500/24 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -left-24 h-64 w-64 rounded-full bg-sky-500/18 blur-3xl"
      />

      <div className="relative flex flex-col items-center gap-6 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center text-center sm:text-left">
          <div className="relative shrink-0">
            <div className="h-28 w-28 sm:h-32 sm:w-32 rounded-full bg-gradient-to-tr from-amber-300 via-fuchsia-500 to-cyan-400 p-[3.5px] shadow-[0_0_34px_-2px_rgba(217,70,239,0.85)]">
              <div className="h-full w-full overflow-hidden rounded-full bg-[#0A061C]">
                <img
                  src={DEVELOPER_INFO.avatarUrl}
                  alt={DEVELOPER_INFO.name}
                  draggable={false}
                  onContextMenu={(e) => e.preventDefault()}
                  className="protected-media h-full w-full rounded-full object-cover object-[50%_18%]"
                />
              </div>
            </div>
            <span className="absolute bottom-1 right-1 inline-flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#130A30] bg-emerald-400 text-[#052319] shadow-lg">
              <ShieldCheck className="h-4 w-4" />
            </span>
          </div>

          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-amber-200">
              Developed by {DEVELOPER_INFO.name}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
              <span className="hero-gradient-text">{DEVELOPER_INFO.name}</span>
            </h2>
            <p className="text-xs sm:text-sm text-[#CFC6EE]">{DEVELOPER_INFO.role} · DEVLEARN</p>

            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5 pt-2">
              <a
                href={DEVELOPER_INFO.phoneHref}
                className="inline-flex items-center gap-2 rounded-xl border border-cyan-400/40 bg-cyan-500/12 px-3.5 py-2 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-500/20"
              >
                <Phone className="h-3.5 w-3.5 text-cyan-300" />
                <span>{DEVELOPER_INFO.phone}</span>
              </a>
              <a
                href={DEVELOPER_INFO.emailHref}
                className="inline-flex items-center gap-2 rounded-xl border border-fuchsia-400/40 bg-fuchsia-500/12 px-3.5 py-2 text-xs font-semibold text-fuchsia-200 transition hover:bg-fuchsia-500/20"
              >
                <Mail className="h-3.5 w-3.5 text-fuchsia-300" />
                <span>{DEVELOPER_INFO.email}</span>
              </a>
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row md:flex-col gap-2.5 shrink-0 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => navigate('/pricing')}
            className="inline-flex items-center justify-center gap-2 rounded-full neon-pill-cta px-5 py-2.5 text-xs font-bold transition hover:brightness-110 cursor-pointer whitespace-nowrap"
          >
            <Crown className="h-4 w-4" />
            Premium · ₹9 / Day
          </button>
          <button
            type="button"
            onClick={() => navigate('/contact')}
            className="inline-flex items-center justify-center gap-2 rounded-full border border-violet-300/35 bg-white/[0.08] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-white/15 cursor-pointer whitespace-nowrap"
          >
            Contact Developer
          </button>
        </div>
      </div>
    </motion.section>
  );
}
