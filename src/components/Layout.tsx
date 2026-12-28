import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  Award,
  Bookmark,
  BookOpen,
  Bot,
  Briefcase,
  ChevronDown,
  Code2,
  Compass,
  Crown,
  FileText,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Rocket,
  Search,
  ShieldCheck,
  Sun,
  Target,
  TrendingUp,
  Trophy,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DeveloperCard } from './DeveloperCard';

const STANDALONE_ROUTES = ['/login', '/register'];

export function Layout({ children }: { children: React.ReactNode }) {
  const { route, navigate, goBack, theme, toggleTheme, user, profile, logout, toast } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [hubOpen, setHubOpen] = useState(false);
  const [query, setQuery] = useState('');
  const hubRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (hubRef.current && !hubRef.current.contains(e.target as Node)) {
        setHubOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const [rawPath] = route.split('?');
  const isStandalone = STANDALONE_ROUTES.includes(rawPath);

  const isActive = (path: string) =>
    path === '/' ? rawPath === '/' : rawPath === path || rawPath.startsWith(`${path}/`);

  const topNav = [
    { label: 'Home', path: '/', icon: Home },
    { label: 'Learn', path: '/academy', icon: BookOpen },
    { label: 'Practise', path: '/interviews', icon: Code2 },
    { label: 'Assessments', path: '/assessments', icon: Trophy },
    { label: 'Roadmaps', path: '/roadmaps', icon: Compass },
    { label: 'Opportunities', path: '/opportunities', icon: Briefcase },
  ];

  const sidebarNav = [
    { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { label: '5X Projects', path: '/project-accelerator', icon: Rocket },
    { label: 'My Courses', path: '/academy', icon: BookOpen },
    { label: 'My Assessments', path: '/assessments', icon: Trophy },
    { label: 'Certificates', path: '/verify-certificate', icon: Award },
    { label: 'My Roadmap', path: '/roadmaps', icon: Compass },
    { label: 'Bookmarks', path: '/saved', icon: Bookmark },
    { label: 'Progress', path: '/progress', icon: TrendingUp },
  ];

  const quickActions = [
    { label: 'AI Career Guide', path: '/assistant', icon: Bot, highlight: true },
    { label: '5X Project Builder', path: '/project-accelerator', icon: Rocket, highlight: false },
    { label: 'Build Resume', path: '/resumes', icon: FileText, highlight: false },
    { label: 'Skill Gap Analysis', path: '/gap-analyzer', icon: Target, highlight: false },
    { label: 'Find Internships', path: '/opportunities', icon: Briefcase, highlight: false },
  ];

  const hubItems = [
    { label: '5X Project Accelerator', path: '/project-accelerator', desc: '33 roles × 5 unique builds' },
    { label: 'All Careers', path: '/careers', desc: '44+ tech & core roles' },
    { label: 'Languages', path: '/languages', desc: '13 programming tracks' },
    { label: 'Engineering Hub', path: '/engineering', desc: 'CSE, IT, ME, CE, EE & ECE' },
    { label: 'Industry Explorer', path: '/industries', desc: '14 sectors & recruiters' },
    { label: 'Government Jobs', path: '/govt-jobs', desc: 'PSUs, ESE, ISRO & DRDO' },
    { label: 'Proof-of-Skill', path: '/proof-of-skill', desc: 'GitHub & rubric checks' },
    { label: 'Execution Engine', path: '/execution-engine', desc: 'Daily study schedule' },
    { label: 'Career Passport', path: '/passport', desc: 'Shareable student profile' },
    { label: 'Skills Explorer', path: '/skills', desc: 'Tools & 3-language videos' },
    { label: 'Trending Salaries', path: '/trending', desc: 'Indicative India LPA bands' },
    { label: 'Verify Certificate', path: '/verify-certificate', desc: 'Public QR & ID checker' },
    { label: 'Admin Console', path: '/admin', desc: 'Users, exams & UPI review' },
  ];

  const isHubActive = [
    '/project-accelerator',
    '/careers',
    '/languages',
    '/engineering',
    '/industries',
    '/trending',
    '/govt-jobs',
    '/skills',
    '/proof-of-skill',
    '/execution-engine',
    '/passport',
    '/compare',
    '/admin',
  ].some((p) => rawPath === p || rawPath.startsWith(`${p}/`));

  const mobileNav = [
    ...topNav,
    ...sidebarNav.filter((s) => !topNav.some((t) => t.path === s.path)),
    { label: '5X Projects', path: '/project-accelerator', icon: Rocket },
    { label: 'Careers', path: '/careers', icon: Briefcase },
    { label: 'Languages', path: '/languages', icon: Code2 },
    { label: 'Resumes', path: '/resumes', icon: FileText },
    { label: 'AI Guide', path: '/assistant', icon: Bot },
    { label: 'Gap Analyzer', path: '/gap-analyzer', icon: Target },
    { label: 'Engineering', path: '/engineering', icon: Compass },
    { label: 'Industries', path: '/industries', icon: Briefcase },
    { label: 'Govt Jobs', path: '/govt-jobs', icon: ShieldCheck },
    { label: 'Profile', path: '/profile', icon: LayoutDashboard },
    { label: 'Admin', path: '/admin', icon: ShieldCheck },
  ];

  const firstName = (profile?.displayName || user?.displayName || 'Student').split(/\s+/)[0];
  const displaySubtitle =
    profile?.college?.trim() || (profile?.graduationYear ? `Class of ${profile.graduationYear}` : 'B.Tech · Learner');

  const initials = (profile?.displayName || user?.displayName || 'DL')
    .split(/\s+/)
    .map((p) => p.charAt(0).toUpperCase())
    .slice(0, 2)
    .join('');

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    navigate(q ? `/academy?q=${encodeURIComponent(q)}` : '/careers');
    setQuery('');
    setSearchOpen(false);
  };

  if (isStandalone) {
    return (
      <div className="min-h-screen flex flex-col bg-light-background text-light-on-background dark:bg-dark-background dark:text-dark-on-background">
        <header className="h-16 border-b border-light-outline-variant dark:border-violet-400/20 bg-white/90 dark:bg-[#0B061E]/90 backdrop-blur-xl">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-full flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={goBack}
                aria-label="Go back"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border border-light-outline-variant dark:border-violet-400/30 bg-light-surface-container dark:bg-white/[0.06] text-light-on-surface dark:text-white hover:border-violet-400 cursor-pointer whitespace-nowrap"
              >
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                <span>Back</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('/')}
                className="flex items-center gap-2.5 shrink-0 cursor-pointer whitespace-nowrap"
              >
                <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-fuchsia-500 via-violet-600 to-cyan-400 text-white inline-flex items-center justify-center shadow-[0_0_20px_rgba(168,85,247,0.55)]">
                  <Code2 className="w-4 h-4" aria-hidden="true" />
                </span>
                <span className="font-headline text-lg font-bold tracking-tight text-light-on-surface dark:text-white">
                  DEV<span className="devlearn-wordmark-accent">LEARN</span>
                </span>
              </button>
            </div>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-light-surface-container dark:bg-white/[0.06] border border-light-outline-variant dark:border-violet-400/30 text-light-on-surface dark:text-white cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </header>
        <main className="flex-1 flex items-center justify-center p-4">{children}</main>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-light-background text-light-on-background dark:bg-dark-background dark:text-dark-on-background">
      {/* Persistent Top Navigation Bar (Neon Glass) */}
      <header className="no-print sticky top-0 z-40 h-16 border-b border-light-outline-variant dark:border-violet-400/20 bg-white/92 dark:bg-[#0A061C]/88 backdrop-blur-xl">
        <div className="h-full max-w-[1600px] mx-auto px-4 lg:px-6 flex items-center justify-between gap-4">
          {/* Left Wordmark */}
          <button
            type="button"
            onClick={() => navigate('/')}
            className="flex items-center gap-2.5 shrink-0 cursor-pointer group whitespace-nowrap md:w-[196px] lg:w-[220px]"
          >
            <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-fuchsia-500 via-violet-600 to-cyan-400 text-white inline-flex items-center justify-center shadow-[0_0_22px_-3px_rgba(192,132,252,0.75)] group-hover:scale-105 transition-transform">
              <Code2 className="w-4 h-4" aria-hidden="true" />
            </span>
            <span className="font-headline text-xl font-bold tracking-tight text-light-on-surface dark:text-white">
              DEV<span className="devlearn-wordmark-accent">LEARN</span>
            </span>
          </button>

          {/* Center Primary Nav */}
          <nav aria-label="Primary Navigation" className="hidden md:flex items-center gap-0.5 lg:gap-1 shrink-0">
            {topNav.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.path);
              return (
                <button
                  key={item.path}
                  type="button"
                  onClick={() => navigate(item.path)}
                  aria-current={active ? 'page' : undefined}
                  className={`relative px-2.5 lg:px-3.5 py-2 rounded-xl text-xs lg:text-sm font-medium whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                    active
                      ? 'text-white'
                      : 'text-light-on-surface-variant dark:text-[#CFC8EB] hover:text-light-on-surface dark:hover:text-white'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="topbar-active-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-xl sidebar-active-glow"
                      aria-hidden="true"
                    />
                  )}
                  <Icon className="relative z-10 w-3.5 h-3.5" aria-hidden="true" />
                  <span className="relative z-10">{item.label}</span>
                </button>
              );
            })}

            {/* Explore All Dropdown */}
            <div ref={hubRef} className="relative">
              <button
                type="button"
                onClick={() => setHubOpen((v) => !v)}
                aria-expanded={hubOpen}
                aria-haspopup="menu"
                className={`px-3 py-2 rounded-xl text-sm font-medium whitespace-nowrap shrink-0 inline-flex items-center gap-1 transition-colors cursor-pointer ${
                  isHubActive
                    ? 'text-white sidebar-active-glow'
                    : 'text-light-on-surface-variant dark:text-[#CFC8EB] hover:text-light-on-surface dark:hover:text-white'
                }`}
              >
                <span>Explore Hub</span>
                <ChevronDown className={`w-3.5 h-3.5 transition-transform ${hubOpen ? 'rotate-180' : ''}`} />
              </button>

              <AnimatePresence>
                {hubOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 4, scale: 0.98 }}
                    transition={{ duration: 0.14 }}
                    role="menu"
                    className="absolute right-0 mt-2 w-[460px] max-w-[92vw] grid grid-cols-2 gap-1.5 rounded-2xl border border-light-outline-variant dark:border-violet-400/35 bg-white dark:bg-[#120A2E] shadow-[0_24px_60px_-15px_rgba(124,58,237,0.55)] p-2.5 z-50"
                  >
                    {hubItems.map((item) => (
                      <button
                        key={item.path}
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          navigate(item.path);
                          setHubOpen(false);
                        }}
                        className={`w-full text-left px-3 py-2 rounded-xl transition-colors cursor-pointer ${
                          isActive(item.path)
                            ? 'bg-violet-600/20 text-violet-700 dark:text-white border border-violet-400/45'
                            : 'hover:bg-light-surface-container dark:hover:bg-white/[0.06] text-light-on-surface dark:text-slate-100'
                        }`}
                      >
                        <p className="text-xs font-semibold truncate">{item.label}</p>
                        <p className="text-[11px] text-light-on-surface-variant dark:text-[#A99ED0] truncate">{item.desc}</p>
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </nav>

          {/* Right Controls (all wired to real actions) */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen((v) => !v)}
              aria-label="Toggle quick search"
              className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-light-surface-container dark:bg-white/[0.06] border border-light-outline-variant dark:border-violet-400/25 text-light-on-surface dark:text-slate-200 hover:border-fuchsia-400 transition-colors cursor-pointer"
            >
              <Search className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => navigate('/pricing')}
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold text-white premium-btn hover:scale-[1.03] active:scale-[0.98] transition-transform cursor-pointer whitespace-nowrap shrink-0"
            >
              <Crown className="w-3.5 h-3.5 text-amber-200" aria-hidden="true" />
              <span>Premium · ₹9/day</span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-light-surface-container dark:bg-white/[0.06] border border-light-outline-variant dark:border-violet-400/25 text-light-on-surface dark:text-slate-200 hover:border-cyan-400 transition-colors cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {user ? (
              <button
                type="button"
                onClick={() => navigate('/profile')}
                aria-label="Open student profile"
                title={`${profile?.displayName || user.displayName || 'Student'} — Profile`}
                className="w-9 h-9 rounded-full bg-gradient-to-br from-fuchsia-500 via-violet-600 to-cyan-400 p-[2px] cursor-pointer hover:scale-105 transition-transform shadow-[0_0_18px_-4px_rgba(192,132,252,0.8)] shrink-0"
              >
                <span className="w-full h-full rounded-full bg-[#160D38] text-white inline-flex items-center justify-center text-xs font-bold">
                  {initials}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => navigate('/login')}
                className="hidden sm:inline-flex items-center px-3.5 py-1.5 rounded-full bg-light-surface-container dark:bg-white/[0.08] border border-light-outline-variant dark:border-violet-400/35 text-xs font-semibold text-light-on-surface dark:text-white hover:border-fuchsia-400 cursor-pointer whitespace-nowrap shrink-0"
              >
                Sign in
              </button>
            )}

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              aria-expanded={mobileOpen}
              className="md:hidden inline-flex items-center justify-center w-9 h-9 rounded-lg border border-light-outline-variant dark:border-violet-400/30 bg-light-surface-container dark:bg-white/[0.06] text-light-on-surface dark:text-white cursor-pointer"
            >
              {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Expandable Search Bar */}
        <AnimatePresence>
          {searchOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.16 }}
              className="overflow-hidden border-t border-light-outline-variant dark:border-violet-400/20 bg-white dark:bg-[#0F0827]"
            >
              <form onSubmit={handleSearch} className="max-w-3xl mx-auto px-4 py-3 flex items-center gap-2">
                <Search className="w-4 h-4 text-fuchsia-400 shrink-0" />
                <input
                  type="text"
                  autoFocus
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search full-length courses, skills, or career roles..."
                  className="flex-1 bg-transparent text-sm text-light-on-surface dark:text-white placeholder:text-slate-400 focus:outline-none"
                />
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg text-xs font-semibold text-white explore-cta cursor-pointer whitespace-nowrap"
                >
                  Search
                </button>
              </form>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Mobile Drawer Menu */}
        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.18 }}
              className="md:hidden overflow-hidden border-t border-light-outline-variant dark:border-violet-400/20 bg-white dark:bg-[#0E0724] px-4 py-3 shadow-2xl"
            >
              <nav aria-label="Mobile Navigation" className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {mobileNav.map((item) => {
                  const Icon = item.icon;
                  const active = isActive(item.path);
                  return (
                    <button
                      key={`${item.path}-${item.label}`}
                      type="button"
                      onClick={() => {
                        navigate(item.path);
                        setMobileOpen(false);
                      }}
                      className={`px-3 py-2 rounded-xl text-left text-xs font-medium flex items-center gap-2 transition-colors ${
                        active
                          ? 'sidebar-active-glow text-white'
                          : 'text-light-on-surface dark:text-[#D5CEEE] hover:bg-light-surface-container dark:hover:bg-white/[0.08]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </nav>
              <div className="mt-3 pt-3 border-t border-light-outline-variant dark:border-white/10 flex items-center justify-between text-xs">
                <div className="flex items-center gap-3 text-light-on-surface-variant dark:text-[#B7AED8]">
                  <button type="button" onClick={() => { navigate('/pricing'); setMobileOpen(false); }}>Pricing</button>
                  <button type="button" onClick={() => { navigate('/about'); setMobileOpen(false); }}>About</button>
                  <button type="button" onClick={() => { navigate('/contact'); setMobileOpen(false); }}>Contact</button>
                </div>
                {user ? (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      void logout();
                    }}
                    className="inline-flex items-center gap-1 text-rose-400 font-medium"
                  >
                    <LogOut className="w-3.5 h-3.5" /> Sign out
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      navigate('/login');
                    }}
                    className="px-3.5 py-1.5 rounded-lg explore-cta text-white font-semibold"
                  >
                    Sign in
                  </button>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Main Body Shell: Persistent Neon Sidebar + Content Area */}
      <div className="flex-1 max-w-[1600px] w-full mx-auto flex">
        {/* Left Neon Glass Sidebar (Visible on md+ preview & desktop viewports) */}
        <aside className="no-print hidden md:flex md:flex-col md:w-[204px] lg:w-[236px] shrink-0 border-r border-light-outline-variant dark:border-violet-400/20 bg-white/80 dark:bg-[#0A061C]/82 backdrop-blur-xl sticky top-16 h-[calc(100vh-4rem)] overflow-y-auto relative">
          <div className="p-4 flex flex-col gap-5 flex-1 relative z-10">
            {/* Student Greeting Card */}
            <button
              type="button"
              onClick={() => navigate(user ? '/profile' : '/login')}
              className="flex items-center gap-3 p-2.5 rounded-2xl border border-light-outline-variant dark:border-violet-400/25 bg-light-surface-container/60 dark:bg-[#140D33]/85 hover:border-fuchsia-400/60 transition-colors text-left cursor-pointer"
            >
              <span className="w-11 h-11 rounded-full bg-gradient-to-tr from-fuchsia-500 via-violet-500 to-cyan-400 p-[2px] shrink-0 shadow-[0_0_20px_-4px_rgba(192,132,252,0.75)]">
                <span className="w-full h-full rounded-full bg-[#150E36] text-white inline-flex items-center justify-center font-display text-sm font-bold">
                  {initials}
                </span>
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-bold text-light-on-surface dark:text-white truncate">
                  {user ? `Hi, ${firstName}` : 'Welcome'}
                </span>
                <span className="block text-[11px] text-light-on-surface-variant dark:text-[#AFA4D6] truncate">
                  {user ? displaySubtitle : 'Sign in to sync'}
                </span>
              </span>
            </button>

            {/* Primary Sidebar Links */}
            <nav aria-label="Workspace Navigation" className="space-y-1">
              {sidebarNav.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.path);
                return (
                  <button
                    key={item.path}
                    type="button"
                    onClick={() => navigate(item.path)}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all cursor-pointer whitespace-nowrap ${
                      active
                        ? 'sidebar-active-glow text-white'
                        : 'text-light-on-surface-variant dark:text-[#CFC8EB] hover:bg-light-surface-container dark:hover:bg-white/[0.06] hover:text-light-on-surface dark:hover:text-white'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </nav>

            {/* Quick Actions */}
            <div className="pt-2 border-t border-light-outline-variant dark:border-violet-400/15 space-y-2">
              <p className="px-2 text-xs font-semibold text-light-on-surface-variant dark:text-[#A99ED0]">
                Quick Actions
              </p>
              <div className="space-y-2">
                {quickActions.map((act) => {
                  const Icon = act.icon;
                  return (
                    <button
                      key={act.path}
                      type="button"
                      onClick={() => navigate(act.path)}
                      className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                        act.highlight
                          ? 'border border-fuchsia-400/60 bg-violet-600/20 text-violet-800 dark:text-white hover:bg-violet-600/30 shadow-[0_0_20px_-8px_rgba(217,70,239,0.75)]'
                          : 'border border-light-outline-variant dark:border-violet-400/20 bg-light-surface-container/60 dark:bg-[#130C30]/80 text-light-on-surface dark:text-[#DDD6F7] hover:border-violet-400/60'
                      }`}
                    >
                      <Icon
                        className={`w-4 h-4 shrink-0 ${act.highlight ? 'text-fuchsia-500 dark:text-fuchsia-300' : 'text-violet-500 dark:text-violet-300'}`}
                        aria-hidden="true"
                      />
                      <span className="truncate">{act.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {user && (
              <button
                type="button"
                onClick={() => void logout()}
                className="mt-auto w-full flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-xs font-medium text-light-on-surface-variant dark:text-[#A99ED0] hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5 shrink-0" />
                <span>Sign out</span>
              </button>
            )}
          </div>

          {/* Subtle Neon Aurora Wave at Bottom of Sidebar */}
          <div
            aria-hidden="true"
            className="pointer-events-none hidden dark:block h-24 w-full aurora-wave-bottom opacity-80 -mt-12"
          />
        </aside>

        {/* Main Content + Footer */}
        <div className="flex-1 min-w-0 flex flex-col">
          <main className="flex-1 w-full max-w-[1260px] mx-auto px-4 sm:px-6 lg:px-7 py-6">
            <div className="no-print mb-4 flex items-center">
              <button
                type="button"
                onClick={goBack}
                aria-label="Go back to previous page"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border border-light-outline-variant dark:border-violet-400/30 bg-white/80 dark:bg-[#140D33]/85 text-light-on-surface dark:text-[#EDE9FE] hover:border-violet-400 transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Back</span>
              </button>
            </div>
            {children}
          </main>

          {/* Footer */}
          <footer className="no-print border-t border-light-outline-variant dark:border-violet-400/18 bg-white/80 dark:bg-[#060312]/90">
            <div className="max-w-[1260px] mx-auto px-4 sm:px-6 lg:px-7 py-7 space-y-5">
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                <DeveloperCard compact />
                <div className="text-xs text-light-on-surface-variant dark:text-[#A99ED0] lg:text-right">
                  <p className="font-semibold text-light-on-surface dark:text-white">
                    DEVLEARN · Learn. Practise. Prove. Get Certified.
                  </p>
                  <p className="mt-0.5">© {new Date().getFullYear()} SharifShaik · Protected Platform</p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-3 border-t border-light-outline-variant dark:border-white/[0.08] text-xs font-medium text-light-on-surface-variant dark:text-[#A99ED0]">
                <button type="button" onClick={() => navigate('/careers')} className="hover:text-violet-500 dark:hover:text-white cursor-pointer">
                  Careers
                </button>
                <button type="button" onClick={() => navigate('/engineering')} className="hover:text-violet-500 dark:hover:text-white cursor-pointer">
                  Engineering Hub
                </button>
                <button type="button" onClick={() => navigate('/industries')} className="hover:text-violet-500 dark:hover:text-white cursor-pointer">
                  Industries
                </button>
                <button type="button" onClick={() => navigate('/govt-jobs')} className="hover:text-violet-500 dark:hover:text-white cursor-pointer">
                  Govt Jobs
                </button>
                <button type="button" onClick={() => navigate('/skills')} className="hover:text-violet-500 dark:hover:text-white cursor-pointer">
                  Skills
                </button>
                <button type="button" onClick={() => navigate('/trending')} className="hover:text-violet-500 dark:hover:text-white cursor-pointer">
                  Salaries
                </button>
                <button type="button" onClick={() => navigate('/interviews')} className="hover:text-violet-500 dark:hover:text-white cursor-pointer">
                  Interviews
                </button>
                <button type="button" onClick={() => navigate('/pricing')} className="hover:text-fuchsia-400 cursor-pointer">
                  Premium (₹9/day)
                </button>
                <button type="button" onClick={() => navigate('/about')} className="hover:text-violet-500 dark:hover:text-white cursor-pointer">
                  About
                </button>
                <button type="button" onClick={() => navigate('/contact')} className="hover:text-violet-500 dark:hover:text-white cursor-pointer">
                  Contact
                </button>
                <button type="button" onClick={() => navigate('/verify-certificate')} className="hover:text-violet-500 dark:hover:text-white cursor-pointer">
                  Verify Certificate
                </button>
                <button
                  type="button"
                  onClick={() => window.dispatchEvent(new Event('devlearn:replay-intro'))}
                  className="text-amber-500 dark:text-amber-300 hover:underline cursor-pointer"
                >
                  Replay Intro
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/admin')}
                  className="text-violet-600 dark:text-fuchsia-300 hover:underline cursor-pointer"
                >
                  Admin
                </button>
              </div>
            </div>
          </footer>
        </div>
      </div>

      {/* Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.96 }}
            role="status"
            aria-live="polite"
            className={`no-print fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl text-xs font-semibold border shadow-2xl ${
              toast.type === 'success'
                ? 'bg-emerald-950/95 border-emerald-400/50 text-emerald-200'
                : toast.type === 'error'
                ? 'bg-rose-950/95 border-rose-400/50 text-rose-200'
                : 'bg-[#170E3A]/95 border-fuchsia-400/50 text-slate-100'
            }`}
          >
            {toast.message}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
