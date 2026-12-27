import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  BarChart3,
  Bot,
  Brain,
  Briefcase,
  CheckCircle2,
  Code2,
  Crown,
  Database,
  Factory,
  FileText,
  GitBranch,
  Globe,
  GraduationCap,
  Landmark,
  Laptop,
  Layers,
  PenTool,
  Play,
  Rocket,
  Server,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
  Video,
  Workflow,
  Wrench,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PROGRAMMING_LANGUAGES } from '../data/languages';
import { CareerExplorationGraph } from '../components/CareerExplorationGraph';

const FEATURED_ROLE_META: Array<{
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  iconColor: string;
  featured?: boolean;
}> = [
  { id: 'software-engineer', label: 'Software Engineer', icon: Laptop, iconColor: 'text-violet-300', featured: true },
  { id: 'ai-engineer', label: 'AI Engineer', icon: Brain, iconColor: 'text-cyan-300' },
  { id: 'data-analyst', label: 'Data Analyst', icon: BarChart3, iconColor: 'text-amber-300' },
  { id: 'full-stack-developer', label: 'Full Stack Developer', icon: Layers, iconColor: 'text-sky-300' },
  { id: 'frontend-developer', label: 'Frontend Developer', icon: Code2, iconColor: 'text-indigo-300' },
  { id: 'backend-developer', label: 'Backend Developer', icon: Server, iconColor: 'text-cyan-300' },
  { id: 'devops-engineer', label: 'DevOps Engineer', icon: GitBranch, iconColor: 'text-emerald-300' },
  { id: 'ui-ux-designer', label: 'UI/UX Designer', icon: PenTool, iconColor: 'text-fuchsia-300' },
];

const POPULAR_LANG_BADGES = [
  { id: 'python', name: 'Python', code: 'PY', bg: 'from-sky-500/25 to-amber-400/25 text-amber-200 border-sky-400/40' },
  { id: 'java', name: 'Java', code: 'JV', bg: 'from-orange-500/25 to-rose-500/25 text-orange-200 border-orange-400/40' },
  { id: 'javascript', name: 'JavaScript', code: 'JS', bg: 'from-amber-400/30 to-yellow-500/20 text-amber-200 border-amber-300/50' },
  { id: 'typescript', name: 'TypeScript', code: 'TS', bg: 'from-blue-500/30 to-cyan-500/20 text-sky-200 border-blue-400/50' },
  { id: 'cpp', name: 'C++', code: 'C+', bg: 'from-indigo-500/30 to-violet-500/25 text-indigo-200 border-indigo-400/50' },
];

export function HomePage() {
  const { careers, navigate, setPreferredLanguage } = useApp();

  const moreCareersCount = useMemo(() => Math.max(0, careers.length - FEATURED_ROLE_META.length), [careers]);
  const moreLangsCount = useMemo(() => Math.max(0, PROGRAMMING_LANGUAGES.length - POPULAR_LANG_BADGES.length), []);

  return (
    <div className="space-y-8 sm:space-y-10 pb-6">
      {/* HERO SECTION (mirrors image_ae18040f.png with live motion floating workspace) */}
      <section className="relative rounded-3xl overflow-hidden border border-violet-400/20 bg-gradient-to-br from-[#0C1026] via-[#101432] to-[#0B122C] text-white p-6 sm:p-10 lg:p-12 shadow-[0_30px_90px_-30px_rgba(124,58,237,0.45)]">
        {/* Ambient Animated Nebula Glows */}
        <div
          className="pointer-events-none absolute -top-24 -left-16 w-80 h-80 rounded-full bg-violet-600/25 blur-3xl animate-float-slow"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute top-10 right-0 w-96 h-96 rounded-full bg-cyan-500/15 blur-3xl animate-float-delayed"
          aria-hidden="true"
        />
        <div className="pointer-events-none absolute inset-0 cosmic-grid opacity-55" aria-hidden="true" />

        <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          {/* Left Copy & CTAs */}
          <div className="lg:col-span-6 space-y-5">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35 }}
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/[0.06] border border-white/15 text-xs font-medium text-slate-200"
            >
              <Crown className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
              <span>For College Students</span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.05 }}
              className="font-display text-4xl sm:text-5xl lg:text-[54px] font-bold tracking-tight leading-[1.08]"
            >
              Your Career Journey{' '}
              <span className="block hero-gradient-text animate-shimmer-text">
                Starts Here.
              </span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.12 }}
              className="text-sm sm:text-base text-slate-300 max-w-lg leading-relaxed"
            >
              Explore career roadmaps, learn from full-length tutorials (English, Hindi & Telugu), build ATS-friendly resumes, and prepare for top interviews — all in one place.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.2 }}
              className="flex flex-wrap items-center gap-3.5 pt-1"
            >
              <motion.button
                whileHover={{ scale: 1.03, y: -1 }}
                whileTap={{ scale: 0.98 }}
                type="button"
                onClick={() => navigate('/careers')}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold text-white explore-cta cursor-pointer"
              >
                <span>Explore Careers</span>
                <ArrowRight className="w-4 h-4" />
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.03, y: -1 }}
                whileTap={{ scale: 0.98 }}
                type="button"
                onClick={() => navigate('/academy')}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold text-white bg-white/[0.06] border border-white/25 hover:border-cyan-300/70 transition-colors cursor-pointer"
              >
                <Play className="w-4 h-4 fill-white" />
                <span>Start Learning</span>
              </motion.button>
            </motion.div>
          </div>

          {/* Right Animated Floating Developer Workspace Composition */}
          <div className="lg:col-span-6 relative min-h-[340px] sm:min-h-[390px] flex items-center justify-center">
            {/* Orbital glowing ring behind cards */}
            <div
              className="w-64 h-64 sm:w-80 sm:h-80 rounded-full border border-violet-400/20 bg-gradient-to-tr from-violet-600/20 via-indigo-500/10 to-cyan-400/20 blur-[1px] flex items-center justify-center"
              aria-hidden="true"
            >
              <div className="w-44 h-44 sm:w-56 sm:h-56 rounded-full border border-cyan-400/25" />
            </div>

            {/* Center Laptop Hub Card */}
            <motion.button
              type="button"
              onClick={() => navigate('/roadmaps')}
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, delay: 0.15 }}
              whileHover={{ scale: 1.04 }}
              className="absolute z-20 w-44 sm:w-52 p-5 rounded-2xl bg-[#13183A]/95 border border-violet-400/50 glow-violet flex flex-col items-center gap-3 cursor-pointer"
            >
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-violet-500 via-indigo-500 to-cyan-400 flex items-center justify-center shadow-[0_0_28px_rgba(124,58,237,0.75)]">
                <Code2 className="w-8 h-8 text-white" />
              </div>
              <div className="text-center">
                <p className="font-display text-sm font-bold text-white">DEVPATH Studio</p>
                <p className="text-[11px] text-cyan-300 font-mono mt-0.5">{careers.length} Roles · Live</p>
              </div>
            </motion.button>

            {/* Floating Roadmap Checklist Card (top-left) */}
            <motion.button
              type="button"
              onClick={() => navigate('/roadmaps')}
              initial={{ opacity: 0, x: -24, y: -12 }}
              animate={{ opacity: 1, x: 0, y: 0 }}
              transition={{ duration: 0.55, delay: 0.2 }}
              className="animate-float-slow absolute top-2 left-0 sm:left-2 z-30 w-36 sm:w-44 p-3.5 rounded-2xl bg-[#0F1834]/95 border border-emerald-400/40 glow-emerald text-left cursor-pointer"
            >
              <p className="font-display text-xs font-bold text-white mb-2">Roadmap</p>
              <ul className="space-y-1.5 text-[11px] text-slate-200">
                {['Learn', 'Build', 'Practice', 'Get Hired'].map((step) => (
                  <li key={step} className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span>{step}</span>
                  </li>
                ))}
              </ul>
            </motion.button>

            {/* Floating YouTube Academy Tile (mid-right) */}
            <motion.button
              type="button"
              onClick={() => navigate('/academy')}
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.55, delay: 0.28 }}
              className="animate-float-delayed absolute top-14 right-0 sm:right-2 z-30 px-4 py-3.5 rounded-2xl bg-[#1A1336]/95 border border-rose-400/45 shadow-[0_0_24px_-6px_rgba(244,63,94,0.5)] flex items-center gap-2.5 cursor-pointer"
            >
              <span className="w-9 h-7 rounded-lg bg-rose-500 flex items-center justify-center">
                <Play className="w-3.5 h-3.5 text-white fill-white" />
              </span>
              <div className="text-left">
                <p className="text-xs font-bold text-white">Courses</p>
                <p className="text-[10px] text-rose-200">Full Length</p>
              </div>
            </motion.button>

            {/* Floating Growth Chart Tile (bottom-left) */}
            <motion.button
              type="button"
              onClick={() => navigate('/progress')}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.34 }}
              className="animate-float-delayed absolute bottom-3 left-2 sm:left-6 z-30 px-4 py-3 rounded-2xl bg-[#121638]/95 border border-cyan-400/40 glow-cyan flex items-center gap-2.5 cursor-pointer"
            >
              <TrendingUp className="w-5 h-5 text-cyan-300" />
              <div className="text-left">
                <p className="text-xs font-bold text-white">ATS & Growth</p>
                <p className="text-[10px] text-cyan-200">Live Score</p>
              </div>
            </motion.button>

            {/* Floating Resume Preview Tile (bottom-right) */}
            <motion.button
              type="button"
              onClick={() => navigate('/resumes')}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.4 }}
              className="animate-float-slow absolute bottom-2 right-2 sm:right-6 z-30 px-4 py-3 rounded-2xl bg-[#11193B]/95 border border-sky-400/40 shadow-[0_0_24px_-6px_rgba(56,189,248,0.45)] flex items-center gap-2.5 cursor-pointer"
            >
              <FileText className="w-5 h-5 text-sky-300" />
              <div className="text-left">
                <p className="text-xs font-bold text-white">Resumes</p>
                <p className="text-[10px] text-sky-200">ATS Friendly</p>
              </div>
            </motion.button>
          </div>
        </div>
      </section>

      {/* 5-TILE FEATURE STRIP (mirrors image_ae18040f.png) */}
      <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {[
          { icon: Briefcase, title: `${careers.length} Career Paths`, sub: 'Tech & Core tracks', color: 'text-violet-300', path: '/careers' },
          { icon: Code2, title: '13 Languages', sub: 'Roadmaps & projects', color: 'text-cyan-300', path: '/languages' },
          { icon: Video, title: 'Multi-Language Videos', sub: 'English · Hindi · Telugu', color: 'text-emerald-300', path: '/academy' },
          { icon: FileText, title: 'Resume Builder', sub: 'ATS friendly', color: 'text-sky-300', path: '/resumes' },
          { icon: Sparkles, title: 'AI Career Assistant', sub: 'Instant guidance', color: 'text-fuchsia-300', path: '/assistant' },
        ].map((item, idx) => {
          const Icon = item.icon;
          return (
            <motion.button
              key={item.title}
              type="button"
              onClick={() => navigate(item.path)}
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: idx * 0.05, duration: 0.35 }}
              whileHover={{ y: -3 }}
              className="text-left px-4 py-3.5 rounded-xl bg-light-surface-container-low dark:bg-[#10142C]/90 border border-light-outline-variant dark:border-white/[0.1] hover:border-violet-400/60 transition-colors flex items-center gap-3 cursor-pointer"
            >
              <span className="w-9 h-9 rounded-lg bg-light-surface-container dark:bg-white/[0.06] flex items-center justify-center shrink-0">
                <Icon className={`w-4 h-4 ${item.color}`} />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-light-on-surface dark:text-white truncate">{item.title}</p>
                <p className="text-[11px] text-light-on-surface-variant dark:text-slate-400 truncate">{item.sub}</p>
              </div>
            </motion.button>
          );
        })}
      </section>

      {/* EXPLORE CAREER PATHS ROW (8 square cards + +12 More — mirrors image_ae18040f.png) */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-bold text-light-on-surface dark:text-white flex items-center gap-2">
              <Rocket className="w-5 h-5 text-violet-400" />
              Explore Career Paths
            </h2>
            <p className="text-xs sm:text-sm text-light-on-surface-variant dark:text-slate-400 mt-1">
              Choose your dream role and get a complete learning roadmap, resources, and resume guidance.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/careers')}
            className="text-xs sm:text-sm font-semibold text-violet-400 hover:text-violet-300 inline-flex items-center gap-1 cursor-pointer"
          >
            View All Careers <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-9 gap-3">
          {FEATURED_ROLE_META.map((role, idx) => {
            const Icon = role.icon;
            return (
              <motion.button
                key={role.id}
                type="button"
                onClick={() => navigate(`/careers/${role.id}`)}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: idx * 0.03, duration: 0.3 }}
                whileHover={{ y: -4, scale: 1.02 }}
                className={`p-3.5 rounded-xl border flex flex-col items-center justify-center text-center gap-2.5 min-h-[104px] transition-all cursor-pointer ${
                  role.featured
                    ? 'bg-gradient-to-b from-violet-600/35 to-indigo-900/50 border-violet-400 glow-violet text-white'
                    : 'bg-light-surface-container-low dark:bg-[#111632]/90 border-light-outline-variant dark:border-white/[0.1] hover:border-violet-400/60 text-light-on-surface dark:text-slate-100'
                }`}
              >
                <Icon className={`w-6 h-6 ${role.iconColor}`} />
                <span className="text-xs font-semibold leading-tight">{role.label}</span>
              </motion.button>
            );
          })}
          <motion.button
            type="button"
            onClick={() => navigate('/careers')}
            whileHover={{ y: -4, scale: 1.02 }}
            className="p-3.5 rounded-xl border border-dashed border-light-outline-variant dark:border-white/25 bg-light-surface-container-low dark:bg-[#111632]/60 hover:border-cyan-400 flex flex-col items-center justify-center gap-1 min-h-[104px] cursor-pointer"
          >
            <span className="font-display text-xl font-bold text-light-on-surface dark:text-white tabular-nums">
              +{moreCareersCount}
            </span>
            <span className="text-xs text-light-on-surface-variant dark:text-slate-400">More</span>
          </motion.button>
        </div>
      </section>

      {/* ENGINEERING CAREER & PLACEMENT HUB QUICK-ACCESS STRIP */}
      <section className="rounded-2xl p-5 sm:p-6 bg-light-surface-container-low dark:bg-[#0F142B]/95 border border-cyan-400/25 space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold text-light-on-surface dark:text-white flex items-center gap-2">
              <GraduationCap className="w-5 h-5 text-cyan-400" />
              Engineering Career &amp; Placement Hub
            </h2>
            <p className="text-xs text-light-on-surface-variant dark:text-slate-400 mt-1">
              Dedicated guides for all 6 B.Tech branches, core industries, government exams, technical skills, and indicative India salaries.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/engineering')}
            className="text-xs font-semibold text-cyan-400 hover:text-cyan-300 inline-flex items-center gap-1 cursor-pointer"
          >
            Open Full Hub <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {[
            { icon: GraduationCap, title: '6 Branches', sub: 'CSE, IT, ME, CE, EE, ECE', color: 'text-violet-300', path: '/engineering' },
            { icon: Factory, title: 'Industries', sub: '14 sectors · 27 recruiters', color: 'text-amber-300', path: '/industries' },
            { icon: Landmark, title: 'Govt Jobs', sub: 'PSUs, ESE, ISRO, DRDO', color: 'text-emerald-300', path: '/govt-jobs' },
            { icon: Wrench, title: 'Skills Library', sub: 'Tools, docs & videos', color: 'text-cyan-300', path: '/skills' },
            { icon: TrendingUp, title: 'Salaries', sub: 'Indicative India bands', color: 'text-fuchsia-300', path: '/trending' },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <motion.button
                key={item.title}
                type="button"
                onClick={() => navigate(item.path)}
                whileHover={{ y: -3 }}
                className="text-left p-3.5 rounded-xl bg-light-surface-container dark:bg-[#141A38] border border-light-outline-variant dark:border-white/[0.1] hover:border-cyan-400/60 transition-colors flex items-center gap-3 cursor-pointer"
              >
                <span className="w-9 h-9 rounded-lg bg-light-surface-container-low dark:bg-white/[0.06] flex items-center justify-center shrink-0">
                  <Icon className={`w-4 h-4 ${item.color}`} />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-light-on-surface dark:text-white truncate">{item.title}</p>
                  <p className="text-[11px] text-light-on-surface-variant dark:text-slate-400 truncate">{item.sub}</p>
                </div>
              </motion.button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          {['CSE', 'IT', 'ME', 'CE', 'EE', 'ECE'].map((code) => (
            <button
              key={code}
              type="button"
              onClick={() => navigate(`/engineering/${code.toLowerCase()}`)}
              className="px-3 py-1 rounded-lg text-[11px] font-mono font-bold bg-light-surface-container dark:bg-white/[0.06] border border-light-outline-variant dark:border-white/10 text-light-on-surface dark:text-cyan-200 hover:border-cyan-400 transition-colors cursor-pointer"
            >
              {code} →
            </button>
          ))}
        </div>
      </section>

      {/* INTERACTIVE GLOWING CAREER EXPLORATION & AI ROADMAP GRAPH (mirrors image_4bf2fe86.png) */}
      <CareerExplorationGraph />

      {/* POPULAR LANGUAGES + LEARN IN YOUR LANGUAGE SPLIT */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Popular Programming Languages */}
        <div className="lg:col-span-7 rounded-2xl p-6 bg-light-surface-container-low dark:bg-[#10142C]/90 border border-light-outline-variant dark:border-white/[0.1]">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="font-display text-lg font-bold text-light-on-surface dark:text-white flex items-center gap-2">
                <Code2 className="w-5 h-5 text-cyan-400" />
                Popular Programming Languages
              </h2>
              <p className="text-xs text-light-on-surface-variant dark:text-slate-400 mt-0.5">
                Learn the most in-demand languages with roadmaps & projects.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/languages')}
              className="text-xs font-semibold text-violet-400 hover:text-violet-300 shrink-0 cursor-pointer"
            >
              View All →
            </button>
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
            {POPULAR_LANG_BADGES.map((lang) => (
              <motion.button
                key={lang.id}
                type="button"
                onClick={() => navigate(`/languages/${lang.id}`)}
                whileHover={{ y: -3, scale: 1.03 }}
                className="p-3 rounded-xl bg-light-surface-container dark:bg-[#151B3A] border border-light-outline-variant dark:border-white/10 hover:border-cyan-400/60 flex flex-col items-center gap-2 cursor-pointer"
              >
                <span className={`w-10 h-10 rounded-lg border bg-gradient-to-br flex items-center justify-center font-mono text-xs font-bold ${lang.bg}`}>
                  {lang.code}
                </span>
                <span className="text-xs font-medium text-light-on-surface dark:text-slate-200">{lang.name}</span>
              </motion.button>
            ))}
            <motion.button
              type="button"
              onClick={() => navigate('/languages')}
              whileHover={{ y: -3, scale: 1.03 }}
              className="p-3 rounded-xl bg-light-surface-container dark:bg-[#151B3A]/70 border border-dashed border-light-outline-variant dark:border-white/25 hover:border-violet-400 flex flex-col items-center justify-center gap-1 cursor-pointer"
            >
              <span className="font-display text-base font-bold text-light-on-surface dark:text-white tabular-nums">
                +{moreLangsCount}
              </span>
              <span className="text-[11px] text-light-on-surface-variant dark:text-slate-400">More</span>
            </motion.button>
          </div>
        </div>

        {/* Learn in Your Language */}
        <div className="lg:col-span-5 rounded-2xl p-6 bg-light-surface-container-low dark:bg-[#10142C]/90 border border-light-outline-variant dark:border-white/[0.1]">
          <h2 className="font-display text-lg font-bold text-light-on-surface dark:text-white flex items-center gap-2">
            <Video className="w-5 h-5 text-violet-400" />
            Learn in Your Language
          </h2>
          <p className="text-xs text-light-on-surface-variant dark:text-slate-400 mt-0.5 mb-4">
            Full-length high-view YouTube courses for every skill.
          </p>
          <div className="grid grid-cols-3 gap-2.5">
            {[
              {
                lang: 'English' as const,
                badge: 'EN',
                native: 'Global content',
                classes: 'border-sky-400/50 from-sky-600/25 to-blue-900/35 hover:border-sky-300',
                badgeBg: 'bg-sky-500 text-white',
              },
              {
                lang: 'Hindi' as const,
                badge: 'हि',
                native: 'हिंदी में सीखें',
                classes: 'border-rose-400/50 from-rose-600/25 to-violet-900/35 hover:border-rose-300',
                badgeBg: 'bg-rose-500 text-white',
              },
              {
                lang: 'Telugu' as const,
                badge: 'తె',
                native: 'తెలుగులో నేర్చుకోండి',
                classes: 'border-emerald-400/50 from-emerald-600/25 to-teal-900/35 hover:border-emerald-300',
                badgeBg: 'bg-emerald-500 text-slate-950',
              },
            ].map((item) => (
              <motion.button
                key={item.lang}
                type="button"
                whileHover={{ y: -3, scale: 1.02 }}
                onClick={() => {
                  setPreferredLanguage(item.lang);
                  navigate(`/academy?lang=${item.lang}`);
                }}
                className={`text-left p-3.5 rounded-xl border bg-gradient-to-br transition-all cursor-pointer ${item.classes}`}
              >
                <span className={`inline-flex items-center justify-center w-8 h-8 rounded-lg font-bold text-xs mb-2.5 ${item.badgeBg}`}>
                  {item.badge}
                </span>
                <p className="font-display text-sm font-bold text-white">{item.lang}</p>
                <p className="text-[11px] text-slate-200/85 mt-0.5 line-clamp-1">{item.native}</p>
              </motion.button>
            ))}
          </div>
        </div>
      </section>

      {/* 3 LARGE GLOWING FEATURE CARDS (mirrors image_ae18040f.png) */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {[
          {
            title: 'Interactive Roadmaps',
            desc: 'Step-by-step learning paths from Beginner to Advanced with live progress tracking.',
            icon: Workflow,
            border: 'border-violet-400/50 glow-violet',
            bg: 'from-violet-600/25 via-[#131636] to-[#0E1128]',
            iconBg: 'bg-violet-500/25 text-violet-300',
            path: '/roadmaps',
          },
          {
            title: 'Resume Builder',
            desc: 'Slideshow templates from Beginner to Advanced with A-to-Z editing and live ATS score check.',
            icon: FileText,
            border: 'border-sky-400/50 glow-cyan',
            bg: 'from-sky-600/25 via-[#111938] to-[#0E1128]',
            iconBg: 'bg-sky-500/25 text-sky-300',
            path: '/resumes',
          },
          {
            title: 'DEVPATH AI',
            desc: 'Get personalized career guidance, mock interviews, and study plans in your language.',
            icon: Bot,
            border: 'border-emerald-400/50 glow-emerald',
            bg: 'from-emerald-600/25 via-[#0E2230] to-[#0E1128]',
            iconBg: 'bg-emerald-500/25 text-emerald-300',
            path: '/assistant',
          },
        ].map((card, idx) => {
          const Icon = card.icon;
          return (
            <motion.button
              key={card.title}
              type="button"
              onClick={() => navigate(card.path)}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: idx * 0.08, duration: 0.4 }}
              whileHover={{ y: -4, scale: 1.01 }}
              className={`text-left p-6 rounded-2xl border bg-gradient-to-br text-white flex items-start gap-4 cursor-pointer transition-transform ${card.border} ${card.bg}`}
            >
              <span className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${card.iconBg}`}>
                <Icon className="w-6 h-6" />
              </span>
              <div>
                <h3 className="font-display text-lg font-bold">{card.title}</h3>
                <p className="text-xs sm:text-sm text-slate-300 mt-1 leading-relaxed">{card.desc}</p>
              </div>
            </motion.button>
          );
        })}
      </section>

      {/* WHY DEVPATH? 4-COLUMN STRIP */}
      <section className="space-y-4 pt-2">
        <h2 className="font-display text-xl font-bold text-light-on-surface dark:text-white flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-amber-300" />
          Why DEVPATH?
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { icon: Globe, title: 'All-in-One Platform', desc: 'Everything you need for your tech career in one workspace.', color: 'text-sky-300' },
            { icon: Target, title: 'Practical Learning', desc: 'Roadmaps, full courses, projects, and top company interviews.', color: 'text-violet-300' },
            { icon: Database, title: 'Career Focused', desc: 'Skills and resume templates matched to real-world hiring.', color: 'text-fuchsia-300' },
            { icon: ShieldCheck, title: 'Free to Start', desc: 'Core learning roadmaps, courses, and tools are completely free.', color: 'text-emerald-300' },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="p-4 rounded-xl bg-light-surface-container-low dark:bg-[#10142C]/90 border border-light-outline-variant dark:border-white/[0.08] flex items-start gap-3"
              >
                <Icon className={`w-5 h-5 shrink-0 mt-0.5 ${item.color}`} />
                <div>
                  <h3 className="font-display text-sm font-bold text-light-on-surface dark:text-white">{item.title}</h3>
                  <p className="text-xs text-light-on-surface-variant dark:text-slate-400 mt-1 leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
