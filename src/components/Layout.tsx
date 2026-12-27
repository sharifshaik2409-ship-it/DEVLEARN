import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, Code2, Crown, LogOut, Menu, Moon, Search, Sun, X } from 'lucide-react';
import { useApp } from '../context/AppContext';

const STANDALONE_ROUTES = ['/login', '/register'];

export function Layout({ children }: { children: React.ReactNode }) {
  const { route, navigate, theme, toggleTheme, user, profile, isAdmin, logout, toast } = useApp();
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

  const hubItems = [
    { label: 'Engineering Branches', path: '/engineering', desc: 'CSE, IT, ME, CE, EE & ECE' },
    { label: 'Explore Careers', path: '/careers', desc: 'All 44 tech & core roles' },
    { label: 'Industry Explorer', path: '/industries', desc: '14 sectors & 27 recruiters' },
    { label: 'Trending Careers', path: '/trending', desc: 'Indicative India salary ranges' },
    { label: 'Government Jobs', path: '/govt-jobs', desc: 'PSUs, ESE, ISRO, DRDO & more' },
    { label: 'Skills Explorer', path: '/skills', desc: 'Tools, docs & 3-language videos' },
  ];

  const isHubActive = ['/engineering', '/industries', '/trending', '/govt-jobs', '/skills'].some(
    (p) => rawPath === p || rawPath.startsWith(`${p}/`)
  );

  const headerNav = [
    { label: 'Home', path: '/' },
    { label: 'Careers', path: '/careers' },
    { label: 'Languages', path: '/languages' },
    { label: 'Roadmaps', path: '/roadmaps' },
    { label: 'Learn', path: '/academy' },
    { label: 'Resumes', path: '/resumes' },
    { label: 'AI Assistant', path: '/assistant' },
  ];

  const mobileNav = [
    ...headerNav,
    { label: 'Engineering Branches', path: '/engineering' },
    { label: 'Industries', path: '/industries' },
    { label: 'Govt Jobs', path: '/govt-jobs' },
    { label: 'Skills Explorer', path: '/skills' },
    { label: 'Trending Salaries', path: '/trending' },
    { label: 'Interviews', path: '/interviews' },
    { label: 'Resume Builder', path: '/resume-builder' },
    { label: 'Compare', path: '/compare' },
    { label: 'Dashboard', path: '/dashboard' },
    { label: 'Progress', path: '/progress' },
    { label: 'Saved', path: '/saved' },
    { label: 'Profile', path: '/profile' },
    ...(isAdmin ? [{ label: 'Admin', path: '/admin' }] : []),
  ];

  const initials = (profile?.displayName || user?.displayName || 'DP')
    .split(/\s+/)
    .map((p) => p.charAt(0).toUpperCase())
    .slice(0, 2)
    .join('');

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    if (!q) {
      navigate('/careers');
    } else {
      navigate(`/academy?q=${encodeURIComponent(q)}`);
    }
    setQuery('');
    setSearchOpen(false);
  };

  if (isStandalone) {
    return (
      <div className="min-h-screen flex flex-col bg-light-background text-light-on-background dark:bg-dark-background dark:text-dark-on-background">
        <header className="h-16 border-b border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest/90 dark:bg-[#0B0E20]/90 backdrop-blur-md">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-full flex items-center justify-between">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="flex items-center gap-2.5 shrink-0 cursor-pointer"
            >
              <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-400 to-violet-600 text-white inline-flex items-center justify-center shadow-[0_0_18px_rgba(34,211,238,0.4)]">
                <Code2 className="w-4 h-4" aria-hidden="true" />
              </span>
              <span className="font-headline text-lg font-bold tracking-tight text-light-on-surface dark:text-white">
                DEVPATH
              </span>
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-light-surface-container-low dark:bg-white/5 border border-light-outline-variant dark:border-white/15 text-light-on-surface dark:text-white cursor-pointer"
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
      {/* Sticky DEVPATH Motion Header (mirrors attached image_ae18040f.png) */}
      <header className="no-print sticky top-0 z-40 border-b border-light-outline-variant dark:border-white/[0.08] bg-light-surface-container-lowest/90 dark:bg-[#090C1E]/85 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          {/* Logo */}
          <button
            type="button"
            onClick={() => navigate('/')}
            className="flex items-center gap-2.5 shrink-0 cursor-pointer group"
          >
            <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-400 via-sky-500 to-violet-600 text-white inline-flex items-center justify-center shadow-[0_0_20px_-4px_rgba(34,211,238,0.65)] group-hover:scale-105 transition-transform">
              <Code2 className="w-4 h-4" aria-hidden="true" />
            </span>
            <span className="font-headline text-lg font-bold tracking-tight text-light-on-surface dark:text-white">
              DEVPATH
            </span>
          </button>

          {/* Animated Center Nav */}
          <nav aria-label="Primary Navigation" className="hidden lg:flex items-center gap-1">
            {headerNav.map((item) => {
              const active =
                item.path === '/'
                  ? rawPath === '/'
                  : rawPath === item.path || rawPath.startsWith(`${item.path}/`);
              return (
                <button
                  key={item.path}
                  type="button"
                  onClick={() => navigate(item.path)}
                  aria-current={active ? 'page' : undefined}
                  className={`relative px-3.5 py-1.5 rounded-lg text-sm font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    active
                      ? 'text-white'
                      : 'text-light-on-surface-variant dark:text-slate-300 hover:text-light-on-surface dark:hover:text-white'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="nav-active-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-lg bg-gradient-to-r from-violet-600/90 to-indigo-600/90 border border-violet-300/40 shadow-[0_0_18px_-4px_rgba(139,92,246,0.7)]"
                      aria-hidden="true"
                    />
                  )}
                  <span className="relative z-10">{item.label}</span>
                </button>
              );
            })}

            {/* Compact B.Tech Hub Dropdown */}
            <div ref={hubRef} className="relative">
              <button
                type="button"
                onClick={() => setHubOpen((v) => !v)}
                aria-expanded={hubOpen}
                aria-haspopup="menu"
                className={`relative px-3 py-1.5 rounded-lg text-sm font-medium whitespace-nowrap transition-colors inline-flex items-center gap-1 cursor-pointer ${
                  isHubActive
                    ? 'text-white bg-gradient-to-r from-violet-600/90 to-indigo-600/90 border border-violet-300/40 shadow-[0_0_18px_-4px_rgba(139,92,246,0.7)]'
                    : 'text-light-on-surface-variant dark:text-slate-300 hover:text-light-on-surface dark:hover:text-white'
                }`}
              >
                <span>B.Tech Hub</span>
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
                    className="absolute right-0 mt-2 w-72 rounded-2xl border border-light-outline-variant dark:border-white/15 bg-light-surface-container-lowest dark:bg-[#0E132B] shadow-2xl p-2 z-50"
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
                        className={`w-full text-left px-3 py-2.5 rounded-xl transition-colors cursor-pointer ${
                          rawPath === item.path || rawPath.startsWith(`${item.path}/`)
                            ? 'bg-violet-600/20 text-violet-700 dark:text-white border border-violet-400/40'
                            : 'hover:bg-light-surface-container dark:hover:bg-white/[0.06] text-light-on-surface dark:text-slate-100'
                        }`}
                      >
                        <p className="text-xs font-semibold">{item.label}</p>
                        <p className="text-[11px] text-light-on-surface-variant dark:text-slate-400">{item.desc}</p>
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </nav>

          {/* Right Action Controls */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen((v) => !v)}
              aria-label="Toggle quick search"
              className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-light-surface-container-low dark:bg-white/[0.06] border border-light-outline-variant dark:border-white/15 text-light-on-surface dark:text-slate-200 hover:border-violet-400 transition-colors cursor-pointer"
            >
              <Search className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => navigate('/pricing')}
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold text-white premium-btn hover:scale-[1.03] active:scale-[0.98] transition-transform cursor-pointer"
            >
              <Crown className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
              <span>Premium</span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-light-surface-container-low dark:bg-white/[0.06] border border-light-outline-variant dark:border-white/15 text-light-on-surface dark:text-slate-200 hover:border-cyan-400 transition-colors cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {user ? (
              <button
                type="button"
                onClick={() => navigate('/dashboard')}
                aria-label="Open student dashboard"
                title={`${profile?.displayName || user.displayName || 'Student'} — Dashboard`}
                className="w-9 h-9 rounded-full bg-gradient-to-br from-sky-500 to-violet-600 text-white border border-white/25 inline-flex items-center justify-center text-xs font-bold cursor-pointer hover:scale-105 transition-transform shadow-[0_0_16px_-4px_rgba(99,102,241,0.65)]"
              >
                {initials}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => navigate('/login')}
                className="hidden sm:inline-flex items-center px-3.5 py-1.5 rounded-full bg-light-surface-container-low dark:bg-white/[0.08] border border-light-outline-variant dark:border-white/20 text-xs font-medium text-light-on-surface dark:text-white hover:border-violet-400 cursor-pointer"
              >
                Sign in
              </button>
            )}

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              aria-expanded={mobileOpen}
              className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-lg border border-light-outline-variant dark:border-white/15 bg-light-surface-container-low dark:bg-white/[0.06] text-light-on-surface dark:text-white cursor-pointer"
            >
              {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Animated Quick Search Bar */}
        <AnimatePresence>
          {searchOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.18 }}
              className="overflow-hidden border-t border-light-outline-variant dark:border-white/10 bg-light-surface-container-low dark:bg-[#0B0E20]"
            >
              <form onSubmit={handleSearch} className="max-w-3xl mx-auto px-4 py-3 flex items-center gap-2">
                <Search className="w-4 h-4 text-violet-400 shrink-0" />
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
                  className="px-3.5 py-1.5 rounded-lg text-xs font-semibold text-white explore-cta cursor-pointer"
                >
                  Search
                </button>
              </form>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Animated Mobile Menu */}
        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2 }}
              className="lg:hidden overflow-hidden border-t border-light-outline-variant dark:border-white/10 bg-light-surface-container-low dark:bg-[#0B0E20] px-4 py-3"
            >
              <nav aria-label="Mobile Navigation" className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {mobileNav.map((item) => {
                  const active =
                    item.path === '/'
                      ? rawPath === '/'
                      : rawPath === item.path || rawPath.startsWith(`${item.path}/`);
                  return (
                    <button
                      key={item.path}
                      type="button"
                      onClick={() => {
                        navigate(item.path);
                        setMobileOpen(false);
                      }}
                      className={`px-3 py-2 rounded-lg text-left text-xs font-medium transition-colors ${
                        active
                          ? 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white'
                          : 'text-light-on-surface dark:text-slate-200 hover:bg-light-surface-container-high dark:hover:bg-white/10'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </nav>
              <div className="mt-3 pt-3 border-t border-light-outline-variant dark:border-white/10 flex items-center justify-between text-xs">
                <div className="flex items-center gap-3 text-light-on-surface-variant dark:text-slate-300">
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
                    className="px-3 py-1.5 rounded-lg explore-cta text-white font-medium"
                  >
                    Sign in
                  </button>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {children}
      </main>

      {/* Footer */}
      <footer className="no-print border-t border-light-outline-variant dark:border-white/[0.08] bg-light-surface-container-lowest dark:bg-[#060814]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-7 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-light-on-surface-variant dark:text-slate-400">
            DEVPATH · Learn Smart. Build Skills. Become Job Ready.
          </p>
          <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-light-on-surface-variant dark:text-slate-400">
            <button type="button" onClick={() => navigate('/careers')} className="hover:text-light-on-surface dark:hover:text-white cursor-pointer">
              All 44 Careers
            </button>
            <button type="button" onClick={() => navigate('/engineering')} className="hover:text-light-on-surface dark:hover:text-white cursor-pointer">
              Engineering Branches
            </button>
            <button type="button" onClick={() => navigate('/industries')} className="hover:text-light-on-surface dark:hover:text-white cursor-pointer">
              Industries
            </button>
            <button type="button" onClick={() => navigate('/govt-jobs')} className="hover:text-light-on-surface dark:hover:text-white cursor-pointer">
              Govt Jobs
            </button>
            <button type="button" onClick={() => navigate('/skills')} className="hover:text-light-on-surface dark:hover:text-white cursor-pointer">
              Skills
            </button>
            <button type="button" onClick={() => navigate('/trending')} className="hover:text-light-on-surface dark:hover:text-white cursor-pointer">
              Salaries
            </button>
            <button type="button" onClick={() => navigate('/interviews')} className="hover:text-light-on-surface dark:hover:text-white cursor-pointer">
              Interviews
            </button>
            <button type="button" onClick={() => navigate('/academy')} className="hover:text-light-on-surface dark:hover:text-white cursor-pointer">
              Academy
            </button>
            <button type="button" onClick={() => navigate('/pricing')} className="hover:text-light-on-surface dark:hover:text-white cursor-pointer">
              Pricing
            </button>
            <button type="button" onClick={() => navigate('/about')} className="hover:text-light-on-surface dark:hover:text-white cursor-pointer">
              About
            </button>
            <button type="button" onClick={() => navigate('/contact')} className="hover:text-light-on-surface dark:hover:text-white cursor-pointer">
              Contact
            </button>
            {isAdmin && (
              <button type="button" onClick={() => navigate('/admin')} className="text-violet-400 hover:underline cursor-pointer">
                Admin
              </button>
            )}
          </div>
        </div>
      </footer>

      {/* Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.96 }}
            role="status"
            aria-live="polite"
            className={`no-print fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl text-xs font-semibold border shadow-xl ${
              toast.type === 'success'
                ? 'bg-emerald-950/95 border-emerald-400/50 text-emerald-200'
                : toast.type === 'error'
                ? 'bg-rose-950/95 border-rose-400/50 text-rose-200'
                : 'bg-[#121630]/95 border-violet-400/50 text-slate-100'
            }`}
          >
            {toast.message}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
