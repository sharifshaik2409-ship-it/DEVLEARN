import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpDown,
  Building2,
  Cpu,
  ExternalLink,
  Factory,
  GraduationCap,
  IndianRupee,
  Info,
  Landmark,
  Layers,
  Map,
  Play,
  Search,
  ShieldAlert,
  Sparkles,
  TrendingUp,
  Wrench,
  Zap,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  ENGINEERING_BRANCHES,
  GOVT_OPPORTUNITIES,
  INDICATIVE_SALARIES,
  INDUSTRIES,
  RECRUITERS,
  TECHNICAL_SKILLS,
  type EngineeringBranch,
  type TechnicalSkillItem,
} from '../data/engineeringHub';
import { loadEngineeringHubData, type EngineeringHubBundle } from '../lib/engineeringHubData';

function useEngineeringHubData(): EngineeringHubBundle {
  const [data, setData] = useState<EngineeringHubBundle>({
    branches: ENGINEERING_BRANCHES,
    industries: INDUSTRIES,
    recruiters: RECRUITERS,
    skills: TECHNICAL_SKILLS,
    govtOpportunities: GOVT_OPPORTUNITIES,
    salaries: INDICATIVE_SALARIES,
    source: 'bundled',
  });

  useEffect(() => {
    let active = true;
    void loadEngineeringHubData().then((loaded) => {
      if (active) setData(loaded);
    });
    return () => {
      active = false;
    };
  }, []);

  return data;
}

const BRANCH_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  cse: Cpu,
  it: Layers,
  me: Factory,
  ce: Building2,
  ee: Zap,
  ece: Sparkles,
};

const BRANCH_BADGE_MAP: Record<string, string> = {
  CSE: 'bg-violet-500/15 text-violet-300 border-violet-400/40',
  IT: 'bg-cyan-500/15 text-cyan-300 border-cyan-400/40',
  ME: 'bg-amber-500/15 text-amber-300 border-amber-400/40',
  CE: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/40',
  EE: 'bg-sky-500/15 text-sky-300 border-sky-400/40',
  ECE: 'bg-fuchsia-500/15 text-fuchsia-300 border-fuchsia-400/40',
};

const BRANCH_FILTERS = ['All', 'CSE', 'IT', 'ME', 'CE', 'EE', 'ECE'] as const;

function HubSubNav({ active }: { active: 'branches' | 'industries' | 'govt' | 'skills' | 'trending' }) {
  const { navigate } = useApp();
  const items = [
    { key: 'branches', label: 'Branches', path: '/engineering', icon: GraduationCap },
    { key: 'industries', label: 'Industries & Recruiters', path: '/industries', icon: Factory },
    { key: 'govt', label: 'Government Jobs', path: '/govt-jobs', icon: Landmark },
    { key: 'skills', label: 'Skills Explorer', path: '/skills', icon: Wrench },
    { key: 'trending', label: 'Trending & Salaries', path: '/trending', icon: TrendingUp },
  ] as const;

  return (
    <div className="flex flex-wrap items-center gap-2 pb-1">
      {items.map((item) => {
        const Icon = item.icon;
        const isActive = active === item.key;
        return (
          <button
            key={item.key}
            type="button"
            onClick={() => navigate(item.path)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
              isActive
                ? 'bg-gradient-to-r from-violet-600/90 to-indigo-600/90 border-violet-300/60 text-white shadow-[0_0_20px_-6px_rgba(139,92,246,0.75)]'
                : 'bg-light-surface-container-low dark:bg-[#110A2B]/90 border-light-outline-variant dark:border-white/[0.1] text-light-on-surface-variant dark:text-slate-300 hover:border-violet-400/50 hover:text-light-on-surface dark:hover:text-white'
            }`}
          >
            <Icon className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{item.label}</span>
          </button>
        );
      })}
    </div>
  );
}

/* ============================================================
   1. ENGINEERING BRANCHES INDEX (/engineering)
   ============================================================ */
export function EngineeringBranchesPage() {
  const { navigate } = useApp();
  const { branches } = useEngineeringHubData();

  return (
    <div className="space-y-8 pb-8">
      <div className="space-y-4">
        <HubSubNav active="branches" />
        <div className="rounded-3xl p-6 sm:p-8 border border-violet-400/25 bg-gradient-to-br from-[#0D1128] via-[#121636] to-[#220D47] text-white relative overflow-hidden">
          <div className="pointer-events-none absolute -top-20 -right-12 w-72 h-72 rounded-full bg-cyan-500/15 blur-3xl" aria-hidden="true" />
          <div className="pointer-events-none absolute inset-0 cosmic-grid opacity-40" aria-hidden="true" />
          <div className="relative max-w-3xl space-y-3">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-300 uppercase tracking-wider">
              <GraduationCap className="w-4 h-4" />
              Engineering Career &amp; Placement Hub
            </span>
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">
              6 Core Engineering Branches
            </h1>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              Explore career paths, 2026 high-demand skills, top industries, recruiters, private and government opportunities, roadmaps, and full-length YouTube courses tailored to your B.Tech branch.
            </p>
          </div>
        </div>
      </div>

      {/* 6 Branch Cards */}
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {branches.map((branch, idx) => {
          const Icon = BRANCH_ICONS[branch.id] || GraduationCap;
          return (
            <motion.article
              key={branch.id}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.04, duration: 0.3 }}
              whileHover={{ y: -4 }}
              className="flex flex-col justify-between p-6 rounded-2xl bg-light-surface-container-low dark:bg-[#110A2B]/95 border border-light-outline-variant dark:border-white/[0.1] hover:border-violet-400/60 transition-colors"
            >
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <span className="w-11 h-11 rounded-xl bg-light-surface-container dark:bg-white/[0.06] border border-light-outline-variant dark:border-white/10 inline-flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5 text-violet-400 dark:text-violet-300" />
                  </span>
                  <span className={`px-2.5 py-1 rounded-lg border text-[11px] font-mono font-bold ${BRANCH_BADGE_MAP[branch.shortName] || 'border-white/20 text-slate-200'}`}>
                    {branch.shortName}
                  </span>
                </div>

                <div>
                  <h2 className="font-display text-lg font-bold text-light-on-surface dark:text-white">
                    {branch.name}
                  </h2>
                  <p className="text-xs text-light-on-surface-variant dark:text-slate-400 mt-1.5 leading-relaxed">
                    {branch.tagline}
                  </p>
                </div>

                <div className="space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-light-on-surface-variant dark:text-slate-400">
                    2026 Focus Areas
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {branch.highDemand2026.slice(0, 3).map((item) => (
                      <span
                        key={item}
                        className="px-2 py-0.5 rounded-md text-[11px] bg-light-surface-container dark:bg-white/[0.06] text-light-on-surface dark:text-slate-200 border border-light-outline-variant dark:border-white/10"
                      >
                        {item}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5 text-xs text-light-on-surface-variant dark:text-slate-400">
                  <p>
                    <strong className="text-light-on-surface dark:text-slate-200">Key Tools:</strong>{' '}
                    {branch.languagesAndTools.slice(0, 4).join(', ')}
                  </p>
                  <p>
                    <strong className="text-light-on-surface dark:text-slate-200">Govt Path:</strong>{' '}
                    {branch.govtOpportunities[0] || 'GATE / PSUs'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => navigate(`/engineering/${branch.slug}`)}
                className="mt-5 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold text-white explore-cta cursor-pointer"
              >
                <span>Explore {branch.shortName} Guide</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </motion.article>
          );
        })}
      </section>

      {/* Responsive Branch Comparison Table */}
      <section className="rounded-2xl border border-light-outline-variant dark:border-white/[0.1] bg-light-surface-container-low dark:bg-[#110A2B]/90 overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-light-outline-variant dark:border-white/[0.08]">
          <h2 className="font-display text-xl font-bold text-light-on-surface dark:text-white">
            Branch Comparison Overview
          </h2>
          <p className="text-xs text-light-on-surface-variant dark:text-slate-400 mt-1">
            Side-by-side comparison of focus areas, essential tools, leading sectors, and government pathways.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[760px]">
            <thead className="bg-light-surface-container dark:bg-white/[0.04] text-light-on-surface-variant dark:text-slate-300 uppercase tracking-wider text-[11px]">
              <tr>
                <th className="py-3.5 px-5 font-semibold">Branch</th>
                <th className="py-3.5 px-4 font-semibold">Primary Focus</th>
                <th className="py-3.5 px-4 font-semibold">Core Tools / Languages</th>
                <th className="py-3.5 px-4 font-semibold">Top Sectors</th>
                <th className="py-3.5 px-4 font-semibold">Key Govt Tracks</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant dark:divide-white/[0.07]">
              {branches.map((branch) => (
                <tr
                  key={branch.id}
                  onClick={() => navigate(`/engineering/${branch.slug}`)}
                  className="hover:bg-light-surface-container dark:hover:bg-white/[0.04] transition-colors cursor-pointer"
                >
                  <td className="py-3.5 px-5 font-semibold text-light-on-surface dark:text-white whitespace-nowrap">
                    {branch.shortName}
                    <span className="block font-normal text-[11px] text-light-on-surface-variant dark:text-slate-400">
                      {branch.name}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-light-on-surface-variant dark:text-slate-300 max-w-[220px]">
                    {branch.tagline}
                  </td>
                  <td className="py-3.5 px-4 text-light-on-surface-variant dark:text-slate-300">
                    {branch.languagesAndTools.slice(0, 4).join(', ')}
                  </td>
                  <td className="py-3.5 px-4 text-light-on-surface-variant dark:text-slate-300">
                    {branch.majorIndustries.slice(0, 3).join(', ')}
                  </td>
                  <td className="py-3.5 px-4 text-light-on-surface-variant dark:text-slate-300">
                    {branch.govtOpportunities.slice(0, 2).join(' · ')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

/* ============================================================
   2. DEDICATED BRANCH DETAILS (/engineering/:slug)
   ============================================================ */
export function BranchDetailsPage({ slug }: { slug: string }) {
  const { navigate, setPreferredLanguage } = useApp();
  const { branches } = useEngineeringHubData();

  const branch: EngineeringBranch | undefined = branches.find(
    (b) => b.slug.toLowerCase() === slug.toLowerCase() || b.id.toLowerCase() === slug.toLowerCase()
  );

  if (!branch) {
    return (
      <div className="p-8 rounded-2xl border border-light-outline-variant dark:border-white/10 bg-light-surface-container-low dark:bg-[#110A2B] text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-light-on-surface dark:text-white">
          Engineering branch not found
        </h1>
        <button
          type="button"
          onClick={() => navigate('/engineering')}
          className="px-4 py-2 rounded-xl text-xs font-semibold text-white explore-cta cursor-pointer"
        >
          Back to All Branches
        </button>
      </div>
    );
  }

  const Icon = BRANCH_ICONS[branch.id] || GraduationCap;

  return (
    <div className="space-y-7 pb-8">
      <button
        type="button"
        onClick={() => navigate('/engineering')}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-violet-400 hover:text-violet-300 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Engineering Branches
      </button>

      {/* Hero Header */}
      <section className="rounded-3xl p-6 sm:p-9 border border-violet-400/30 bg-gradient-to-br from-[#0D1128] via-[#13183A] to-[#220D47] text-white space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-4 max-w-3xl">
            <span className="w-14 h-14 rounded-2xl bg-violet-500/20 border border-violet-400/40 inline-flex items-center justify-center shrink-0">
              <Icon className="w-7 h-7 text-cyan-300" />
            </span>
            <div>
              <span className={`inline-block px-2.5 py-0.5 rounded-md border text-[11px] font-mono font-bold mb-2 ${BRANCH_BADGE_MAP[branch.shortName] || 'border-white/25'}`}>
                {branch.shortName} · B.Tech Career Guide
              </span>
              <h1 className="font-display text-2xl sm:text-4xl font-bold">{branch.name}</h1>
              <p className="text-sm text-slate-300 mt-2 leading-relaxed">{branch.overview}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate('/roadmaps')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold text-white explore-cta cursor-pointer shrink-0"
          >
            <Map className="w-4 h-4" />
            Open Roadmaps
          </button>
        </div>
      </section>

      {/* Roles & High-Demand 2026 Skills */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-7 p-6 rounded-2xl bg-light-surface-container-low dark:bg-[#110A2B]/90 border border-light-outline-variant dark:border-white/[0.1] space-y-4">
          <h2 className="font-display text-lg font-bold text-light-on-surface dark:text-white">
            Popular Job Roles
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {branch.popularRoles.map((role) => (
              <button
                key={role.title}
                type="button"
                onClick={() => navigate(role.careerId ? `/careers/${role.careerId}` : '/careers')}
                className="text-left p-3.5 rounded-xl bg-light-surface-container dark:bg-[#1A1142] border border-light-outline-variant dark:border-white/10 hover:border-violet-400/60 flex items-center justify-between gap-2 transition-colors cursor-pointer"
              >
                <span className="text-xs font-semibold text-light-on-surface dark:text-white">
                  {role.title}
                </span>
                <ArrowRight className="w-3.5 h-3.5 text-violet-400 shrink-0" />
              </button>
            ))}
          </div>

          <div className="pt-2 space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-light-on-surface-variant dark:text-slate-400">
              Career Opportunities
            </h3>
            <div className="flex flex-wrap gap-2">
              {branch.careerOpportunities.map((opp) => (
                <span
                  key={opp}
                  className="px-3 py-1 rounded-lg text-xs font-medium bg-violet-500/10 text-violet-700 dark:text-violet-200 border border-violet-400/30"
                >
                  {opp}
                </span>
              ))}
            </div>
          </div>
        </section>

        <section className="lg:col-span-5 p-6 rounded-2xl bg-light-surface-container-low dark:bg-[#110A2B]/90 border border-light-outline-variant dark:border-white/[0.1] space-y-4">
          <h2 className="font-display text-lg font-bold text-light-on-surface dark:text-white flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-300" />
            High-Demand Skills for 2026
          </h2>
          <ul className="space-y-2">
            {branch.highDemand2026.map((skill) => (
              <li
                key={skill}
                className="px-3.5 py-2.5 rounded-xl bg-light-surface-container dark:bg-[#1A1142] border border-light-outline-variant dark:border-white/[0.08] text-xs font-medium text-light-on-surface dark:text-slate-100 flex items-center justify-between"
              >
                <span>{skill}</span>
                <span className="w-2 h-2 rounded-full bg-emerald-400" aria-hidden="true" />
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* Technical Skills, Languages & Tools, Industries */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <section className="p-5 rounded-2xl bg-light-surface-container-low dark:bg-[#110A2B]/90 border border-light-outline-variant dark:border-white/[0.1] space-y-3">
          <h2 className="font-display text-base font-bold text-light-on-surface dark:text-white">
            Required Technical Skills
          </h2>
          <div className="flex flex-wrap gap-1.5">
            {branch.requiredSkills.map((sk) => (
              <span key={sk} className="px-2.5 py-1 rounded-lg text-xs bg-light-surface-container dark:bg-white/[0.06] text-light-on-surface dark:text-slate-200 border border-light-outline-variant dark:border-white/10">
                {sk}
              </span>
            ))}
          </div>
        </section>

        <section className="p-5 rounded-2xl bg-light-surface-container-low dark:bg-[#110A2B]/90 border border-light-outline-variant dark:border-white/[0.1] space-y-3">
          <h2 className="font-display text-base font-bold text-light-on-surface dark:text-white">
            Languages &amp; Tools
          </h2>
          <div className="flex flex-wrap gap-1.5">
            {branch.languagesAndTools.map((tool) => (
              <button
                key={tool}
                type="button"
                onClick={() => navigate(`/skills?q=${encodeURIComponent(tool)}`)}
                className="px-2.5 py-1 rounded-lg text-xs font-mono bg-cyan-500/10 text-cyan-700 dark:text-cyan-200 border border-cyan-400/30 hover:border-cyan-300 cursor-pointer"
              >
                {tool}
              </button>
            ))}
          </div>
        </section>

        <section className="p-5 rounded-2xl bg-light-surface-container-low dark:bg-[#110A2B]/90 border border-light-outline-variant dark:border-white/[0.1] space-y-3">
          <h2 className="font-display text-base font-bold text-light-on-surface dark:text-white">
            Major Industries
          </h2>
          <div className="flex flex-wrap gap-1.5">
            {branch.majorIndustries.map((ind) => (
              <button
                key={ind}
                type="button"
                onClick={() => navigate(`/industries?q=${encodeURIComponent(ind)}`)}
                className="px-2.5 py-1 rounded-lg text-xs bg-amber-500/10 text-amber-800 dark:text-amber-200 border border-amber-400/30 hover:border-amber-300 cursor-pointer"
              >
                {ind}
              </button>
            ))}
          </div>
        </section>
      </div>

      {/* Private vs Government Opportunities */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <section className="p-6 rounded-2xl bg-light-surface-container-low dark:bg-[#110A2B]/90 border border-light-outline-variant dark:border-white/[0.1] space-y-3">
          <h2 className="font-display text-lg font-bold text-light-on-surface dark:text-white">
            Private-Sector Opportunities
          </h2>
          <ul className="space-y-2 text-xs text-light-on-surface-variant dark:text-slate-300">
            {branch.privateOpportunities.map((item) => (
              <li key={item} className="flex items-start gap-2">
                <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-violet-400 shrink-0" aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="p-6 rounded-2xl bg-light-surface-container-low dark:bg-[#110A2B]/90 border border-light-outline-variant dark:border-white/[0.1] space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-bold text-light-on-surface dark:text-white">
              Government Job Opportunities
            </h2>
            <button
              type="button"
              onClick={() => navigate(`/govt-jobs?branch=${branch.shortName}`)}
              className="text-xs font-semibold text-cyan-400 hover:text-cyan-300 cursor-pointer"
            >
              View Official Portals →
            </button>
          </div>
          <ul className="space-y-2 text-xs text-light-on-surface-variant dark:text-slate-300">
            {branch.govtOpportunities.map((item) => (
              <li key={item} className="flex items-start gap-2">
                <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* Leading Recruiters */}
      <section className="p-6 rounded-2xl bg-light-surface-container-low dark:bg-[#110A2B]/90 border border-light-outline-variant dark:border-white/[0.1] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg font-bold text-light-on-surface dark:text-white">
            Leading Industry Employers ({branch.shortName})
          </h2>
          <button
            type="button"
            onClick={() => navigate(`/industries?branch=${branch.shortName}`)}
            className="text-xs font-semibold text-violet-400 hover:text-violet-300 cursor-pointer"
          >
            Explore All Recruiters →
          </button>
        </div>
        <div className="flex flex-wrap gap-2">
          {branch.recruiters.map((name) => (
            <span
              key={name}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-light-surface-container dark:bg-[#1A1142] border border-light-outline-variant dark:border-white/10 text-light-on-surface dark:text-slate-100"
            >
              {name}
            </span>
          ))}
        </div>
        <p className="text-[11px] text-light-on-surface-variant dark:text-slate-400 flex items-center gap-1.5 pt-1">
          <Info className="w-3.5 h-3.5 shrink-0" />
          Listed strictly for career and industry exploration, not guaranteed hiring opportunities.
        </p>
      </section>

      {/* Recommended YouTube Tutorials in 3 Languages */}
      <section className="p-6 rounded-2xl border border-cyan-400/25 bg-gradient-to-br from-[#0F1733] to-[#131230] text-white space-y-4">
        <div>
          <h2 className="font-display text-lg font-bold">
            Recommended Full-Length YouTube Courses ({branch.shortName})
          </h2>
          <p className="text-xs text-slate-300 mt-1">
            Launch DEVPATH Academy filtered for full-length tutorials in your preferred language.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {(['English', 'Hindi', 'Telugu'] as const).map((lang) => (
            <button
              key={lang}
              type="button"
              onClick={() => {
                setPreferredLanguage(lang);
                navigate(`/academy?q=${encodeURIComponent(branch.youtubeQuery)}&lang=${lang}`);
              }}
              className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-white/[0.06] border border-white/15 hover:border-cyan-300/70 transition-colors cursor-pointer"
            >
              <div className="text-left">
                <p className="text-xs font-bold text-white">{lang} Courses</p>
                <p className="text-[11px] text-slate-300">Full-length {branch.shortName} tutorials</p>
              </div>
              <Play className="w-4 h-4 text-cyan-300 fill-cyan-300 shrink-0" />
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}

/* ============================================================
   3. INDUSTRY & RECRUITER EXPLORER (/industries)
   ============================================================ */
export function IndustryExplorerPage({ queryString }: { queryString?: string }) {
  const { industries, recruiters } = useEngineeringHubData();
  const params = useMemo(() => new URLSearchParams(queryString || ''), [queryString]);

  const [sectorFilter, setSectorFilter] = useState<'All' | 'Mobility & Core' | 'Infrastructure & Energy' | 'Digital & AI'>('All');
  const [branchFilter, setBranchFilter] = useState<string>(params.get('branch') || 'All');
  const [typeFilter, setTypeFilter] = useState<string>('All');
  const [search, setSearch] = useState<string>(params.get('q') || '');

  const filteredIndustries = useMemo(() => {
    const q = search.trim().toLowerCase();
    return industries.filter((ind) => {
      if (sectorFilter !== 'All' && ind.sectorGroup !== sectorFilter) return false;
      if (branchFilter !== 'All' && !ind.relevantBranches.includes(branchFilter)) return false;
      if (q) {
        const hay = `${ind.name} ${ind.description} ${ind.keyRoles.join(' ')} ${ind.recruiters.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [industries, sectorFilter, branchFilter, search]);

  const filteredRecruiters = useMemo(() => {
    const q = search.trim().toLowerCase();
    return recruiters.filter((rec) => {
      if (branchFilter !== 'All' && !rec.branches.includes(branchFilter)) return false;
      if (typeFilter !== 'All' && rec.companyType !== typeFilter) return false;
      if (q) {
        const hay = `${rec.name} ${rec.sector} ${rec.industries.join(' ')} ${rec.companyType}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [recruiters, branchFilter, typeFilter, search]);

  return (
    <div className="space-y-7 pb-8">
      <HubSubNav active="industries" />

      <section className="space-y-2">
        <h1 className="font-display text-3xl font-bold text-light-on-surface dark:text-white">
          Industry &amp; Recruiter Explorer
        </h1>
        <p className="text-sm text-light-on-surface-variant dark:text-slate-400 max-w-3xl">
          Discover 14 core engineering and technology sectors alongside 27 major employers across India and globally.
        </p>
        <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-amber-400/35 bg-amber-500/10 text-amber-800 dark:text-amber-200 text-xs">
          <ShieldAlert className="w-4 h-4 shrink-0" />
          <span>
            Companies are shown strictly for industry and career exploration — not as guaranteed hiring opportunities. Always check official career portals.
          </span>
        </div>
      </section>

      {/* Search & Filter Bar */}
      <div className="p-4 rounded-2xl bg-light-surface-container-low dark:bg-[#110A2B]/90 border border-light-outline-variant dark:border-white/[0.1] flex flex-col lg:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search industry, role, or company (e.g., EV, Semiconductor, Bosch, ISRO)..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-light-surface-container dark:bg-[#1A1142] border border-light-outline-variant dark:border-white/10 text-xs text-light-on-surface dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-violet-400"
          />
        </div>
        <select
          aria-label="Filter by sector group"
          value={sectorFilter}
          onChange={(e) => setSectorFilter(e.target.value as typeof sectorFilter)}
          className="px-3.5 py-2.5 rounded-xl bg-light-surface-container dark:bg-[#1A1142] border border-light-outline-variant dark:border-white/10 text-xs text-light-on-surface dark:text-white"
        >
          <option value="All">All Sectors</option>
          <option value="Mobility & Core">Mobility &amp; Core</option>
          <option value="Infrastructure & Energy">Infrastructure &amp; Energy</option>
          <option value="Digital & AI">Digital &amp; AI</option>
        </select>
        <select
          aria-label="Filter by branch"
          value={branchFilter}
          onChange={(e) => setBranchFilter(e.target.value)}
          className="px-3.5 py-2.5 rounded-xl bg-light-surface-container dark:bg-[#1A1142] border border-light-outline-variant dark:border-white/10 text-xs text-light-on-surface dark:text-white"
        >
          {BRANCH_FILTERS.map((b) => (
            <option key={b} value={b}>
              {b === 'All' ? 'All Branches' : b}
            </option>
          ))}
        </select>
      </div>

      {/* 14 Industries Grid */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-bold text-light-on-surface dark:text-white">
            Industries ({filteredIndustries.length})
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredIndustries.map((ind) => (
            <article
              key={ind.id}
              className="p-5 rounded-2xl bg-light-surface-container-low dark:bg-[#110A2B]/90 border border-light-outline-variant dark:border-white/[0.1] hover:border-cyan-400/50 transition-colors space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-display text-base font-bold text-light-on-surface dark:text-white">
                  {ind.name}
                </h3>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-light-surface-container dark:bg-white/[0.06] text-light-on-surface-variant dark:text-cyan-200 border border-light-outline-variant dark:border-white/10 shrink-0">
                  {ind.sectorGroup}
                </span>
              </div>
              <p className="text-xs text-light-on-surface-variant dark:text-slate-400 leading-relaxed">
                {ind.description}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {ind.relevantBranches.map((br) => (
                  <span key={br} className={`px-2 py-0.5 rounded-md border text-[10px] font-mono font-bold ${BRANCH_BADGE_MAP[br] || 'border-white/15'}`}>
                    {br}
                  </span>
                ))}
              </div>
              <div className="text-[11px] text-light-on-surface-variant dark:text-slate-300 space-y-1 pt-1">
                <p>
                  <strong>Key Roles:</strong> {ind.keyRoles.join(', ')}
                </p>
                {ind.recruiters.length > 0 && (
                  <p>
                    <strong>Notable Orgs:</strong> {ind.recruiters.join(', ')}
                  </p>
                )}
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Searchable Recruiter Directory */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-xl font-bold text-light-on-surface dark:text-white">
            Recruiter Directory ({filteredRecruiters.length})
          </h2>
          <div className="flex flex-wrap gap-1.5">
            {['All', 'Product', 'Service', 'Core / Manufacturing', 'PSU / Government', 'Semiconductor'].map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => setTypeFilter(type)}
                className={`px-3 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                  typeFilter === type
                    ? 'bg-violet-600 text-white border-violet-400'
                    : 'bg-light-surface-container-low dark:bg-[#110A2B] border-light-outline-variant dark:border-white/10 text-light-on-surface-variant dark:text-slate-300 hover:border-violet-400/50'
                }`}
              >
                {type}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {filteredRecruiters.map((rec) => (
            <article
              key={rec.id}
              className="p-4 rounded-2xl bg-light-surface-container-low dark:bg-[#110A2B]/90 border border-light-outline-variant dark:border-white/[0.1] flex flex-col justify-between gap-3"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-display text-sm font-bold text-light-on-surface dark:text-white">
                      {rec.name}
                    </h3>
                    <p className="text-[11px] text-light-on-surface-variant dark:text-slate-400">
                      {rec.sector}
                    </p>
                  </div>
                  <span className="text-[10px] font-medium px-2 py-0.5 rounded-md bg-light-surface-container dark:bg-white/[0.06] text-light-on-surface-variant dark:text-slate-200 border border-light-outline-variant dark:border-white/10 shrink-0">
                    {rec.companyType}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1">
                  {rec.branches.map((br) => (
                    <span key={br} className={`px-1.5 py-0.5 rounded border text-[10px] font-mono font-bold ${BRANCH_BADGE_MAP[br] || 'border-white/15'}`}>
                      {br}
                    </span>
                  ))}
                </div>
              </div>
              <a
                href={rec.careersUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-[11px] font-semibold bg-light-surface-container dark:bg-white/[0.06] border border-light-outline-variant dark:border-white/15 text-light-on-surface dark:text-cyan-200 hover:border-cyan-400 transition-colors"
              >
                <span>Official Careers Page</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}

/* ============================================================
   4. GOVERNMENT JOBS AFTER B.TECH (/govt-jobs)
   ============================================================ */
export function GovernmentJobsPage({ queryString }: { queryString?: string }) {
  const { govtOpportunities } = useEngineeringHubData();
  const params = useMemo(() => new URLSearchParams(queryString || ''), [queryString]);

  const [branchFilter, setBranchFilter] = useState<string>(params.get('branch') || 'All');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return govtOpportunities.filter((item) => {
      if (branchFilter !== 'All' && !item.eligibleBranches.includes(branchFilter)) return false;
      if (q) {
        const hay = `${item.organization} ${item.shortName} ${item.category} ${item.exam} ${item.jobRoles.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [govtOpportunities, branchFilter, search]);

  return (
    <div className="space-y-7 pb-8">
      <HubSubNav active="govt" />

      <section className="space-y-2.5">
        <h1 className="font-display text-3xl font-bold text-light-on-surface dark:text-white flex items-center gap-2.5">
          <Landmark className="w-7 h-7 text-emerald-400" />
          Government Career Opportunities
        </h1>
        <p className="text-sm text-light-on-surface-variant dark:text-slate-400 max-w-3xl">
          Official recruitment portals, entrance examinations (GATE, UPSC ESE, ICRB, AFCAT, State PSCs), eligible branches, and preparation guides for B.Tech graduates.
        </p>
        <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-emerald-400/35 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200 text-xs">
          <Info className="w-4 h-4 shrink-0" />
          <span>
            Always verify current eligibility, vacancies, age limits, pay levels, and deadlines directly on the linked official recruitment notifications.
          </span>
        </div>
      </section>

      {/* Filters */}
      <div className="p-4 rounded-2xl bg-light-surface-container-low dark:bg-[#110A2B]/90 border border-light-outline-variant dark:border-white/[0.1] flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search ISRO, DRDO, GATE, UPSC ESE, Railways, NHAI..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-light-surface-container dark:bg-[#1A1142] border border-light-outline-variant dark:border-white/10 text-xs text-light-on-surface dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-emerald-400"
          />
        </div>
        <div className="flex flex-wrap gap-1.5 items-center">
          {BRANCH_FILTERS.map((br) => (
            <button
              key={br}
              type="button"
              onClick={() => setBranchFilter(br)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                branchFilter === br
                  ? 'bg-emerald-600 border-emerald-400 text-white'
                  : 'bg-light-surface-container dark:bg-[#1A1142] border-light-outline-variant dark:border-white/10 text-light-on-surface-variant dark:text-slate-300 hover:border-emerald-400/50'
              }`}
            >
              {br}
            </button>
          ))}
        </div>
      </div>

      {/* Cards Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {filtered.map((item) => (
          <article
            key={item.id}
            className="p-6 rounded-2xl bg-light-surface-container-low dark:bg-[#110A2B]/95 border border-light-outline-variant dark:border-white/[0.1] hover:border-emerald-400/50 transition-colors flex flex-col justify-between gap-4"
          >
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="inline-block text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-400/30 mb-1.5">
                    {item.category}
                  </span>
                  <h2 className="font-display text-lg font-bold text-light-on-surface dark:text-white">
                    {item.organization}
                  </h2>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-light-surface-container dark:bg-[#1A1142] border border-light-outline-variant dark:border-white/[0.06]">
                  <p className="text-[10px] uppercase tracking-wider text-light-on-surface-variant dark:text-slate-400">
                    Examination
                  </p>
                  <p className="font-semibold text-light-on-surface dark:text-white mt-0.5">{item.exam}</p>
                </div>
                <div className="p-3 rounded-xl bg-light-surface-container dark:bg-[#1A1142] border border-light-outline-variant dark:border-white/[0.06]">
                  <p className="text-[10px] uppercase tracking-wider text-light-on-surface-variant dark:text-slate-400">
                    Popular Roles
                  </p>
                  <p className="font-semibold text-light-on-surface dark:text-white mt-0.5">
                    {item.jobRoles.join(', ')}
                  </p>
                </div>
              </div>

              <div className="space-y-1.5 text-xs text-light-on-surface-variant dark:text-slate-300">
                <p>
                  <strong className="text-light-on-surface dark:text-white">Eligibility:</strong> {item.eligibility}
                </p>
                <p>
                  <strong className="text-light-on-surface dark:text-white">Pay Info:</strong> {item.salaryNote}
                </p>
              </div>

              <div className="flex flex-wrap gap-1.5 items-center">
                <span className="text-[11px] font-semibold text-light-on-surface-variant dark:text-slate-400 mr-1">
                  Branches:
                </span>
                {item.eligibleBranches.map((br) => (
                  <span key={br} className={`px-2 py-0.5 rounded-md border text-[10px] font-mono font-bold ${BRANCH_BADGE_MAP[br] || 'border-white/15'}`}>
                    {br}
                  </span>
                ))}
              </div>

              <div className="flex flex-wrap gap-1.5">
                {item.preparationResources.map((res) => (
                  <span
                    key={res}
                    className="px-2.5 py-0.5 rounded-md text-[11px] bg-light-surface-container dark:bg-white/[0.05] text-light-on-surface-variant dark:text-slate-300 border border-light-outline-variant dark:border-white/10"
                  >
                    {res}
                  </span>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5 pt-2 border-t border-light-outline-variant dark:border-white/[0.08]">
              <a
                href={item.officialWebsite}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-white explore-cta"
              >
                <span>Official Website</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <a
                href={item.notificationUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-light-surface-container dark:bg-white/[0.06] border border-light-outline-variant dark:border-white/15 text-light-on-surface dark:text-slate-100 hover:border-emerald-400"
              >
                <span>Notifications / Careers</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </article>
        ))}
      </section>
    </div>
  );
}

/* ============================================================
   5. HIGH-DEMAND TECHNICAL SKILLS EXPLORER (/skills)
   ============================================================ */
const SKILL_DOMAINS: Array<'All' | TechnicalSkillItem['domain']> = [
  'All',
  'Mechanical and Manufacturing',
  'Civil',
  'Electrical',
  'ECE',
  'IT and Software',
  'AI and Machine Learning',
];

export function SkillsExplorerPage({ queryString }: { queryString?: string }) {
  const { navigate, setPreferredLanguage } = useApp();
  const { skills } = useEngineeringHubData();
  const params = useMemo(() => new URLSearchParams(queryString || ''), [queryString]);

  const [domain, setDomain] = useState<'All' | TechnicalSkillItem['domain']>('All');
  const [search, setSearch] = useState(params.get('q') || '');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return skills.filter((sk) => {
      if (domain !== 'All' && sk.domain !== domain) return false;
      if (q) {
        const hay = `${sk.name} ${sk.domain} ${sk.summary} ${sk.relatedBranches.join(' ')} ${sk.relatedCareers.map((c) => c.title).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [skills, domain, search]);

  return (
    <div className="space-y-7 pb-8">
      <HubSubNav active="skills" />

      <section className="space-y-2">
        <h1 className="font-display text-3xl font-bold text-light-on-surface dark:text-white flex items-center gap-2.5">
          <Wrench className="w-7 h-7 text-cyan-400" />
          High-Demand Technical Skills Library
        </h1>
        <p className="text-sm text-light-on-surface-variant dark:text-slate-400 max-w-3xl">
          Search core and software engineering skills linked directly to career roles, roadmaps, official documentation, and English, Hindi, and Telugu full-length YouTube courses.
        </p>
      </section>

      {/* Search & Domain Chips */}
      <div className="p-4 rounded-2xl bg-light-surface-container-low dark:bg-[#110A2B]/90 border border-light-outline-variant dark:border-white/[0.1] space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search SolidWorks, STAAD Pro, Verilog, MATLAB, Kubernetes, LangChain..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-light-surface-container dark:bg-[#1A1142] border border-light-outline-variant dark:border-white/10 text-xs text-light-on-surface dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-cyan-400"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {SKILL_DOMAINS.map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setDomain(d)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                domain === d
                  ? 'bg-cyan-600 border-cyan-300 text-white'
                  : 'bg-light-surface-container dark:bg-[#1A1142] border-light-outline-variant dark:border-white/10 text-light-on-surface-variant dark:text-slate-300 hover:border-cyan-400/50'
              }`}
            >
              {d}
            </button>
          ))}
        </div>
      </div>

      {/* Skill Cards */}
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((sk) => (
          <article
            key={sk.id}
            className="p-5 rounded-2xl bg-light-surface-container-low dark:bg-[#110A2B]/95 border border-light-outline-variant dark:border-white/[0.1] hover:border-cyan-400/50 transition-colors flex flex-col justify-between gap-4"
          >
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <h2 className="font-display text-base font-bold text-light-on-surface dark:text-white">
                  {sk.name}
                </h2>
                <span className="text-[10px] font-medium px-2 py-0.5 rounded-md bg-light-surface-container dark:bg-white/[0.06] text-light-on-surface-variant dark:text-slate-300 border border-light-outline-variant dark:border-white/10 shrink-0">
                  {sk.domain.split(' ')[0]}
                </span>
              </div>
              <p className="text-xs text-light-on-surface-variant dark:text-slate-400 leading-relaxed">
                {sk.summary}
              </p>

              {sk.relatedCareers.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {sk.relatedCareers.map((c) => (
                    <button
                      key={c.careerId}
                      type="button"
                      onClick={() => navigate(`/careers/${c.careerId}`)}
                      className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-violet-500/10 text-violet-700 dark:text-violet-200 border border-violet-400/30 hover:border-violet-300 cursor-pointer"
                    >
                      {c.title}
                    </button>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap gap-1">
                {sk.relatedBranches.map((br) => (
                  <span key={br} className={`px-1.5 py-0.5 rounded border text-[10px] font-mono font-bold ${BRANCH_BADGE_MAP[br] || 'border-white/15'}`}>
                    {br}
                  </span>
                ))}
              </div>
            </div>

            <div className="space-y-2.5 pt-3 border-t border-light-outline-variant dark:border-white/[0.08]">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => navigate(sk.roadmapUrl || '/roadmaps')}
                  className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-light-surface-container dark:bg-white/[0.06] border border-light-outline-variant dark:border-white/15 text-light-on-surface dark:text-white hover:border-violet-400 cursor-pointer"
                >
                  <Map className="w-3 h-3" /> Roadmap
                </button>
                <a
                  href={sk.officialDocUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-light-surface-container dark:bg-white/[0.06] border border-light-outline-variant dark:border-white/15 text-cyan-700 dark:text-cyan-200 hover:border-cyan-400"
                >
                  <span className="truncate">{sk.officialDocLabel}</span>
                  <ExternalLink className="w-3 h-3 shrink-0" />
                </a>
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                {(['English', 'Hindi', 'Telugu'] as const).map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => {
                      setPreferredLanguage(lang);
                      navigate(`/academy?q=${encodeURIComponent(sk.youtubeQuery)}&lang=${lang}`);
                    }}
                    className="inline-flex items-center justify-center gap-1 py-1.5 rounded-lg text-[10px] font-semibold border border-white/10 bg-rose-500/10 text-rose-700 dark:text-rose-200 hover:border-rose-400 cursor-pointer"
                  >
                    <Play className="w-2.5 h-2.5 fill-current" />
                    {lang}
                  </button>
                ))}
              </div>
            </div>
          </article>
        ))}
      </section>
    </div>
  );
}

/* ============================================================
   6. TRENDING CAREERS & INDICATIVE SALARIES (/trending)
   ============================================================ */
export function TrendingSalariesPage() {
  const { navigate } = useApp();
  const { salaries } = useEngineeringHubData();
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<'max' | 'min' | 'name'>('max');

  const maxScale = 32; // slightly above ₹30 LPA top bound

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = salaries.filter((s) =>
      q ? `${s.career} ${s.location} ${s.displayRange}`.toLowerCase().includes(q) : true
    );
    return [...list].sort((a, b) => {
      if (sortBy === 'min') return b.minLpa - a.minLpa || b.maxLpa - a.maxLpa;
      if (sortBy === 'name') return a.career.localeCompare(b.career);
      return b.maxLpa - a.maxLpa || b.minLpa - a.minLpa;
    });
  }, [salaries, search, sortBy]);

  return (
    <div className="space-y-7 pb-8">
      <HubSubNav active="trending" />

      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-2 max-w-3xl">
          <h1 className="font-display text-3xl font-bold text-light-on-surface dark:text-white flex items-center gap-2.5">
            <TrendingUp className="w-7 h-7 text-amber-400" />
            Trending Careers &amp; Indicative Salary Explorer
          </h1>
          <p className="text-sm text-light-on-surface-variant dark:text-slate-400">
            Compare indicative India compensation bands across high-growth tech, cybersecurity, robotics, IoT, and spatial engineering roles.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('/compare')}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold text-white explore-cta cursor-pointer self-start lg:self-auto"
        >
          <span>Compare Career Roles</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </section>

      {/* Mandatory Disclaimer */}
      <div className="p-4 rounded-2xl border border-amber-400/40 bg-amber-500/10 text-amber-900 dark:text-amber-100 text-xs flex items-start gap-2.5">
        <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-amber-500" />
        <p>
          <strong>Important Disclaimer:</strong> All salary bands below are <strong>indicative ranges only</strong>, derived from the supplied project research baseline (dated <span className="font-mono">2026-12</span>). They are not verified current offers or guaranteed packages. Actual compensation depends heavily on employer, role scope, portfolio strength, location, and experience.
        </p>
      </div>

      {/* Animated Min–Max Range Chart */}
      <section className="p-6 rounded-2xl bg-light-surface-container-low dark:bg-[#110A2B]/95 border border-light-outline-variant dark:border-white/[0.1] space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-light-on-surface dark:text-white flex items-center gap-2">
              <IndianRupee className="w-4 h-4 text-emerald-400" />
              Indicative India Salary Bands (LPA)
            </h2>
            <p className="text-xs text-light-on-surface-variant dark:text-slate-400">
              Horizontal bars visualize minimum to maximum indicative range on a ₹0–32 LPA scale.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter role..."
              className="px-3 py-1.5 rounded-lg bg-light-surface-container dark:bg-[#1A1142] border border-light-outline-variant dark:border-white/10 text-xs text-light-on-surface dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-violet-400"
            />
            <button
              type="button"
              onClick={() => setSortBy((prev) => (prev === 'max' ? 'min' : prev === 'min' ? 'name' : 'max'))}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-light-surface-container dark:bg-white/[0.06] border border-light-outline-variant dark:border-white/15 text-xs font-semibold text-light-on-surface dark:text-white cursor-pointer"
            >
              <ArrowUpDown className="w-3.5 h-3.5" />
              <span>Sort: {sortBy === 'max' ? 'Upper' : sortBy === 'min' ? 'Lower' : 'A–Z'}</span>
            </button>
          </div>
        </div>

        <div className="space-y-3.5">
          {rows.map((row, idx) => {
            const leftPct = Math.max(0, (row.minLpa / maxScale) * 100);
            const widthPct = Math.max(4, ((row.maxLpa - row.minLpa) / maxScale) * 100);
            return (
              <div key={row.id} className="grid grid-cols-1 sm:grid-cols-12 items-center gap-2 sm:gap-4">
                <button
                  type="button"
                  onClick={() => navigate(`/careers/${row.careerId}`)}
                  className="sm:col-span-3 text-left text-xs font-semibold text-light-on-surface dark:text-white hover:text-violet-400 transition-colors cursor-pointer truncate"
                >
                  {row.career}
                </button>
                <div className="sm:col-span-7 relative h-7 rounded-lg bg-light-surface-container dark:bg-[#161B3A] border border-light-outline-variant dark:border-white/[0.06] overflow-hidden">
                  <motion.div
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{ duration: 0.45, delay: idx * 0.03 }}
                    style={{ left: `${leftPct}%`, width: `${widthPct}%`, transformOrigin: 'left' }}
                    className="absolute top-1 bottom-1 rounded-md bg-gradient-to-r from-cyan-400 via-violet-500 to-fuchsia-500 shadow-[0_0_16px_-3px_rgba(139,92,246,0.7)]"
                  />
                </div>
                <div className="sm:col-span-2 text-right font-mono text-xs font-bold text-light-on-surface dark:text-cyan-200 tabular-nums">
                  {row.displayRange}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Detailed Indicative Table */}
      <section className="rounded-2xl border border-light-outline-variant dark:border-white/[0.1] bg-light-surface-container-low dark:bg-[#110A2B]/90 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[720px]">
            <thead className="bg-light-surface-container dark:bg-white/[0.04] text-light-on-surface-variant dark:text-slate-300 uppercase tracking-wider text-[11px]">
              <tr>
                <th className="py-3.5 px-5 font-semibold">Career</th>
                <th className="py-3.5 px-4 font-semibold">Indicative India Salary</th>
                <th className="py-3.5 px-4 font-semibold">Experience Level</th>
                <th className="py-3.5 px-4 font-semibold">Location</th>
                <th className="py-3.5 px-4 font-semibold">Published</th>
                <th className="py-3.5 px-4 font-semibold">Source Note</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant dark:divide-white/[0.07]">
              {rows.map((row) => (
                <tr key={row.id} className="hover:bg-light-surface-container dark:hover:bg-white/[0.03]">
                  <td className="py-3 px-5 font-semibold text-light-on-surface dark:text-white">
                    <button
                      type="button"
                      onClick={() => navigate(`/careers/${row.careerId}`)}
                      className="hover:text-violet-400 cursor-pointer text-left"
                    >
                      {row.career}
                    </button>
                  </td>
                  <td className="py-3 px-4 font-mono font-bold text-emerald-600 dark:text-emerald-300 tabular-nums whitespace-nowrap">
                    {row.displayRange}
                  </td>
                  <td className="py-3 px-4 text-light-on-surface-variant dark:text-slate-300">
                    {row.experienceLevel}
                  </td>
                  <td className="py-3 px-4 text-light-on-surface-variant dark:text-slate-300">
                    {row.location}
                  </td>
                  <td className="py-3 px-4 font-mono text-light-on-surface-variant dark:text-slate-400 whitespace-nowrap">
                    {row.publicationDate}
                  </td>
                  <td className="py-3 px-4 text-light-on-surface-variant dark:text-slate-400">
                    {row.sourceNote}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
