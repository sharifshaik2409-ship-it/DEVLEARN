import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  LayoutGrid,
  Pause,
  Play,
  Plus,
  Presentation,
  Printer,
  Save,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { RESUME_SAMPLES } from '../data/interviewsAndResumes';
import { evaluateAtsReadability } from '../lib/atsScore';
import { exportResumeToDocx } from '../lib/exportDocx';
import { loadAutofillData, saveAutofillData } from '../lib/cookiePrefs';
import type { ExperienceLevel, ResumeData, ResumeTemplateId } from '../types';
import { Resume3DGallery } from '../components/resume/Resume3DGallery';
import { ResumeTemplateRenderer } from '../components/resume/ResumeTemplateRenderer';
import {
  RESUME_TEMPLATES_35,
  buildSampleResumeForTemplate,
  getTemplateSpecById,
} from '../data/resumeTemplates35';

interface TemplateStageMeta {
  id: ResumeTemplateId;
  stage: number;
  levelLabel: ExperienceLevel;
  trackLabel: string;
  name: string;
  note: string;
  complexityPct: number;
}

// Strictly ordered Beginner (Fresher) -> Advanced (Experienced)
const TEMPLATE_PROGRESSION: TemplateStageMeta[] = [
  {
    id: 'ats-classic',
    stage: 1,
    levelLabel: 'Fresher',
    trackLabel: 'Beginner',
    name: 'ATS Classic',
    note: 'Single-column linear flow for campus & fresher screening',
    complexityPct: 25,
  },
  {
    id: 'modern-minimal',
    stage: 2,
    levelLabel: 'Internship',
    trackLabel: 'Early Intermediate',
    name: 'Modern Minimal',
    note: 'Blue accent dividers highlighting projects & proof links',
    complexityPct: 50,
  },
  {
    id: 'technical-split',
    stage: 3,
    levelLabel: 'Entry-level',
    trackLabel: 'Intermediate',
    name: 'Technical Split',
    note: 'Compact skills band + dense project & stack hierarchy',
    complexityPct: 75,
  },
  {
    id: 'executive-slate',
    stage: 4,
    levelLabel: 'Experienced',
    trackLabel: 'Advanced',
    name: 'Executive Slate',
    note: 'Structured slate header for leadership, scale & impact',
    complexityPct: 100,
  },
];

const EXPERIENCE_ORDER: Record<ExperienceLevel, number> = {
  Fresher: 0,
  Internship: 1,
  'Entry-level': 2,
  Experienced: 3,
};

function emptyResume(): ResumeData {
  return {
    title: 'My Developer Resume',
    templateId: 'ats-classic',
    roleCategory: 'Software Engineer',
    experienceLevel: 'Fresher',
    fullName: '',
    headline: '',
    email: '',
    phone: '',
    location: '',
    linkedin: '',
    github: '',
    portfolio: '',
    summary: '',
    objective: '',
    skills: '',
    softSkills: '',
    education: [{ id: 'edu-1', institution: '', degree: '', year: '', score: '' }],
    projects: [{ id: 'proj-1', name: '', tech: '', link: '', description: '' }],
    experience: [{ id: 'exp-1', role: '', company: '', period: '', highlights: '' }],
    certifications: '',
    achievements: '',
    languagesSpoken: '',
    interests: '',
    additionalInfo: '',
  };
}

function ResumeTemplateGraph({
  activeTemplateId,
  onSelect,
  compact = false,
}: {
  activeTemplateId: ResumeTemplateId | 'All';
  onSelect: (meta: TemplateStageMeta) => void;
  compact?: boolean;
}) {
  return (
    <div className={`rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant ${compact ? 'p-4' : 'p-5 sm:p-6'}`}>
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div>
          <h2 className="font-display text-sm font-bold text-light-on-surface dark:text-dark-on-surface">
            Template Progression Graph (Beginner → Advanced)
          </h2>
          <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Select a stage node to preview or apply the matching resume structure.
          </p>
        </div>
        <span className="text-[11px] font-mono text-light-on-surface-variant dark:text-dark-on-surface-variant">
          Stage 1 → Stage 4
        </span>
      </div>

      {/* Connected progression curve bar */}
      <div className="relative">
        <div className="hidden md:block absolute left-8 right-8 top-6 h-0.5 bg-gradient-to-r from-amber-400 via-blue-500 to-emerald-500 opacity-70" aria-hidden="true" />
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 relative z-10">
          {TEMPLATE_PROGRESSION.map((tpl) => {
            const isSelected = activeTemplateId === tpl.id;
            return (
              <button
                key={tpl.id}
                type="button"
                onClick={() => onSelect(tpl)}
                className={`text-left p-3.5 rounded-xl border-2 transition-all cursor-pointer flex flex-col ${
                  isSelected
                    ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/40 shadow-sm'
                    : 'border-light-outline-variant dark:border-dark-outline-variant bg-[#F4F0FF] dark:bg-[#170F38] hover:border-light-primary dark:hover:border-dark-primary'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span
                    className={`w-6 h-6 rounded-full text-[11px] font-mono font-bold flex items-center justify-center ${
                      isSelected
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    {tpl.stage}
                  </span>
                  <span className="text-[10px] font-mono uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {tpl.trackLabel}
                  </span>
                </div>
                <p className="font-display text-xs font-bold text-light-on-surface dark:text-dark-on-surface">
                  {tpl.name}
                </p>
                <p className="text-[11px] text-light-secondary dark:text-dark-secondary font-medium">
                  {tpl.levelLabel}
                </p>
                {!compact && (
                  <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1 leading-snug flex-1">
                    {tpl.note}
                  </p>
                )}
                {/* Visual complexity bar */}
                <div className="mt-2.5 h-1.5 w-full bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all ${
                      tpl.stage === 1
                        ? 'bg-amber-500'
                        : tpl.stage === 2
                        ? 'bg-sky-500'
                        : tpl.stage === 3
                        ? 'bg-blue-600'
                        : 'bg-emerald-500'
                    }`}
                    style={{ width: `${tpl.complexityPct}%` }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function ResumeLibraryPage() {
  const { navigate } = useApp();
  const [expFilter, setExpFilter] = useState<'All' | ExperienceLevel>('All');
  const [roleFilter, setRoleFilter] = useState('');
  const [viewMode, setViewMode] = useState<'slideshow' | 'grid'>('slideshow');
  const [slideIndex, setSlideIndex] = useState(0);
  const [autoPlay, setAutoPlay] = useState(false);

  // Ordered Beginner (Fresher) -> Advanced (Experienced)
  const filtered = useMemo(() => {
    const q = roleFilter.trim().toLowerCase();
    return [...RESUME_SAMPLES]
      .sort((a, b) => EXPERIENCE_ORDER[a.experienceLevel] - EXPERIENCE_ORDER[b.experienceLevel])
      .filter((s) => {
        const okExp = expFilter === 'All' || s.experienceLevel === expFilter;
        const okRole = !q || s.roleCategory.toLowerCase().includes(q) || s.designType.toLowerCase().includes(q);
        return okExp && okRole;
      });
  }, [expFilter, roleFilter]);

  const safeIndex = filtered.length ? slideIndex % filtered.length : 0;
  const activeSample = filtered[safeIndex] || null;

  useEffect(() => {
    setSlideIndex(0);
  }, [expFilter, roleFilter]);

  useEffect(() => {
    if (!autoPlay || viewMode !== 'slideshow' || filtered.length <= 1) return;
    const timer = window.setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % filtered.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [autoPlay, viewMode, filtered.length]);

  useEffect(() => {
    if (viewMode !== 'slideshow' || filtered.length <= 1) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'ArrowRight') setSlideIndex((prev) => (prev + 1) % filtered.length);
      if (e.key === 'ArrowLeft') setSlideIndex((prev) => (prev - 1 + filtered.length) % filtered.length);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [viewMode, filtered.length]);

  const activeTemplateMeta = TEMPLATE_PROGRESSION.find((t) => t.id === activeSample?.templateId);

  return (
    <div className="max-w-[1440px] mx-auto px-2 sm:px-4 py-6 space-y-7">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-light-on-surface dark:text-dark-on-surface">
            Sample Resume Slideshow & Templates
          </h1>
          <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-2 max-w-2xl">
            Browse 16 ATS-readable sample resumes ordered from Beginner (Fresher) to Advanced (Experienced), inspired by{' '}
            <a href="https://resumod.co/sample-resumes" target="_blank" rel="noopener noreferrer" className="text-light-secondary dark:text-dark-secondary hover:underline">
              Resumod
            </a>
            . Pick any template to edit A-to-Z details and spot-check your ATS score live.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-light-surface-container dark:bg-dark-surface-container rounded-lg">
            <button
              type="button"
              onClick={() => setViewMode('slideshow')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                viewMode === 'slideshow'
                  ? 'bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface shadow-sm'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
              }`}
            >
              <Presentation className="w-3.5 h-3.5" /> Slideshow
            </button>
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface shadow-sm'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" /> All Grid
            </button>
          </div>
          <button
            type="button"
            onClick={() => navigate('/resume-builder')}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container hover:opacity-90 rounded-lg cursor-pointer"
          >
            <FileText className="w-4 h-4" />
            Open Builder
          </button>
        </div>
      </div>

      {/* 3D Animated 35-Template HTML/CSS Gallery */}
      <Resume3DGallery
        onSelectTemplate={(tplId) => navigate(`/resume-builder?template=${encodeURIComponent(tplId)}`)}
      />

      {/* Beginner -> Advanced Template Graph */}
      <ResumeTemplateGraph
        activeTemplateId={expFilter === 'All' ? activeSample?.templateId || 'ats-classic' : TEMPLATE_PROGRESSION.find((t) => t.levelLabel === expFilter)?.id || 'All'}
        onSelect={(tpl) => setExpFilter(expFilter === tpl.levelLabel ? 'All' : tpl.levelLabel)}
      />

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="text"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            placeholder="Filter by role (e.g., AI, React, Data)..."
            className="px-3.5 py-2 text-sm bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg w-64"
          />
          <div className="flex items-center gap-1 p-1 bg-light-surface-container dark:bg-dark-surface-container rounded-lg overflow-x-auto">
            {(['All', 'Fresher', 'Internship', 'Entry-level', 'Experienced'] as const).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setExpFilter(lvl)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer whitespace-nowrap ${
                  expFilter === lvl
                    ? 'bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface shadow-sm'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>
        </div>
        <p className="text-xs font-mono text-slate-500 tabular-nums">
          {filtered.length} matching sample{filtered.length === 1 ? '' : 's'}
        </p>
      </div>

      {/* Slideshow Mode */}
      {filtered.length === 0 ? (
        <div className="p-10 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-center text-sm text-slate-500">
          No sample resumes match your current filter. Clear the search or select "All".
        </div>
      ) : viewMode === 'slideshow' && activeSample ? (
        <div className="space-y-5">
          <div className="rounded-2xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-5 sm:p-8 shadow-sm">
            {/* Controls Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
              <div className="flex items-center gap-3 text-xs">
                <span className="font-mono font-semibold text-light-on-surface dark:text-dark-on-surface tabular-nums">
                  Slide {safeIndex + 1} / {filtered.length}
                </span>
                <span className="text-slate-400">·</span>
                <span className="text-slate-600 dark:text-slate-300">
                  Stage {activeTemplateMeta?.stage || 1}: {activeSample.experienceLevel} · {activeSample.designType}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setAutoPlay((p) => !p)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-light-outline-variant dark:border-dark-outline-variant rounded-lg hover:border-light-primary dark:hover:border-dark-primary cursor-pointer"
                >
                  {autoPlay ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  {autoPlay ? 'Pause' : 'Auto-play'}
                </button>
                <button
                  type="button"
                  onClick={() => setSlideIndex((prev) => (prev - 1 + filtered.length) % filtered.length)}
                  aria-label="Previous resume slide"
                  className="p-2 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setSlideIndex((prev) => (prev + 1) % filtered.length)}
                  aria-label="Next resume slide"
                  className="p-2 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
              {/* Enlarged Full A4-Proportioned Resume Paper Preview */}
              <div className="lg:col-span-8 bg-white text-slate-900 border-2 border-fuchsia-300/60 rounded-2xl p-8 sm:p-11 lg:p-12 shadow-[0_28px_80px_-24px_rgba(236,72,153,0.45)] min-h-[900px] flex flex-col">
                <div
                  className={`pb-5 mb-6 border-b-2 ${
                    activeSample.templateId === 'modern-minimal'
                      ? 'border-blue-600'
                      : activeSample.templateId === 'executive-slate'
                      ? 'bg-slate-900 text-white -mx-8 sm:-mx-11 lg:-mx-12 -mt-8 sm:-mt-11 lg:-mt-12 px-8 sm:px-11 lg:px-12 pt-8 sm:pt-11 lg:pt-12 pb-6 border-slate-900 rounded-t-2xl'
                      : activeSample.templateId === 'technical-split'
                      ? 'border-slate-900'
                      : 'border-slate-300'
                  }`}
                >
                  <p className={`text-xs font-mono tracking-wider mb-1.5 ${activeSample.templateId === 'executive-slate' ? 'text-fuchsia-300' : 'text-violet-700'}`}>
                    {activeSample.designType} · {activeSample.experienceLevel} · Stage {activeTemplateMeta?.stage || 1}
                  </p>
                  <h2 className={`font-display text-3xl sm:text-4xl font-bold tracking-tight ${activeSample.templateId === 'executive-slate' ? 'text-white' : 'text-slate-900'}`}>
                    {activeSample.roleCategory} Candidate
                  </h2>
                  <p className={`text-sm sm:text-base mt-1 font-medium ${activeSample.templateId === 'executive-slate' ? 'text-sky-200' : 'text-slate-700'}`}>
                    {activeSample.headline}
                  </p>
                  <p className={`text-xs sm:text-[13px] mt-2.5 ${activeSample.templateId === 'executive-slate' ? 'text-slate-300' : 'text-slate-600'}`}>
                    candidate.email@domain.com · +91 98XXX XXXXX · Hyderabad, India · github.com/username · linkedin.com/in/username
                  </p>
                </div>

                <div className="space-y-6 text-[13px] sm:text-sm flex-1">
                  <div>
                    <h3 className="font-display text-sm sm:text-[15px] font-bold text-slate-900 border-b border-slate-300 pb-1.5 mb-2">
                      Professional Summary
                    </h3>
                    <p className="text-slate-700 leading-relaxed">{activeSample.summary}</p>
                  </div>

                  <div className={activeSample.templateId === 'technical-split' ? 'p-4 rounded-xl bg-slate-50 border border-slate-200' : ''}>
                    <h3 className="font-display text-sm sm:text-[15px] font-bold text-slate-900 border-b border-slate-300 pb-1.5 mb-2">
                      Technical Skills &amp; Competencies
                    </h3>
                    <p className="text-slate-800 leading-relaxed">
                      <strong>Core Stack:</strong> {activeSample.skills}
                    </p>
                    <p className="text-slate-700 leading-relaxed mt-1.5">
                      <strong>Practices:</strong> Problem Solving, Data Structures, Git Workflow, Testing, Documentation, Agile Collaboration
                    </p>
                  </div>

                  <div>
                    <h3 className="font-display text-sm sm:text-[15px] font-bold text-slate-900 border-b border-slate-300 pb-1.5 mb-2">
                      Key Projects &amp; Practical Proof
                    </h3>
                    <div className="space-y-3">
                      {activeSample.highlights.map((h, i) => (
                        <div key={i}>
                          <div className="flex flex-wrap justify-between gap-2 font-semibold text-slate-900">
                            <span>{activeSample.roleCategory} Project {i + 1}</span>
                            <span className="text-xs font-normal text-slate-500">
                              {activeSample.skills.split(',').slice(i, i + 3).join(' · ')}
                            </span>
                          </div>
                          <p className="text-slate-700 leading-relaxed mt-0.5">{h}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h3 className="font-display text-sm sm:text-[15px] font-bold text-slate-900 border-b border-slate-300 pb-1.5 mb-2">
                      Experience / Internship
                    </h3>
                    <div className="flex justify-between gap-2 font-semibold text-slate-900">
                      <span>{activeSample.experienceLevel === 'Fresher' ? `${activeSample.roleCategory} Trainee` : `${activeSample.roleCategory} Intern`}</span>
                      <span className="text-xs font-normal text-slate-500">2025 – 2026</span>
                    </div>
                    <ul className="list-disc list-inside space-y-1 text-slate-700 mt-1.5 leading-relaxed">
                      <li>Collaborated on end-to-end feature delivery, clean code reviews, and automated verification.</li>
                      <li>Documented technical workflows and presented measurable sprint outcomes to mentors and peers.</li>
                    </ul>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <h3 className="font-display text-sm sm:text-[15px] font-bold text-slate-900 border-b border-slate-300 pb-1.5 mb-2">
                        Education
                      </h3>
                      <p className="font-semibold text-slate-900">B.Tech in Engineering / Computer Science</p>
                      <p className="text-xs text-slate-600 mt-0.5">University Name · 2023 – 2027 · CGPA: 8.6 / 10</p>
                    </div>
                    <div>
                      <h3 className="font-display text-sm sm:text-[15px] font-bold text-slate-900 border-b border-slate-300 pb-1.5 mb-2">
                        Certifications &amp; Languages
                      </h3>
                      <p className="text-slate-700 leading-relaxed">NEXORA Skill Assessment Certificate · NPTEL Track</p>
                      <p className="text-xs text-slate-600 mt-0.5">Languages: English, Hindi, Telugu</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Action & Details Sidebar */}
              <div className="lg:col-span-4 space-y-5">
                <div>
                  <p className="text-xs font-mono text-light-secondary dark:text-dark-secondary mb-1">
                    {activeSample.formatInfo}
                  </p>
                  <h3 className="font-display text-2xl font-bold text-light-on-surface dark:text-dark-on-surface">
                    {activeSample.roleCategory}
                  </h3>
                  <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-2 leading-relaxed">
                    {activeSample.summary}
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-[#F4F0FF] dark:bg-[#170F38] border border-light-outline-variant dark:border-dark-outline-variant space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Recommended Stage</span>
                    <span className="font-semibold text-light-on-surface dark:text-dark-on-surface">
                      Stage {activeTemplateMeta?.stage || 1} ({activeTemplateMeta?.trackLabel || 'Beginner'})
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Experience Level</span>
                    <span className="font-semibold text-light-on-surface dark:text-dark-on-surface">{activeSample.experienceLevel}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Layout Format</span>
                    <span className="font-semibold text-light-on-surface dark:text-dark-on-surface">{activeSample.designType}</span>
                  </div>
                </div>

                <div className="flex flex-col gap-2.5">
                  <button
                    type="button"
                    onClick={() => navigate(`/resume-builder?sample=${encodeURIComponent(activeSample.id)}`)}
                    className="w-full py-3 text-xs font-semibold bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container hover:opacity-90 rounded-lg cursor-pointer"
                  >
                    Use This Template & Edit A-to-Z →
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate(`/resume-builder?sample=${encodeURIComponent(activeSample.id)}&check=ats`)}
                    className="w-full py-2.5 text-xs font-semibold border border-light-outline-variant dark:border-dark-outline-variant rounded-lg hover:border-light-primary dark:hover:border-dark-primary inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                    Spot Check ATS Score in Builder
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Thumbnail / Slide Strip */}
          <div className="flex gap-2.5 overflow-x-auto pb-2">
            {filtered.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  setAutoPlay(false);
                  setSlideIndex(idx);
                }}
                className={`shrink-0 w-44 text-left p-3 rounded-xl border-2 transition-colors cursor-pointer ${
                  idx === safeIndex
                    ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/35'
                    : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low hover:border-light-primary dark:hover:border-dark-primary'
                }`}
              >
                <p className="text-[10px] font-mono text-slate-500 mb-0.5">
                  #{idx + 1} · {s.experienceLevel}
                </p>
                <p className="text-xs font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
                  {s.roleCategory}
                </p>
                <p className="text-[10px] text-slate-500 truncate">{s.designType}</p>
              </button>
            ))}
          </div>
        </div>
      ) : (
        /* Grid Mode */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((sample) => (
            <div
              key={sample.id}
              className="p-5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col"
            >
              <div className="mb-4 p-4 rounded-lg bg-[#F4F0FF] dark:bg-[#170F38] border border-light-outline-variant dark:border-dark-outline-variant">
                <p className="text-xs font-semibold text-light-on-surface dark:text-dark-on-surface">{sample.roleCategory}</p>
                <p className="text-[11px] text-slate-500 mb-2">{sample.headline}</p>
                <div className="space-y-1.5">
                  <div className="h-1.5 w-3/4 bg-slate-200 dark:bg-slate-700 rounded" />
                  <div className="h-1.5 w-full bg-slate-200/80 dark:bg-slate-700/70 rounded" />
                  <div className="h-1.5 w-5/6 bg-slate-200/80 dark:bg-slate-700/70 rounded" />
                </div>
              </div>
              <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1">
                {sample.experienceLevel} · {sample.designType} · {sample.formatInfo}
              </p>
              <h2 className="font-display font-semibold text-base text-light-on-surface dark:text-dark-on-surface mb-2">
                {sample.roleCategory}
              </h2>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed flex-1 mb-4">
                {sample.summary}
              </p>
              <button
                type="button"
                onClick={() => navigate(`/resume-builder?sample=${encodeURIComponent(sample.id)}`)}
                className="w-full py-2 text-xs font-medium bg-slate-900 hover:bg-slate-800 dark:bg-violet-600 dark:hover:bg-fuchsia-600 text-white rounded-lg cursor-pointer"
              >
                Use Template & Edit
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function ResumeBuilderPage({ queryString }: { queryString?: string }) {
  const { savedResumes, saveResume, deleteResume, showToast, profile } = useApp();
  const atsCardRef = useRef<HTMLDivElement | null>(null);

  const params = new URLSearchParams(queryString || '');
  const initialSampleId = params.get('sample');
  const initialTemplateId = params.get('template');
  const shouldHighlightAts = params.get('check') === 'ats';

  const [resume, setResume] = useState<ResumeData>(() => {
    const saved = loadAutofillData();
    const tpl35 = getTemplateSpecById(initialTemplateId);
    if (tpl35) {
      const base = buildSampleResumeForTemplate(tpl35);
      return {
        ...base,
        fullName: profile?.displayName || saved.fullName || base.fullName,
        email: profile?.email || saved.email || base.email,
        phone: saved.phone || base.phone,
        location: saved.location || base.location,
        linkedin: saved.linkedin || base.linkedin,
        github: saved.github || base.github,
      };
    }
    const sample = RESUME_SAMPLES.find((s) => s.id === initialSampleId);
    if (sample) {
      return {
        ...emptyResume(),
        title: `${sample.roleCategory} Resume`,
        roleCategory: sample.roleCategory,
        experienceLevel: sample.experienceLevel,
        templateId: sample.templateId,
        headline: sample.headline,
        fullName: profile?.displayName || saved.fullName || '',
        email: profile?.email || saved.email || '',
        phone: saved.phone || '+91 98XXX XXXXX',
        location: saved.location || 'Hyderabad, India',
        linkedin: saved.linkedin || 'linkedin.com/in/your-profile',
        github: saved.github || 'github.com/your-username',
        summary: sample.summary,
        objective: `Seeking a ${sample.roleCategory} opportunity to apply hands-on projects, clean engineering habits, and continuous learning.`,
        skills: sample.skills,
        softSkills: 'Problem Solving, Team Collaboration, Technical Communication, Agile Delivery',
        education: [
          {
            id: 'edu-1',
            institution: 'Your College / University',
            degree: 'B.Tech in Computer Science / Engineering',
            year: '2023 – 2027',
            score: 'CGPA: 8.5 / 10',
          },
        ],
        experience: [
          {
            id: 'exp-1',
            role: sample.experienceLevel === 'Fresher' ? `${sample.roleCategory} Trainee` : `${sample.roleCategory} Intern`,
            company: 'Organization / Lab Name',
            period: '2025 – 2026',
            highlights:
              'Built and tested production-style modules aligned with team specifications.\nImproved documentation, debugging workflows, and project delivery speed.',
          },
        ],
        projects: sample.highlights.map((h, idx) => ({
          id: `proj-${idx + 1}`,
          name: `${sample.roleCategory} Project ${idx + 1}`,
          tech: sample.skills.split(',').slice(idx, idx + 3).join(', '),
          link: 'https://github.com/your-username',
          description: h,
        })),
        certifications: `NEXORA ${sample.roleCategory} Skill Assessment Certificate\nOnline Specialization / NPTEL Coursework`,
        achievements: 'Top finalist in college hackathon / technical symposium.\nCompleted structured learning roadmap with practical capstone projects.',
        languagesSpoken: 'English, Hindi, Telugu',
        interests: 'Open Source, System Design, Technical Writing',
      };
    }
    return {
      ...emptyResume(),
      fullName: profile?.displayName || saved.fullName || '',
      email: profile?.email || saved.email || '',
      phone: saved.phone || '',
      location: saved.location || '',
      linkedin: saved.linkedin || '',
      github: saved.github || '',
    };
  });

  const [paperSize, setPaperSize] = useState<'normal' | 'large' | 'wide'>('large');
  const [aiFeedback, setAiFeedback] = useState<string | null>(null);
  const [loadingAi, setLoadingAi] = useState(false);

  const handleFillRichData = () => {
    const sample = RESUME_SAMPLES.find((s) => s.templateId === resume.templateId) || RESUME_SAMPLES[0];
    setResume((prev) => ({
      ...prev,
      headline: prev.headline || sample.headline,
      phone: prev.phone || '+91 98XXX XXXXX',
      location: prev.location || 'Hyderabad, India',
      linkedin: prev.linkedin || 'linkedin.com/in/your-profile',
      github: prev.github || 'github.com/your-username',
      summary: prev.summary || sample.summary,
      objective:
        prev.objective ||
        `Motivated ${prev.roleCategory} candidate seeking to contribute practical project experience and strong problem-solving skills.`,
      skills: prev.skills || sample.skills,
      softSkills: prev.softSkills || 'Analytical Thinking, Communication, Ownership, Collaboration',
      education: prev.education.some((e) => e.institution)
        ? prev.education
        : [{ id: 'edu-1', institution: 'Your University Name', degree: 'B.Tech in Engineering', year: '2023 – 2027', score: '8.5 CGPA' }],
      experience: prev.experience.some((e) => e.company || e.role)
        ? prev.experience
        : [
            {
              id: 'exp-1',
              role: `${prev.roleCategory} Intern`,
              company: 'Tech Team / Lab',
              period: 'May 2025 – Aug 2025',
              highlights:
                'Delivered responsive feature modules with automated checks.\nCollaborated closely with reviewers to cut bug turnaround time.',
            },
          ],
      projects: prev.projects.some((p) => p.name)
        ? prev.projects
        : sample.highlights.map((h, i) => ({
            id: `proj-${i + 1}`,
            name: `${prev.roleCategory} Project ${i + 1}`,
            tech: sample.skills.split(',').slice(i, i + 3).join(', '),
            link: 'https://github.com/your-username',
            description: h,
          })),
      certifications: prev.certifications || `NEXORA Skill Assessment Certificate\nCloud / Core Track Certification`,
      achievements: prev.achievements || 'Finalist at campus hackathon · Solved 250+ coding practice problems',
      languagesSpoken: prev.languagesSpoken || 'English, Hindi, Telugu',
      interests: prev.interests || 'Building Tools, AI Workflows, Mentoring Peers',
    }));
    showToast('Loaded full A-to-Z resume sample data. Customize with your own details!', 'success');
  };

  const ats = useMemo(() => evaluateAtsReadability(resume), [resume]);
  const atsPct = Math.round((ats.score / ats.maxScore) * 100);

  useEffect(() => {
    if (shouldHighlightAts && atsCardRef.current) {
      atsCardRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [shouldHighlightAts]);

  const update = <K extends keyof ResumeData>(key: K, val: ResumeData[K]) => {
    setResume((prev) => ({ ...prev, [key]: val }));
  };

  const handleSpotCheckAts = () => {
    atsCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    showToast(`ATS Readability Spot Check: ${atsPct}% (${ats.grade})`, 'info');
  };

  const handleSave = async () => {
    saveAutofillData({
      fullName: resume.fullName,
      email: resume.email,
      phone: resume.phone,
      location: resume.location,
      linkedin: resume.linkedin,
      github: resume.github,
    });
    const id = await saveResume(resume);
    if (id && !resume.id) setResume((prev) => ({ ...prev, id }));
  };

  const handleDocx = async () => {
    try {
      await exportResumeToDocx(resume);
      showToast('Downloaded DOCX resume.', 'success');
    } catch {
      showToast('Unable to export DOCX.', 'error');
    }
  };

  const handleAiFeedback = async () => {
    setLoadingAi(true);
    setAiFeedback(null);
    try {
      const resp = await fetch('/api/ai/resume-feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          roleCategory: resume.roleCategory,
          experienceLevel: resume.experienceLevel,
          summary: resume.summary,
          skills: resume.skills,
          projects: resume.projects.map((p) => `${p.name} (${p.tech}): ${p.description}`).join('\n'),
          experience: resume.experience.map((e) => `${e.role} @ ${e.company}: ${e.highlights}`).join('\n'),
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Feedback failed');
      setAiFeedback(`${data.feedback}\n\n${data.disclaimer || ''}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'AI feedback unavailable.', 'error');
    } finally {
      setLoadingAi(false);
    }
  };

  const inputClass =
    'px-3 py-2 text-sm border border-light-outline-variant dark:border-dark-outline-variant rounded-lg bg-[#F4F0FF] dark:bg-[#170F38] w-full';

  return (
    <div className="space-y-6">
      {/* Header Toolbar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-light-outline-variant dark:border-dark-outline-variant">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">A-to-Z Resume Builder</h1>
          <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
            Edit every section · Live ATS Spot Check ({atsPct}% · {ats.grade}) · Export PDF or DOCX
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleFillRichData}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border border-fuchsia-400/50 bg-fuchsia-500/15 text-fuchsia-700 dark:text-fuchsia-200 rounded-lg cursor-pointer glow-hover-pink-violet"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Fill Sample Data
          </button>
          <button
            type="button"
            onClick={handleSpotCheckAts}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-emerald-400/50 bg-emerald-500/15 text-emerald-700 dark:text-emerald-200 rounded-lg cursor-pointer"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            Spot Check ATS ({atsPct}%)
          </button>
          <button
            type="button"
            onClick={handleAiFeedback}
            disabled={loadingAi}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-light-outline-variant dark:border-violet-400/35 bg-light-surface-container-low dark:bg-dark-surface-container-low rounded-lg cursor-pointer disabled:opacity-50 glow-hover-pink-violet"
          >
            <Sparkles className="w-3.5 h-3.5 text-fuchsia-400" />
            {loadingAi ? 'Reviewing...' : 'AI Review'}
          </button>
          <button
            type="button"
            onClick={handleDocx}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-light-outline-variant dark:border-violet-400/35 bg-light-surface-container-low dark:bg-dark-surface-container-low rounded-lg cursor-pointer glow-hover-pink-violet"
          >
            <Download className="w-3.5 h-3.5" />
            DOCX
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-light-outline-variant dark:border-violet-400/35 bg-light-surface-container-low dark:bg-dark-surface-container-low rounded-lg cursor-pointer glow-hover-pink-violet"
          >
            <Printer className="w-3.5 h-3.5" />
            PDF (A4)
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white explore-cta rounded-lg cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            Save
          </button>
        </div>
      </div>

      {/* Template Progression Graph Picker (Beginner -> Advanced) */}
      <div className="no-print">
        <ResumeTemplateGraph
          activeTemplateId={resume.templateId}
          compact
          onSelect={(tpl) => {
            update('templateId', tpl.id);
            update('experienceLevel', tpl.levelLabel);
          }}
        />
      </div>

      {/* Saved Drafts Switcher */}
      {savedResumes.length > 0 && (
        <div className="no-print flex flex-wrap items-center gap-2 text-xs">
          <span className="text-slate-500">Saved drafts:</span>
          {savedResumes.map((r) => (
            <div key={r.id} className="inline-flex items-center gap-1 bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg px-2.5 py-1">
              <button
                type="button"
                onClick={() => setResume({ ...emptyResume(), ...r })}
                className="font-medium hover:text-blue-600 cursor-pointer"
              >
                {r.title}
              </button>
              {r.id && (
                <button
                  type="button"
                  onClick={() => deleteResume(r.id!)}
                  aria-label={`Delete ${r.title}`}
                  className="text-slate-400 hover:text-rose-600 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {aiFeedback && (
        <div className="no-print p-5 rounded-xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900 text-sm whitespace-pre-wrap leading-relaxed text-slate-800 dark:text-slate-200">
          {aiFeedback}
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* A-to-Z Editor Column */}
        <div className={`no-print space-y-5 ${paperSize === 'wide' ? 'xl:col-span-12' : 'xl:col-span-5'}`}>
          {/* 1. Document Setup */}
          <div className="p-5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant space-y-3">
            <h2 className="font-display text-sm font-semibold">1. Document & Target Role</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input value={resume.title} onChange={(e) => update('title', e.target.value)} placeholder="Draft title" className={inputClass} />
              <input value={resume.roleCategory} onChange={(e) => update('roleCategory', e.target.value)} placeholder="Target role" className={inputClass} />
              <select value={resume.experienceLevel} onChange={(e) => update('experienceLevel', e.target.value as ExperienceLevel)} className={inputClass}>
                <option value="Fresher">Fresher (Beginner)</option>
                <option value="Internship">Internship</option>
                <option value="Entry-level">Entry-level</option>
                <option value="Experienced">Experienced (Advanced)</option>
              </select>
            </div>
          </div>

          {/* 2. Contact & Links */}
          <div className="p-5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant space-y-3">
            <h2 className="font-display text-sm font-semibold">2. Contact & Profile Links</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input value={resume.fullName} onChange={(e) => update('fullName', e.target.value)} placeholder="Full Name" className={inputClass} />
              <input value={resume.headline || ''} onChange={(e) => update('headline', e.target.value)} placeholder="Headline (e.g., React & Node Developer)" className={inputClass} />
              <input value={resume.email} onChange={(e) => update('email', e.target.value)} placeholder="Email Address" className={inputClass} />
              <input value={resume.phone} onChange={(e) => update('phone', e.target.value)} placeholder="Phone Number" className={inputClass} />
              <input value={resume.location} onChange={(e) => update('location', e.target.value)} placeholder="City, Country" className={inputClass} />
              <input value={resume.linkedin} onChange={(e) => update('linkedin', e.target.value)} placeholder="LinkedIn URL" className={inputClass} />
              <input value={resume.github} onChange={(e) => update('github', e.target.value)} placeholder="GitHub URL" className={inputClass} />
              <input value={resume.portfolio} onChange={(e) => update('portfolio', e.target.value)} placeholder="Portfolio URL (optional)" className={inputClass} />
            </div>
          </div>

          {/* 3. Summary, Objective & Skills */}
          <div className="p-5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant space-y-3">
            <h2 className="font-display text-sm font-semibold">3. Summary, Objective & Skills</h2>
            <textarea rows={3} value={resume.summary} onChange={(e) => update('summary', e.target.value)} placeholder="Professional summary (2–3 crisp lines matching target role keywords)" className={inputClass} />
            <textarea rows={2} value={resume.objective} onChange={(e) => update('objective', e.target.value)} placeholder="Career objective (optional — useful for Freshers)" className={inputClass} />
            <textarea rows={2} value={resume.skills} onChange={(e) => update('skills', e.target.value)} placeholder="Technical skills (comma-separated: Python, SQL, React, Git, Docker, REST APIs)" className={inputClass} />
            <input value={resume.softSkills || ''} onChange={(e) => update('softSkills', e.target.value)} placeholder="Soft skills / competencies (e.g., Problem Solving, Technical Writing, Agile)" className={inputClass} />
          </div>

          {/* 4. Projects */}
          <div className="p-5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-sm font-semibold">4. Projects</h2>
              <button
                type="button"
                onClick={() => update('projects', [...resume.projects, { id: `proj-${Date.now()}`, name: '', tech: '', link: '', description: '' }])}
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Project
              </button>
            </div>
            {resume.projects.map((p, idx) => (
              <div key={p.id} className="space-y-2 pb-3 border-b border-light-outline-variant dark:border-dark-outline-variant last:border-0 last:pb-0">
                <div className="flex items-center gap-2">
                  <input value={p.name} onChange={(e) => update('projects', resume.projects.map((x, i) => (i === idx ? { ...x, name: e.target.value } : x)))} placeholder="Project name" className={inputClass} />
                  {resume.projects.length > 1 && (
                    <button
                      type="button"
                      onClick={() => update('projects', resume.projects.filter((_, i) => i !== idx))}
                      aria-label="Remove project"
                      className="p-2 text-slate-400 hover:text-rose-600 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input value={p.tech} onChange={(e) => update('projects', resume.projects.map((x, i) => (i === idx ? { ...x, tech: e.target.value } : x)))} placeholder="Technologies used" className={inputClass} />
                  <input value={p.link} onChange={(e) => update('projects', resume.projects.map((x, i) => (i === idx ? { ...x, link: e.target.value } : x)))} placeholder="Live / GitHub URL (optional)" className={inputClass} />
                </div>
                <textarea rows={2} value={p.description} onChange={(e) => update('projects', resume.projects.map((x, i) => (i === idx ? { ...x, description: e.target.value } : x)))} placeholder="Start with an action verb (Built, Automated, Reduced...) + measurable result" className={inputClass} />
              </div>
            ))}
          </div>

          {/* 5. Experience / Internships */}
          <div className="p-5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-sm font-semibold">5. Experience & Internships</h2>
              <button
                type="button"
                onClick={() => update('experience', [...resume.experience, { id: `exp-${Date.now()}`, role: '', company: '', period: '', highlights: '' }])}
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Experience
              </button>
            </div>
            {resume.experience.map((e, idx) => (
              <div key={e.id} className="space-y-2 pb-3 border-b border-light-outline-variant dark:border-dark-outline-variant last:border-0 last:pb-0">
                <div className="flex items-center gap-2">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 flex-1">
                    <input value={e.role} onChange={(ev) => update('experience', resume.experience.map((x, i) => (i === idx ? { ...x, role: ev.target.value } : x)))} placeholder="Role" className={inputClass} />
                    <input value={e.company} onChange={(ev) => update('experience', resume.experience.map((x, i) => (i === idx ? { ...x, company: ev.target.value } : x)))} placeholder="Company" className={inputClass} />
                    <input value={e.period} onChange={(ev) => update('experience', resume.experience.map((x, i) => (i === idx ? { ...x, period: ev.target.value } : x)))} placeholder="Dates" className={inputClass} />
                  </div>
                  {resume.experience.length > 1 && (
                    <button
                      type="button"
                      onClick={() => update('experience', resume.experience.filter((_, i) => i !== idx))}
                      aria-label="Remove experience"
                      className="p-2 text-slate-400 hover:text-rose-600 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <textarea rows={2} value={e.highlights} onChange={(ev) => update('experience', resume.experience.map((x, i) => (i === idx ? { ...x, highlights: ev.target.value } : x)))} placeholder="Key contributions & metrics (one bullet per line)" className={inputClass} />
              </div>
            ))}
          </div>

          {/* 6. Education */}
          <div className="p-5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-sm font-semibold">6. Education</h2>
              <button
                type="button"
                onClick={() => update('education', [...resume.education, { id: `edu-${Date.now()}`, institution: '', degree: '', year: '', score: '' }])}
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Education
              </button>
            </div>
            {resume.education.map((ed, idx) => (
              <div key={ed.id} className="space-y-2 pb-3 border-b border-light-outline-variant dark:border-dark-outline-variant last:border-0 last:pb-0">
                <div className="flex items-center gap-2">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 flex-1">
                    <input value={ed.institution} onChange={(ev) => update('education', resume.education.map((x, i) => (i === idx ? { ...x, institution: ev.target.value } : x)))} placeholder="College / University" className={inputClass} />
                    <input value={ed.degree} onChange={(ev) => update('education', resume.education.map((x, i) => (i === idx ? { ...x, degree: ev.target.value } : x)))} placeholder="Degree / Major" className={inputClass} />
                    <input value={ed.year} onChange={(ev) => update('education', resume.education.map((x, i) => (i === idx ? { ...x, year: ev.target.value } : x)))} placeholder="Graduation Year" className={inputClass} />
                    <input value={ed.score} onChange={(ev) => update('education', resume.education.map((x, i) => (i === idx ? { ...x, score: ev.target.value } : x)))} placeholder="CGPA / % (optional)" className={inputClass} />
                  </div>
                  {resume.education.length > 1 && (
                    <button
                      type="button"
                      onClick={() => update('education', resume.education.filter((_, i) => i !== idx))}
                      aria-label="Remove education"
                      className="p-2 text-slate-400 hover:text-rose-600 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* 7. Certifications, Achievements, Languages & Interests */}
          <div className="p-5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant space-y-3">
            <h2 className="font-display text-sm font-semibold">7. Certifications, Achievements & Languages (A-to-Z Extras)</h2>
            <textarea rows={2} value={resume.certifications} onChange={(e) => update('certifications', e.target.value)} placeholder="Certifications (e.g., AWS Cloud Practitioner, NPTEL Python)" className={inputClass} />
            <textarea rows={2} value={resume.achievements} onChange={(e) => update('achievements', e.target.value)} placeholder="Achievements, hackathons, coding contest ranks" className={inputClass} />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input value={resume.languagesSpoken || ''} onChange={(e) => update('languagesSpoken', e.target.value)} placeholder="Spoken languages (e.g., English, Hindi, Telugu)" className={inputClass} />
              <input value={resume.interests || ''} onChange={(e) => update('interests', e.target.value)} placeholder="Interests (optional)" className={inputClass} />
            </div>
            <textarea rows={2} value={resume.additionalInfo} onChange={(e) => update('additionalInfo', e.target.value)} placeholder="Additional info / publications / open-source contributions" className={inputClass} />
          </div>

          {/* Spot Check ATS Readability Card */}
          <div
            ref={atsCardRef}
            className="p-5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border-2 border-light-outline-variant dark:border-dark-outline-variant"
          >
            <div className="flex items-center justify-between gap-2 mb-2">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <h2 className="font-display text-sm font-bold">Live ATS Spot Check</h2>
              </div>
              <span className="font-mono text-sm font-bold text-light-secondary dark:text-dark-secondary tabular-nums">
                {atsPct}% · {ats.grade}
              </span>
            </div>
            <div className="w-full h-2.5 bg-light-surface-container dark:bg-dark-surface-container rounded-full overflow-hidden mb-3">
              <div
                className={`h-full transition-all duration-300 ${
                  atsPct >= 85 ? 'bg-emerald-500' : atsPct >= 65 ? 'bg-blue-600' : 'bg-amber-500'
                }`}
                style={{ width: `${atsPct}%` }}
              />
            </div>
            <p className="text-[11px] text-slate-500 mb-3">
              Transparent formatting & keyword rubric — helps catch missing essentials before exporting. Does not guarantee third-party ATS scores.
            </p>
            {ats.topFixes.length > 0 && (
              <div className="mb-4 p-3 rounded-lg bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-900 text-xs space-y-1">
                <p className="font-semibold text-amber-900 dark:text-amber-300">Top quick improvements:</p>
                {ats.topFixes.map((fix) => (
                  <p key={fix} className="text-amber-800 dark:text-amber-200">• {fix}</p>
                ))}
              </div>
            )}
            <ul className="space-y-2 text-xs">
              {ats.checks.map((c) => (
                <li key={c.label} className="flex items-start gap-2">
                  <Check className={`w-3.5 h-3.5 mt-0.5 shrink-0 ${c.passed ? 'text-emerald-600' : 'text-slate-300 dark:text-slate-600'}`} />
                  <div>
                    <span className={c.passed ? 'text-light-on-surface dark:text-dark-on-surface font-medium' : 'text-slate-500'}>
                      {c.label}
                    </span>
                    <span className="text-slate-400 ml-1 tabular-nums">({c.points}/{c.maxPoints})</span>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Enlarged Live Printable A4 Resume Paper */}
        <div className={`${paperSize === 'wide' ? 'xl:col-span-12' : 'xl:col-span-7'} sticky top-20 space-y-3`}>
          <div className="no-print flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-light-surface-container-low dark:bg-[#130A30] border border-light-outline-variant dark:border-violet-400/30 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-light-on-surface dark:text-white">
                Layout:
              </span>
              <select
                value={resume.templateId}
                onChange={(e) => update('templateId', e.target.value)}
                aria-label="Choose resume template layout"
                className="rounded-lg border border-violet-400/35 bg-white dark:bg-[#0B061D] px-2.5 py-1 text-xs text-slate-900 dark:text-white"
              >
                <optgroup label="Classic Progression (4)">
                  <option value="ats-classic">ATS Classic</option>
                  <option value="modern-minimal">Modern Minimal</option>
                  <option value="technical-split">Technical Split</option>
                  <option value="executive-slate">Executive Slate</option>
                </optgroup>
                <optgroup label="3D Gallery Layouts (35)">
                  {RESUME_TEMPLATES_35.map((t) => (
                    <option key={t.id} value={t.id}>
                      #{t.number} {t.name} ({t.layoutEngine})
                    </option>
                  ))}
                </optgroup>
              </select>
            </div>
            <div className="flex items-center gap-1">
              {([
                { id: 'normal', label: 'A4 Standard' },
                { id: 'large', label: 'Large Paper' },
                { id: 'wide', label: 'Full Width' },
              ] as const).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setPaperSize(opt.id)}
                  className={`px-2.5 py-1 rounded-lg font-medium cursor-pointer transition-colors ${
                    paperSize === opt.id
                      ? 'sidebar-active-glow text-white'
                      : 'text-light-on-surface-variant dark:text-[#CFC6EE] hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {(() => {
            const activeTpl35 = getTemplateSpecById(resume.templateId);
            if (activeTpl35) {
              return (
                <div className="border-2 border-fuchsia-300/60 rounded-2xl shadow-[0_28px_80px_-24px_rgba(236,72,153,0.42)] bg-white overflow-hidden">
                  <ResumeTemplateRenderer spec={activeTpl35} data={resume} />
                </div>
              );
            }
            return (
          <div
            className={`print-resume-sheet bg-white text-slate-900 border-2 border-fuchsia-300/60 rounded-2xl shadow-[0_28px_80px_-24px_rgba(236,72,153,0.42)] font-sans transition-all ${
              paperSize === 'normal'
                ? 'p-8 sm:p-10 min-h-[920px] text-[13px]'
                : paperSize === 'large'
                ? 'p-9 sm:p-12 min-h-[1080px] text-[14px]'
                : 'p-10 sm:p-14 min-h-[1180px] max-w-[920px] mx-auto text-[15px]'
            }`}
          >
            <div
              className={`pb-5 mb-6 border-b-2 ${
                resume.templateId === 'modern-minimal'
                  ? 'border-blue-600'
                  : resume.templateId === 'technical-split'
                  ? 'border-slate-900'
                  : resume.templateId === 'executive-slate'
                  ? `bg-slate-900 text-white pb-6 border-slate-900 rounded-t-2xl ${
                      paperSize === 'normal'
                        ? '-mx-8 sm:-mx-10 -mt-8 sm:-mt-10 px-8 sm:px-10 pt-8 sm:pt-10'
                        : paperSize === 'large'
                        ? '-mx-9 sm:-mx-12 -mt-9 sm:-mt-12 px-9 sm:px-12 pt-9 sm:pt-12'
                        : '-mx-10 sm:-mx-14 -mt-10 sm:-mt-14 px-10 sm:px-14 pt-10 sm:pt-14'
                    }`
                  : 'border-slate-300'
              }`}
            >
              <h2 className={`font-display text-[2.1em] leading-tight font-bold tracking-tight ${resume.templateId === 'executive-slate' ? 'text-white' : 'text-slate-900'}`}>
                {resume.fullName || 'Your Full Name'}
              </h2>
              <p className={`text-[1.08em] mt-1.5 font-medium ${resume.templateId === 'executive-slate' ? 'text-fuchsia-200' : resume.templateId === 'modern-minimal' ? 'text-blue-600' : 'text-slate-700'}`}>
                {resume.headline || `${resume.roleCategory} · ${resume.experienceLevel}`}
              </p>
              <p className={`text-[0.88em] mt-2.5 ${resume.templateId === 'executive-slate' ? 'text-slate-300' : 'text-slate-600'}`}>
                {[resume.email, resume.phone, resume.location, resume.linkedin, resume.github, resume.portfolio]
                  .filter(Boolean)
                  .join(' · ') || 'email@example.com · +91 98XXX XXXXX · City · GitHub / LinkedIn'}
              </p>
            </div>

            {resume.summary && (
              <section className="mb-5">
                <h3 className={`text-[1em] font-bold uppercase tracking-wide border-b pb-1.5 mb-2 ${resume.templateId === 'modern-minimal' ? 'text-blue-700 border-blue-200' : 'text-slate-900 border-slate-200'}`}>
                  Professional Summary
                </h3>
                <p className="text-[0.94em] text-slate-700 leading-relaxed">{resume.summary}</p>
              </section>
            )}

            {resume.objective && (
              <section className="mb-5">
                <h3 className={`text-[1em] font-bold uppercase tracking-wide border-b pb-1.5 mb-2 ${resume.templateId === 'modern-minimal' ? 'text-blue-700 border-blue-200' : 'text-slate-900 border-slate-200'}`}>
                  Career Objective
                </h3>
                <p className="text-[0.94em] text-slate-700 leading-relaxed">{resume.objective}</p>
              </section>
            )}

            {(resume.skills || resume.softSkills) && (
              <section className={`mb-5 ${resume.templateId === 'technical-split' ? 'p-4 bg-slate-50 rounded-lg border border-slate-200' : ''}`}>
                <h3 className={`text-[1em] font-bold uppercase tracking-wide border-b pb-1.5 mb-2 ${resume.templateId === 'modern-minimal' ? 'text-blue-700 border-blue-200' : 'text-slate-900 border-slate-200'}`}>
                  Skills & Competencies
                </h3>
                {resume.skills && <p className="text-[0.94em] text-slate-700 leading-relaxed"><strong className="text-slate-900">Technical:</strong> {resume.skills}</p>}
                {resume.softSkills && <p className="text-[0.94em] text-slate-700 leading-relaxed mt-1.5"><strong className="text-slate-900">Core:</strong> {resume.softSkills}</p>}
              </section>
            )}

            {resume.experience.some((e) => e.company || e.role) && (
              <section className="mb-5">
                <h3 className={`text-[1em] font-bold uppercase tracking-wide border-b pb-1.5 mb-2 ${resume.templateId === 'modern-minimal' ? 'text-blue-700 border-blue-200' : 'text-slate-900 border-slate-200'}`}>
                  Experience & Internships
                </h3>
                <div className="space-y-3">
                  {resume.experience
                    .filter((e) => e.company || e.role)
                    .map((e) => (
                      <div key={e.id}>
                        <div className="flex justify-between gap-2 text-[0.96em] font-semibold text-slate-900">
                          <span>{e.role} {e.company ? `— ${e.company}` : ''}</span>
                          <span className="text-slate-500 font-normal shrink-0">{e.period}</span>
                        </div>
                        <ul className="list-disc list-inside text-[0.93em] text-slate-700 mt-1.5 space-y-1 leading-relaxed">
                          {e.highlights
                            .split('\n')
                            .map((l) => l.trim())
                            .filter(Boolean)
                            .map((line, i) => (
                              <li key={i}>{line.replace(/^[-•]\s*/, '')}</li>
                            ))}
                        </ul>
                      </div>
                    ))}
                </div>
              </section>
            )}

            {resume.projects.some((p) => p.name) && (
              <section className="mb-5">
                <h3 className={`text-[1em] font-bold uppercase tracking-wide border-b pb-1.5 mb-2 ${resume.templateId === 'modern-minimal' ? 'text-blue-700 border-blue-200' : 'text-slate-900 border-slate-200'}`}>
                  Projects
                </h3>
                <div className="space-y-2.5">
                  {resume.projects
                    .filter((p) => p.name)
                    .map((p) => (
                      <div key={p.id}>
                        <div className="flex justify-between gap-2 text-[0.95em]">
                          <p className="font-semibold text-slate-900">
                            {p.name}
                            {p.tech ? <span className="font-normal text-slate-500"> · {p.tech}</span> : null}
                          </p>
                          {p.link && <span className="text-[0.82em] text-blue-600 shrink-0">{p.link}</span>}
                        </div>
                        {p.description && <p className="text-[0.93em] text-slate-700 leading-relaxed mt-0.5">{p.description}</p>}
                      </div>
                    ))}
                </div>
              </section>
            )}

            {resume.education.some((e) => e.institution || e.degree) && (
              <section className="mb-5">
                <h3 className={`text-[1em] font-bold uppercase tracking-wide border-b pb-1.5 mb-2 ${resume.templateId === 'modern-minimal' ? 'text-blue-700 border-blue-200' : 'text-slate-900 border-slate-200'}`}>
                  Education
                </h3>
                <div className="space-y-2">
                  {resume.education
                    .filter((e) => e.institution || e.degree)
                    .map((ed) => (
                      <div key={ed.id} className="flex justify-between gap-2 text-[0.94em] text-slate-700">
                        <span>
                          <strong className="text-slate-900">{ed.degree}</strong> {ed.institution ? `— ${ed.institution}` : ''}
                        </span>
                        <span className="text-slate-500 shrink-0">{[ed.year, ed.score].filter(Boolean).join(' · ')}</span>
                      </div>
                    ))}
                </div>
              </section>
            )}

            {resume.certifications && (
              <section className="mb-5">
                <h3 className={`text-[1em] font-bold uppercase tracking-wide border-b pb-1.5 mb-2 ${resume.templateId === 'modern-minimal' ? 'text-blue-700 border-blue-200' : 'text-slate-900 border-slate-200'}`}>
                  Certifications
                </h3>
                <p className="text-[0.93em] text-slate-700 leading-relaxed whitespace-pre-line">{resume.certifications}</p>
              </section>
            )}

            {resume.achievements && (
              <section className="mb-5">
                <h3 className={`text-[1em] font-bold uppercase tracking-wide border-b pb-1.5 mb-2 ${resume.templateId === 'modern-minimal' ? 'text-blue-700 border-blue-200' : 'text-slate-900 border-slate-200'}`}>
                  Achievements
                </h3>
                <p className="text-[0.93em] text-slate-700 leading-relaxed whitespace-pre-line">{resume.achievements}</p>
              </section>
            )}

            {(resume.languagesSpoken || resume.interests || resume.additionalInfo) && (
              <section>
                <h3 className={`text-[1em] font-bold uppercase tracking-wide border-b pb-1.5 mb-2 ${resume.templateId === 'modern-minimal' ? 'text-blue-700 border-blue-200' : 'text-slate-900 border-slate-200'}`}>
                  Additional Details
                </h3>
                {resume.languagesSpoken && <p className="text-[0.93em] text-slate-700 leading-relaxed"><strong className="text-slate-900">Languages:</strong> {resume.languagesSpoken}</p>}
                {resume.interests && <p className="text-[0.93em] text-slate-700 leading-relaxed mt-1"><strong className="text-slate-900">Interests:</strong> {resume.interests}</p>}
                {resume.additionalInfo && <p className="text-[0.93em] text-slate-700 leading-relaxed mt-1 whitespace-pre-line">{resume.additionalInfo}</p>}
              </section>
            )}
          </div>
            );
          })()}
        </div>
      </div>
    </div>
  );
}
