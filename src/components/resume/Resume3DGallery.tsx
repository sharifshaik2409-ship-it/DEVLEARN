import React, { useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Layers, Sparkles } from 'lucide-react';
import {
  RESUME_TEMPLATES_35,
  buildSampleResumeForTemplate,
  type ResumeTemplateSpec,
} from '../../data/resumeTemplates35';
import { ResumeTemplateRenderer } from './ResumeTemplateRenderer';

const CATEGORIES: Array<'All' | ResumeTemplateSpec['category']> = [
  'All',
  'Core',
  'Tech & Data',
  'Engineering',
  'Business & Creative',
  'Career Stage',
];

export function Resume3DGallery({
  onSelectTemplate,
}: {
  onSelectTemplate: (templateId: string) => void;
}) {
  const [category, setCategory] = useState<'All' | ResumeTemplateSpec['category']>('All');
  const [activeIndex, setActiveIndex] = useState(0);
  const [dragOffset, setDragOffset] = useState(0);
  const dragStartRef = useRef<number | null>(null);

  const filtered = useMemo(
    () =>
      category === 'All'
        ? RESUME_TEMPLATES_35
        : RESUME_TEMPLATES_35.filter((t) => t.category === category),
    [category]
  );

  const safeIdx = filtered.length ? ((activeIndex % filtered.length) + filtered.length) % filtered.length : 0;
  const activeSpec = filtered[safeIdx];

  const move = (delta: number) => {
    if (!filtered.length) return;
    setActiveIndex((prev) => (prev + delta + filtered.length) % filtered.length);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    dragStartRef.current = e.clientX;
    setDragOffset(0);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartRef.current === null) return;
    setDragOffset(e.clientX - dragStartRef.current);
  };

  const handlePointerUp = () => {
    if (dragStartRef.current === null) return;
    if (dragOffset < -50) move(1);
    else if (dragOffset > 50) move(-1);
    dragStartRef.current = null;
    setDragOffset(0);
  };

  return (
    <section className="rounded-3xl border border-violet-400/35 bg-gradient-to-br from-[#130A30] via-[#0D0722] to-[#08132B] p-5 sm:p-7 space-y-5 overflow-hidden">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-fuchsia-300">
            <Layers className="w-3.5 h-3.5" /> 3D Animated HTML/CSS Template Gallery · 35 Unique Layouts
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-white mt-1">
            Drag, Swipe &amp; Preview Live ATS-Readable Layouts
          </h2>
          <p className="text-xs text-slate-300 mt-1 max-w-2xl">
            Every card renders a real live HTML/CSS resume structure (zero static images). Pick any of the 35 career layouts to open the full editor, edit every section, print, or export to PDF/DOCX.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => move(-1)}
            aria-label="Previous resume template"
            className="p-2.5 rounded-xl border border-white/20 bg-white/5 text-white hover:bg-white/15 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-xs font-mono font-bold text-cyan-200 px-2 tabular-nums">
            {safeIdx + 1} / {filtered.length}
          </span>
          <button
            type="button"
            onClick={() => move(1)}
            aria-label="Next resume template"
            className="p-2.5 rounded-xl border border-white/20 bg-white/5 text-white hover:bg-white/15 cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Category Filters */}
      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => {
              setCategory(cat);
              setActiveIndex(0);
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer transition-colors ${
              category === cat
                ? 'border-cyan-400 bg-cyan-500/20 text-cyan-100'
                : 'border-white/10 bg-white/[0.03] text-slate-300 hover:border-violet-400/50'
            }`}
          >
            {cat}
            {cat === 'All' ? ` (${RESUME_TEMPLATES_35.length})` : ''}
          </button>
        ))}
      </div>

      {/* 3D Perspective Carousel Stage */}
      <div
        className="relative h-[430px] sm:h-[470px] w-full select-none cursor-grab active:cursor-grabbing flex items-center justify-center touch-pan-y"
        style={{ perspective: '1300px' }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
      >
        {filtered.map((spec, idx) => {
          let offset = idx - safeIdx;
          if (offset > filtered.length / 2) offset -= filtered.length;
          if (offset < -filtered.length / 2) offset += filtered.length;
          if (Math.abs(offset) > 3) return null;

          const dragAdjust = dragOffset / 280;
          const rel = offset + dragAdjust;
          const isCenter = offset === 0;
          const translateX = rel * 235;
          const translateZ = -Math.abs(rel) * 145;
          const rotateY = Math.max(-42, Math.min(42, -rel * 22));
          const scale = isCenter ? 1 : Math.max(0.72, 1 - Math.abs(rel) * 0.14);
          const opacity = Math.max(0.2, 1 - Math.abs(rel) * 0.28);

          return (
            <div
              key={spec.id}
              onClick={() => {
                if (Math.abs(dragOffset) > 10) return;
                if (isCenter) onSelectTemplate(spec.id);
                else setActiveIndex(idx);
              }}
              className="absolute w-[270px] sm:w-[310px] h-[390px] sm:h-[420px] rounded-2xl overflow-hidden border transition-all duration-300 ease-out shadow-2xl"
              style={{
                transform: `translateX(${translateX}px) translateZ(${translateZ}px) rotateY(${rotateY}deg) scale(${scale})`,
                opacity,
                zIndex: 30 - Math.abs(offset),
                borderColor: isCenter ? 'rgba(103, 232, 249, 0.85)' : 'rgba(167, 139, 250, 0.28)',
                boxShadow: isCenter
                  ? '0 24px 60px -15px rgba(139,92,246,0.55), 0 0 0 1px rgba(103,232,249,0.4)'
                  : '0 16px 40px -20px rgba(0,0,0,0.8)',
                background: '#0F0924',
              }}
            >
              <div className="h-[310px] sm:h-[338px] p-2 bg-slate-900/60 overflow-hidden pointer-events-none">
                <ResumeTemplateRenderer
                  spec={spec}
                  data={buildSampleResumeForTemplate(spec)}
                  compact
                />
              </div>
              <div className="p-3 bg-[#120A2B] border-t border-white/10 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[10px] font-mono text-cyan-300 truncate">
                    #{spec.number} · {spec.layoutEngine}
                  </p>
                  <p className="text-xs font-bold text-white truncate">{spec.name}</p>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectTemplate(spec.id);
                  }}
                  className="px-2.5 py-1.5 rounded-lg text-[10px] font-bold text-white explore-cta shrink-0 cursor-pointer"
                >
                  Use →
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Active Template Detail Bar */}
      {activeSpec && (
        <div className="rounded-2xl border border-cyan-400/30 bg-black/35 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1 max-w-2xl">
            <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
              Template #{activeSpec.number}: {activeSpec.category} · {activeSpec.layoutEngine} · {activeSpec.level}
            </p>
            <h3 className="font-display text-base font-bold text-white">{activeSpec.name}</h3>
            <p className="text-xs text-slate-300">{activeSpec.description}</p>
          </div>
          <button
            type="button"
            onClick={() => onSelectTemplate(activeSpec.id)}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-xs font-bold text-white explore-cta cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" /> Open in Resume Editor
          </button>
        </div>
      )}

      {/* Quick Select All Grid Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-7 gap-2 pt-2 border-t border-white/10">
        {filtered.map((spec, idx) => (
          <button
            key={spec.id}
            type="button"
            onClick={() => setActiveIndex(idx)}
            className={`text-left px-2.5 py-2 rounded-xl border text-[10px] cursor-pointer transition-colors ${
              idx === safeIdx
                ? 'border-cyan-400 bg-cyan-500/15 text-cyan-100 font-bold'
                : 'border-white/10 bg-white/[0.02] text-slate-300 hover:border-violet-400/40'
            }`}
          >
            <span className="font-mono text-fuchsia-300">#{spec.number}</span>{' '}
            <span className="truncate block">{spec.name}</span>
          </button>
        ))}
      </div>
    </section>
  );
}
