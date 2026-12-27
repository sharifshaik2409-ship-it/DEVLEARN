import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Award,
  BarChart3,
  Bot,
  Brain,
  Briefcase,
  Check,
  CheckCircle2,
  Code2,
  Factory,
  FileText,
  GraduationCap,
  Landmark,
  Layers,
  Play,
  Rocket,
  Sparkles,
  Target,
  TrendingUp,
  Trophy,
  Users,
  Video,
  Wrench,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PROGRAMMING_LANGUAGES } from '../data/languages';
import { CareerExplorationGraph } from '../components/CareerExplorationGraph';
import { DeveloperCard } from '../components/DeveloperCard';

interface PlanTask {
  id: string;
  label: string;
  done: boolean;
  path: string;
}

const DEFAULT_TODAY_PLAN: PlanTask[] = [
  { id: 'py-fn', label: 'Complete Python – Functions', done: true, path: '/languages/python' },
  { id: 'mcq-10', label: 'Practise 10 MCQs', done: false, path: '/assessments' },
  { id: 'resume', label: 'Update Resume & ATS Check', done: false, path: '/resumes' },
  { id: 'intern', label: 'Explore Internship Openings', done: false, path: '/opportunities' },
];

const TOP_COURSES = [
  {
    id: 'python',
    title: 'Python Programming',
    subtitle: 'Beginner to Advanced',
    meta: 'Language Track · 3 Rounds',
    icon: Code2,
    cardClass: 'neon-card-blue',
    iconBg: 'bg-sky-500/25 text-sky-200 border border-sky-300/40',
    arrowBg: 'bg-sky-400 text-[#061830]',
    path: '/languages/python',
  },
  {
    id: 'ai',
    title: 'Artificial Intelligence',
    subtitle: 'Build Real AI Projects',
    meta: 'Career Path · High Demand',
    icon: Brain,
    cardClass: 'neon-card-violet',
    iconBg: 'bg-violet-500/30 text-violet-100 border border-violet-300/45',
    arrowBg: 'bg-violet-400 text-[#180A36]',
    path: '/careers/ai-engineer',
  },
  {
    id: 'ds',
    title: 'Data Science',
    subtitle: 'Analysis · ML · Insights',
    meta: 'Career Path · SQL & Python',
    icon: BarChart3,
    cardClass: 'neon-card-emerald',
    iconBg: 'bg-emerald-500/25 text-emerald-100 border border-emerald-300/40',
    arrowBg: 'bg-emerald-400 text-[#04231A]',
    path: '/careers/data-analyst',
  },
  {
    id: 'fs',
    title: 'Full Stack Development',
    subtitle: 'Build Modern Web Apps',
    meta: 'Career Path · Frontend & API',
    icon: Layers,
    cardClass: 'neon-card-magenta',
    iconBg: 'bg-fuchsia-500/30 text-pink-100 border border-fuchsia-300/45',
    arrowBg: 'bg-fuchsia-400 text-[#26072E]',
    path: '/careers/full-stack-developer',
  },
];

const POPULAR_LANG_BADGES = [
  { id: 'python', name: 'Python', code: 'PY', bg: 'from-sky-500/30 to-amber-400/25 text-amber-100 border-sky-400/45' },
  { id: 'java', name: 'Java', code: 'JV', bg: 'from-orange-500/30 to-rose-500/25 text-orange-100 border-orange-400/45' },
  { id: 'javascript', name: 'JavaScript', code: 'JS', bg: 'from-amber-400/35 to-yellow-500/25 text-amber-100 border-amber-300/50' },
  { id: 'typescript', name: 'TypeScript', code: 'TS', bg: 'from-blue-500/30 to-cyan-500/25 text-sky-100 border-blue-400/45' },
  { id: 'cpp', name: 'C++', code: 'C+', bg: 'from-indigo-500/30 to-violet-500/25 text-indigo-100 border-indigo-400/45' },
];

export function HomePage() {
  const { user, profile, careers, progressMap, savedVideos, savedResumes, navigate, setPreferredLanguage } = useApp();

  const [todayTasks, setTodayTasks] = useState<PlanTask[]>(() => {
    try {
      const raw = localStorage.getItem('devlearn_today_plan');
      if (raw) {
        const parsed = JSON.parse(raw) as PlanTask[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return DEFAULT_TODAY_PLAN;
  });

  useEffect(() => {
    try {
      localStorage.setItem('devlearn_today_plan', JSON.stringify(todayTasks));
    } catch {
      // ignore storage errors
    }
  }, [todayTasks]);

  const toggleTask = (id: string) => {
    setTodayTasks((prev) => prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
  };

  // Real progress computation from user state (no fabricated percentages)
  const completedSkillCount = useMemo(
    () => Object.values(progressMap).filter((p) => p.status === 'completed').length,
    [progressMap]
  );
  const completedTasksCount = todayTasks.filter((t) => t.done).length;
  const activeCareers = useMemo(
    () => careers.filter((c) => (profile?.selectedCareers || ['ai-engineer', 'data-analyst']).includes(c.id)),
    [careers, profile?.selectedCareers]
  );
  const totalTrackedSkills = useMemo(
    () => activeCareers.reduce((acc, c) => acc + c.roadmap.length, 0),
    [activeCareers]
  );
  const doneTrackedSkills = useMemo(
    () => activeCareers.reduce((acc, c) => acc + c.roadmap.filter((s) => progressMap[s.id]?.status === 'completed').length, 0),
    [activeCareers, progressMap]
  );
  const overallPct = useMemo(() => {
    if (totalTrackedSkills > 0 && doneTrackedSkills > 0) {
      return Math.min(100, Math.round((doneTrackedSkills / totalTrackedSkills) * 100));
    }
    return Math.round((completedTasksCount / todayTasks.length) * 100);
  }, [totalTrackedSkills, doneTrackedSkills, completedTasksCount, todayTasks.length]);

  const ringRadius = 46;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringDashOffset = ringCircumference * (1 - overallPct / 100);

  const moreLangsCount = Math.max(0, PROGRAMMING_LANGUAGES.length - POPULAR_LANG_BADGES.length);

  return (
    <div className="space-y-6 pb-6">
      {/* 1. COSMIC NEON HERO BANNER (extracted from DEVLEARN_Neon_Learning_Dashboard_8d7968b3.png) */}
      <section className="relative overflow-hidden rounded-3xl border border-violet-400/35 bg-gradient-to-br from-[#190B3D] via-[#120A33] to-[#260D4A] text-white p-6 sm:p-9 lg:p-11 shadow-[0_30px_90px_-30px_rgba(168,85,247,0.65)]">
        {/* Ambient Neon Aurora Glows */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/4 w-96 h-96 rounded-full bg-fuchsia-600/28 blur-[100px] animate-float-slow"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 right-10 w-96 h-96 rounded-full bg-violet-500/35 blur-[100px] animate-float-delayed"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-8 right-1/3 w-72 h-72 rounded-full bg-cyan-500/18 blur-[90px]"
        />
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 cosmic-grid opacity-45" />

        <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Left Copy & Dual CTAs */}
          <div className="lg:col-span-6 space-y-5">
            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
              className="text-xs font-semibold tracking-wide text-fuchsia-200 flex items-center gap-2"
            >
              <Rocket className="w-4 h-4 text-fuchsia-300" aria-hidden="true" />
              <span>Welcome to DEVLEARN</span>
            </motion.p>

            <motion.h1
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.04 }}
              className="font-display text-4xl sm:text-5xl lg:text-[54px] font-bold tracking-tight leading-[1.06]"
            >
              Learn. Practise. Prove.
              <span className="block hero-gradient-text animate-shimmer-text mt-1">
                Get Certified.
              </span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.1 }}
              className="text-sm sm:text-base text-[#DDD6F7] max-w-lg leading-relaxed"
            >
              A complete skill development platform for students to learn in-demand skills, take multi-round assessments, and build a career they love.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.16 }}
              className="flex flex-wrap items-center gap-3.5 pt-1"
            >
              <motion.button
                whileHover={{ scale: 1.03, y: -1 }}
                whileTap={{ scale: 0.98 }}
                type="button"
                onClick={() => navigate('/academy')}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full text-sm font-bold text-white explore-cta cursor-pointer whitespace-nowrap"
              >
                <span>Explore Courses</span>
                <ArrowRight className="w-4 h-4" />
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.03, y: -1 }}
                whileTap={{ scale: 0.98 }}
                type="button"
                onClick={() => window.dispatchEvent(new Event('devlearn:replay-intro'))}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full text-sm font-semibold text-white bg-white/[0.08] border border-violet-300/35 hover:border-fuchsia-300/80 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Play className="w-4 h-4 fill-white" />
                <span>Watch Intro</span>
              </motion.button>
            </motion.div>
          </div>

          {/* Right Orbital Glow Centerpiece + 4 Floating Action Milestones */}
          <div className="lg:col-span-6 relative min-h-[300px] sm:min-h-[340px] flex items-center justify-center">
            {/* Luminous Concentric Portal Rings */}
            <div
              aria-hidden="true"
              className="relative w-56 h-56 sm:w-72 sm:h-72 rounded-full border-2 border-fuchsia-400/45 shadow-[0_0_90px_10px_rgba(168,85,247,0.45),inset_0_0_50px_rgba(192,132,252,0.35)] flex items-center justify-center bg-gradient-to-tr from-violet-900/45 via-fuchsia-700/20 to-sky-600/25"
            >
              <div className="w-40 h-40 sm:w-52 sm:h-52 rounded-full border border-cyan-300/40 flex items-center justify-center bg-[#0F0827]/75 backdrop-blur-sm">
                <div className="text-center space-y-2">
                  <div className="w-16 h-16 sm:w-20 sm:h-20 mx-auto rounded-2xl bg-gradient-to-br from-fuchsia-500 via-violet-600 to-sky-500 flex items-center justify-center shadow-[0_0_36px_rgba(217,70,239,0.75)]">
                    <Code2 className="w-9 h-9 sm:w-11 sm:h-11 text-white" />
                  </div>
                  <p className="font-display text-sm font-bold tracking-tight text-white">DEVLEARN Hub</p>
                  <p className="font-mono text-[11px] text-cyan-200 tabular-nums">{careers.length} Paths · 13 Langs</p>
                </div>
              </div>
            </div>

            {/* 4 Floating Action Cards matching screenshot 1 */}
            <motion.button
              type="button"
              onClick={() => navigate('/academy')}
              whileHover={{ scale: 1.05, y: -2 }}
              className="animate-float-slow absolute top-3 left-0 sm:left-2 z-20 px-4 py-2.5 rounded-2xl bg-[#160D38]/92 border border-sky-400/45 glow-cyan flex items-center gap-2.5 cursor-pointer"
            >
              <span className="w-8 h-8 rounded-lg bg-sky-500/25 text-sky-200 flex items-center justify-center">
                <GraduationCap className="w-4 h-4" />
              </span>
              <span className="text-xs sm:text-sm font-semibold text-white whitespace-nowrap">Learn Skills</span>
            </motion.button>

            <motion.button
              type="button"
              onClick={() => navigate('/assessments')}
              whileHover={{ scale: 1.05, y: -2 }}
              className="animate-float-delayed absolute top-14 right-0 sm:right-2 z-20 px-4 py-2.5 rounded-2xl bg-[#160D38]/92 border border-amber-400/45 glow-amber flex items-center gap-2.5 cursor-pointer"
            >
              <span className="w-8 h-8 rounded-lg bg-amber-500/25 text-amber-200 flex items-center justify-center">
                <Trophy className="w-4 h-4" />
              </span>
              <span className="text-xs sm:text-sm font-semibold text-white whitespace-nowrap">Take Exams</span>
            </motion.button>

            <motion.button
              type="button"
              onClick={() => navigate('/verify-certificate')}
              whileHover={{ scale: 1.05, y: -2 }}
              className="animate-float-slow absolute bottom-12 right-0 sm:right-4 z-20 px-4 py-2.5 rounded-2xl bg-[#160D38]/92 border border-fuchsia-400/45 glow-magenta flex items-center gap-2.5 cursor-pointer"
            >
              <span className="w-8 h-8 rounded-lg bg-fuchsia-500/25 text-fuchsia-200 flex items-center justify-center">
                <Award className="w-4 h-4" />
              </span>
              <span className="text-xs sm:text-sm font-semibold text-white whitespace-nowrap">Get Certified</span>
            </motion.button>

            <motion.button
              type="button"
              onClick={() => navigate('/careers')}
              whileHover={{ scale: 1.05, y: -2 }}
              className="animate-float-delayed absolute bottom-2 left-2 sm:left-8 z-20 px-4 py-2.5 rounded-2xl bg-[#160D38]/92 border border-violet-400/45 glow-violet flex items-center gap-2.5 cursor-pointer"
            >
              <span className="w-8 h-8 rounded-lg bg-violet-500/25 text-violet-200 flex items-center justify-center">
                <TrendingUp className="w-4 h-4" />
              </span>
              <span className="text-xs sm:text-sm font-semibold text-white whitespace-nowrap">Build Career</span>
            </motion.button>
          </div>
        </div>
      </section>

      {/* 2. UNIFIED 5-COLUMN STATS STRIP */}
      <section className="rounded-2xl border border-light-outline-variant dark:border-violet-400/25 bg-white dark:bg-[#100926]/92 shadow-sm dark:shadow-[0_14px_40px_-20px_rgba(147,51,234,0.5)] overflow-hidden">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-light-outline-variant dark:divide-violet-400/18">
          {[
            { icon: GraduationCap, value: `${careers.length}+`, label: 'Courses & Careers', color: 'text-violet-500 dark:text-violet-300', path: '/careers' },
            { icon: Code2, value: '13', label: 'Programming Tests', color: 'text-fuchsia-500 dark:text-fuchsia-300', path: '/languages' },
            { icon: Trophy, value: '3', label: 'Round Assessments', color: 'text-amber-500 dark:text-amber-300', path: '/assessments' },
            { icon: Award, value: 'Verified', label: 'QR Certificates', color: 'text-pink-500 dark:text-pink-300', path: '/verify-certificate' },
            { icon: Users, value: '3 Langs', label: 'EN · HI · TE Videos', color: 'text-sky-500 dark:text-sky-300', path: '/academy' },
          ].map((stat) => {
            const Icon = stat.icon;
            return (
              <button
                key={stat.label}
                type="button"
                onClick={() => navigate(stat.path)}
                className="p-4 sm:py-5 flex items-center justify-center gap-3 hover:bg-light-surface-container/60 dark:hover:bg-white/[0.04] transition-colors cursor-pointer"
              >
                <Icon className={`w-6 h-6 shrink-0 ${stat.color}`} />
                <div className="text-left">
                  <p className="font-display text-lg font-bold leading-tight text-light-on-surface dark:text-white tabular-nums">
                    {stat.value}
                  </p>
                  <p className="text-[11px] text-light-on-surface-variant dark:text-[#AFA4D6] whitespace-nowrap">
                    {stat.label}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. MAIN ASYMMETRIC BENTO: EXPLORE TOP COURSES (8) + MY PROGRESS & TODAY'S PLAN (4) */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        {/* Left Column: Explore Top Courses + Dual Promo Banners */}
        <div className="xl:col-span-8 flex flex-col gap-5">
          {/* Explore Top Courses */}
          <div className="rounded-3xl p-5 sm:p-6 border border-light-outline-variant dark:border-violet-400/25 bg-white dark:bg-[#110A2B]/90 shadow-sm dark:shadow-[0_20px_50px_-24px_rgba(124,58,237,0.45)] space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-xl font-bold text-light-on-surface dark:text-white flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-fuchsia-400" />
                Explore Top Courses
              </h2>
              <button
                type="button"
                onClick={() => navigate('/careers')}
                className="text-xs font-semibold text-violet-600 dark:text-fuchsia-300 hover:underline inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                View All <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              {TOP_COURSES.map((course, idx) => {
                const Icon = course.icon;
                return (
                  <motion.button
                    key={course.id}
                    type="button"
                    onClick={() => navigate(course.path)}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.05, duration: 0.3 }}
                    whileHover={{ y: -4, scale: 1.02 }}
                    className={`group rounded-2xl p-4 text-left text-white flex flex-col justify-between min-h-[196px] cursor-pointer transition-transform ${course.cardClass}`}
                  >
                    <div className="space-y-3">
                      <span className={`w-11 h-11 rounded-xl inline-flex items-center justify-center ${course.iconBg}`}>
                        <Icon className="w-6 h-6" />
                      </span>
                      <div>
                        <h3 className="font-display text-base font-bold leading-snug">{course.title}</h3>
                        <p className="text-[11px] text-white/80 mt-1">{course.subtitle}</p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-4">
                      <span className="text-[10px] font-medium text-white/75 truncate">{course.meta}</span>
                      <span className={`w-7 h-7 rounded-full inline-flex items-center justify-center shrink-0 transition-transform group-hover:translate-x-0.5 ${course.arrowBg}`}>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </motion.button>
                );
              })}
            </div>
          </div>

          {/* Bottom Dual Promo Banners (Assessment Center + AI Career Guide) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 flex-1">
            {/* Assessment Center Promo */}
            <div className="relative overflow-hidden rounded-3xl p-5 sm:p-6 border border-violet-400/40 bg-gradient-to-br from-[#23104C] via-[#150C35] to-[#0D0A28] text-white flex items-center justify-between gap-4 shadow-[0_18px_45px_-20px_rgba(168,85,247,0.65)]">
              <div className="flex items-center gap-4 min-w-0">
                <span className="w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-300 via-yellow-400 to-orange-500 text-[#281302] inline-flex items-center justify-center shrink-0 shadow-[0_0_28px_rgba(251,191,36,0.55)]">
                  <Trophy className="w-7 h-7" />
                </span>
                <div className="min-w-0 space-y-1">
                  <h3 className="font-display text-lg font-bold leading-tight">DEVLEARN Assessment Center</h3>
                  <p className="text-xs text-[#CFC6EE] leading-relaxed">
                    Multi-round skill tests &amp; verified QR certificates.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => navigate('/assessments')}
                className="shrink-0 px-4 py-2.5 rounded-full text-xs font-bold neon-pill-cta hover:brightness-110 transition cursor-pointer whitespace-nowrap"
              >
                Take a Test →
              </button>
            </div>

            {/* AI Career Guide Promo */}
            <div className="relative overflow-hidden rounded-3xl p-5 sm:p-6 border border-fuchsia-400/40 bg-gradient-to-br from-[#191048] via-[#140B34] to-[#260D48] text-white flex items-center justify-between gap-4 shadow-[0_18px_45px_-20px_rgba(217,70,239,0.55)]">
              <div className="flex items-center gap-4 min-w-0">
                <span className="w-14 h-14 rounded-2xl bg-gradient-to-br from-sky-400 via-violet-500 to-fuchsia-500 text-white inline-flex items-center justify-center shrink-0 shadow-[0_0_28px_rgba(56,189,248,0.55)]">
                  <Bot className="w-7 h-7" />
                </span>
                <div className="min-w-0 space-y-1">
                  <h3 className="font-display text-lg font-bold leading-tight">AI Career Guide</h3>
                  <p className="text-xs text-[#CFC6EE] leading-relaxed">
                    Personalised roadmap, gap analysis &amp; study plan.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => navigate('/assistant')}
                className="shrink-0 px-4 py-2.5 rounded-full text-xs font-bold neon-pill-cta hover:brightness-110 transition cursor-pointer whitespace-nowrap"
              >
                Try Now →
              </button>
            </div>
          </div>
        </div>

        {/* Right Column: My Progress Ring + Today's Interactive Plan */}
        <div className="xl:col-span-4 flex flex-col gap-5">
          {/* My Progress Card (live ring) */}
          <div className="rounded-3xl p-5 sm:p-6 border border-light-outline-variant dark:border-violet-400/25 bg-white dark:bg-[#110A2B]/92 shadow-sm dark:shadow-[0_20px_50px_-24px_rgba(124,58,237,0.45)] space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-light-on-surface dark:text-white flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-violet-500 dark:text-violet-300" />
                My Progress
              </h2>
              <button
                type="button"
                onClick={() => navigate(user ? '/progress' : '/login')}
                className="text-xs font-semibold text-violet-600 dark:text-fuchsia-300 hover:underline cursor-pointer whitespace-nowrap"
              >
                View Details →
              </button>
            </div>

            <div className="flex items-center gap-5">
              {/* Circular SVG Progress Ring */}
              <div className="relative w-28 h-28 shrink-0 flex items-center justify-center">
                <svg className="w-28 h-28 -rotate-90" viewBox="0 0 112 112" aria-label={`Overall progress ${overallPct}%`}>
                  <defs>
                    <linearGradient id="dl-home-progress" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#38BDF8" />
                      <stop offset="50%" stopColor="#A855F7" />
                      <stop offset="100%" stopColor="#EC4899" />
                    </linearGradient>
                  </defs>
                  <circle
                    cx="56"
                    cy="56"
                    r={ringRadius}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="10"
                    className="text-light-surface-container dark:text-white/10"
                  />
                  <circle
                    cx="56"
                    cy="56"
                    r={ringRadius}
                    fill="none"
                    stroke="url(#dl-home-progress)"
                    strokeWidth="10"
                    strokeLinecap="round"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={ringDashOffset}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="font-display text-2xl font-bold text-light-on-surface dark:text-white tabular-nums leading-none">
                    {overallPct}%
                  </span>
                  <span className="text-[10px] text-light-on-surface-variant dark:text-[#AFA4D6] mt-0.5">
                    {doneTrackedSkills > 0 ? 'Skills' : 'Today'}
                  </span>
                </div>
              </div>

              {/* Real Live Metric Breakdown */}
              <div className="flex-1 space-y-2.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-light-on-surface-variant dark:text-[#CFC8EB]">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    Skills Done
                  </span>
                  <span className="font-mono font-bold text-light-on-surface dark:text-white tabular-nums">
                    {completedSkillCount}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-light-on-surface-variant dark:text-[#CFC8EB]">
                    <CheckCircle2 className="w-3.5 h-3.5 text-sky-400" />
                    Saved Videos
                  </span>
                  <span className="font-mono font-bold text-light-on-surface dark:text-white tabular-nums">
                    {savedVideos.length}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-light-on-surface-variant dark:text-[#CFC8EB]">
                    <CheckCircle2 className="w-3.5 h-3.5 text-fuchsia-400" />
                    Saved Resumes
                  </span>
                  <span className="font-mono font-bold text-light-on-surface dark:text-white tabular-nums">
                    {savedResumes.length}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Today's Plan Interactive Checklist */}
          <div className="rounded-3xl p-5 sm:p-6 border border-light-outline-variant dark:border-violet-400/25 bg-white dark:bg-[#110A2B]/92 shadow-sm dark:shadow-[0_20px_50px_-24px_rgba(124,58,237,0.45)] space-y-3.5 flex-1">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-light-on-surface dark:text-white flex items-center gap-2">
                <Target className="w-5 h-5 text-fuchsia-500 dark:text-fuchsia-300" />
                Today&apos;s Plan
              </h2>
              <span className="font-mono text-xs text-light-on-surface-variant dark:text-[#AFA4D6] tabular-nums">
                {completedTasksCount}/{todayTasks.length}
              </span>
            </div>

            <ul className="space-y-2.5">
              {todayTasks.map((task) => (
                <li key={task.id} className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => toggleTask(task.id)}
                    className="flex items-center gap-3 text-left flex-1 min-w-0 cursor-pointer group"
                  >
                    <span
                      className={`w-5 h-5 rounded-md inline-flex items-center justify-center shrink-0 border transition-colors ${
                        task.done
                          ? 'bg-emerald-500 border-emerald-400 text-[#052319]'
                          : 'border-light-outline-variant dark:border-violet-400/40 bg-transparent group-hover:border-fuchsia-400'
                      }`}
                    >
                      {task.done && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                    </span>
                    <span
                      className={`text-xs sm:text-sm truncate transition-colors ${
                        task.done
                          ? 'line-through text-light-on-surface-variant dark:text-[#8E83B5]'
                          : 'text-light-on-surface dark:text-[#F0EBFF] font-medium'
                      }`}
                    >
                      {task.label}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate(task.path)}
                    aria-label={`Open ${task.label}`}
                    className="text-light-on-surface-variant dark:text-[#9D91C7] hover:text-fuchsia-400 shrink-0 cursor-pointer"
                  >
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* 4. CAREER INTELLIGENCE & ENGINEERING HUB */}
      <section className="rounded-3xl p-5 sm:p-6 border border-light-outline-variant dark:border-violet-400/25 bg-white dark:bg-[#100926]/92 space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold text-light-on-surface dark:text-white flex items-center gap-2">
              <GraduationCap className="w-5 h-5 text-cyan-500 dark:text-cyan-300" />
              Engineering Career &amp; Placement Hub
            </h2>
            <p className="text-xs text-light-on-surface-variant dark:text-[#AFA4D6] mt-1">
              6 B.Tech branches · 14 core industries · Government exams · Technical skills &amp; indicative India salaries.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/engineering')}
            className="text-xs font-semibold text-violet-600 dark:text-cyan-300 hover:underline inline-flex items-center gap-1 cursor-pointer"
          >
            Open Full Hub <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {[
            { icon: GraduationCap, title: '6 Branches', sub: 'CSE, IT, ME, CE, EE, ECE', color: 'text-violet-400', path: '/engineering' },
            { icon: Factory, title: 'Industries', sub: '14 sectors · 27 recruiters', color: 'text-amber-400', path: '/industries' },
            { icon: Landmark, title: 'Govt Jobs', sub: 'PSUs, ESE, ISRO, DRDO', color: 'text-emerald-400', path: '/govt-jobs' },
            { icon: Wrench, title: 'Skills Library', sub: 'Tools & docs', color: 'text-cyan-400', path: '/skills' },
            { icon: TrendingUp, title: 'Salaries', sub: 'India LPA bands', color: 'text-fuchsia-400', path: '/trending' },
            { icon: Target, title: 'Gap Analyzer', sub: 'Missing skills', color: 'text-pink-400', path: '/gap-analyzer' },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <motion.button
                key={item.title}
                type="button"
                onClick={() => navigate(item.path)}
                whileHover={{ y: -3 }}
                className="text-left p-3.5 rounded-2xl bg-light-surface-container/60 dark:bg-[#170F38]/90 border border-light-outline-variant dark:border-violet-400/20 hover:border-fuchsia-400/60 transition-colors cursor-pointer space-y-2"
              >
                <Icon className={`w-5 h-5 ${item.color}`} />
                <div>
                  <p className="text-xs font-bold text-light-on-surface dark:text-white truncate">{item.title}</p>
                  <p className="text-[11px] text-light-on-surface-variant dark:text-[#AFA4D6] truncate">{item.sub}</p>
                </div>
              </motion.button>
            );
          })}
        </div>
      </section>

      {/* 5. INTERACTIVE GLOWING CAREER EXPLORATION & AI ROADMAP GRAPH */}
      <CareerExplorationGraph />

      {/* 6. POPULAR LANGUAGES + LEARN IN YOUR LANGUAGE */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 rounded-3xl p-6 border border-light-outline-variant dark:border-violet-400/25 bg-white dark:bg-[#110A2B]/90">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="font-display text-lg font-bold text-light-on-surface dark:text-white flex items-center gap-2">
                <Code2 className="w-5 h-5 text-cyan-500 dark:text-cyan-300" />
                Popular Programming Languages
              </h2>
              <p className="text-xs text-light-on-surface-variant dark:text-[#AFA4D6] mt-0.5">
                Roadmaps, full-length courses, and 3-round exams.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/languages')}
              className="text-xs font-semibold text-violet-600 dark:text-fuchsia-300 hover:underline shrink-0 cursor-pointer"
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
                className="p-3 rounded-2xl bg-light-surface-container/70 dark:bg-[#18103B] border border-light-outline-variant dark:border-violet-400/20 hover:border-cyan-400/60 flex flex-col items-center gap-2 cursor-pointer"
              >
                <span className={`w-10 h-10 rounded-xl border bg-gradient-to-br flex items-center justify-center font-mono text-xs font-bold ${lang.bg}`}>
                  {lang.code}
                </span>
                <span className="text-xs font-medium text-light-on-surface dark:text-slate-100">{lang.name}</span>
              </motion.button>
            ))}
            <motion.button
              type="button"
              onClick={() => navigate('/languages')}
              whileHover={{ y: -3, scale: 1.03 }}
              className="p-3 rounded-2xl bg-light-surface-container/40 dark:bg-[#18103B]/70 border border-dashed border-light-outline-variant dark:border-violet-400/35 hover:border-fuchsia-400 flex flex-col items-center justify-center gap-1 cursor-pointer"
            >
              <span className="font-display text-base font-bold text-light-on-surface dark:text-white tabular-nums">
                +{moreLangsCount}
              </span>
              <span className="text-[11px] text-light-on-surface-variant dark:text-[#AFA4D6]">More</span>
            </motion.button>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-3xl p-6 border border-light-outline-variant dark:border-violet-400/25 bg-white dark:bg-[#110A2B]/90">
          <h2 className="font-display text-lg font-bold text-light-on-surface dark:text-white flex items-center gap-2">
            <Video className="w-5 h-5 text-fuchsia-500 dark:text-fuchsia-300" />
            Learn in Your Language
          </h2>
          <p className="text-xs text-light-on-surface-variant dark:text-[#AFA4D6] mt-0.5 mb-4">
            Full-length high-view YouTube courses in 3 languages.
          </p>
          <div className="grid grid-cols-3 gap-2.5">
            {[
              { lang: 'English' as const, badge: 'EN', native: 'Global', classes: 'neon-card-blue', badgeBg: 'bg-sky-400 text-[#051B2E]' },
              { lang: 'Hindi' as const, badge: 'हि', native: 'हिंदी में सीखें', classes: 'neon-card-magenta', badgeBg: 'bg-fuchsia-400 text-[#26072E]' },
              { lang: 'Telugu' as const, badge: 'తె', native: 'తెలుగులో నేర్చుకోండి', classes: 'neon-card-emerald', badgeBg: 'bg-emerald-400 text-[#04231A]' },
            ].map((item) => (
              <motion.button
                key={item.lang}
                type="button"
                whileHover={{ y: -3, scale: 1.02 }}
                onClick={() => {
                  setPreferredLanguage(item.lang);
                  navigate(`/academy?lang=${item.lang}`);
                }}
                className={`text-left p-3.5 rounded-2xl transition-transform cursor-pointer text-white ${item.classes}`}
              >
                <span className={`inline-flex items-center justify-center w-8 h-8 rounded-lg font-bold text-xs mb-2.5 ${item.badgeBg}`}>
                  {item.badge}
                </span>
                <p className="font-display text-sm font-bold">{item.lang}</p>
                <p className="text-[11px] text-white/80 mt-0.5 line-clamp-1">{item.native}</p>
              </motion.button>
            ))}
          </div>
        </div>
      </section>

      {/* 7. DEVELOPED BY SHARIFSHAIK SPOTLIGHT */}
      <DeveloperCard />
    </div>
  );
}
