import React, { useState, useRef, useEffect } from 'react';
import { Monitor, Moon, Sun } from 'lucide-react';
import { useApp } from '../context/AppContext';

export function ThemeSwitcher({ compact = true }: { compact?: boolean }) {
  const { themePreference, theme, setThemePreference } = useApp();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  const options: Array<{ id: 'dark' | 'light' | 'system'; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'dark', label: 'Dark Mode', icon: Moon },
    { id: 'light', label: 'Light Mode', icon: Sun },
    { id: 'system', label: 'System', icon: Monitor },
  ];

  if (!compact) {
    return (
      <div className="inline-flex flex-wrap gap-2" role="radiogroup" aria-label="Theme preference">
        {options.map((opt) => {
          const Icon = opt.icon;
          const active = themePreference === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => setThemePreference(opt.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold border inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                active
                  ? 'bg-indigo-600 text-white border-indigo-600 dark:bg-violet-600 dark:border-violet-500'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-indigo-400 dark:bg-white/[0.06] dark:text-slate-200 dark:border-white/15'
              }`}
            >
              <Icon className="w-3.5 h-3.5" aria-hidden="true" />
              {opt.label}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Choose theme (Dark, Light, or System)"
        aria-expanded={open}
        className="inline-flex items-center gap-1.5 h-9 px-2.5 rounded-full bg-slate-100 hover:bg-slate-200/80 dark:bg-white/[0.07] dark:hover:bg-white/[0.12] border border-slate-200 dark:border-violet-400/30 text-slate-800 dark:text-white text-xs font-semibold cursor-pointer transition-colors"
      >
        {theme === 'dark' ? (
          <Moon className="w-3.5 h-3.5 text-violet-300" aria-hidden="true" />
        ) : (
          <Sun className="w-3.5 h-3.5 text-amber-500" aria-hidden="true" />
        )}
        <span className="hidden xl:inline capitalize">{themePreference}</span>
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 mt-2 w-40 rounded-xl border border-slate-200 dark:border-violet-400/30 bg-white dark:bg-[#140D33] shadow-xl py-1.5 z-50"
        >
          {options.map((opt) => {
            const Icon = opt.icon;
            const active = themePreference === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                role="menuitem"
                onClick={() => {
                  setThemePreference(opt.id);
                  setOpen(false);
                }}
                className={`w-full px-3 py-2 text-left text-xs font-semibold flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                  active
                    ? 'bg-indigo-50 text-indigo-700 dark:bg-violet-600/25 dark:text-white'
                    : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-white/[0.06]'
                }`}
              >
                <span className="inline-flex items-center gap-2">
                  <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                  {opt.label}
                </span>
                {active && <span className="w-1.5 h-1.5 rounded-full bg-indigo-600 dark:bg-cyan-300" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
