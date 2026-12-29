import React from 'react';

interface NexoraLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
  className?: string;
}

export function NexoraLogo({ size = 'md', showTagline = false, className = '' }: NexoraLogoProps) {
  const iconSize = size === 'sm' ? 'w-7 h-7' : size === 'lg' ? 'w-10 h-10' : 'w-8 h-8';
  const textSize = size === 'sm' ? 'text-base' : size === 'lg' ? 'text-2xl' : 'text-xl';

  return (
    <span className={`inline-flex items-center gap-2.5 shrink-0 ${className}`}>
      <span
        className={`${iconSize} rounded-xl inline-flex items-center justify-center shrink-0 shadow-[0_6px_20px_-6px_rgba(79,70,229,0.65)]`}
        aria-hidden="true"
      >
        <svg viewBox="0 0 64 64" fill="none" className="w-full h-full">
          <defs>
            <linearGradient id="nxLogoMark" x1="6" y1="6" x2="58" y2="58" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#4F46E5" />
              <stop offset="55%" stopColor="#7C3AED" />
              <stop offset="100%" stopColor="#06B6D4" />
            </linearGradient>
          </defs>
          <rect width="64" height="64" rx="16" fill="url(#nxLogoMark)" />
          <path
            d="M17 47V18.5C17 16.9 18.9 16.1 20.1 17.2L43.5 39.2V17"
            stroke="#FFFFFF"
            strokeWidth="6.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M40.5 17H47V23.5"
            stroke="#A5F3FC"
            strokeWidth="4.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="17" cy="47" r="3" fill="#FFFFFF" />
        </svg>
      </span>
      <span className="flex flex-col leading-none text-left">
        <span
          className={`font-headline ${textSize} font-extrabold tracking-[0.06em] text-slate-900 dark:text-white`}
        >
          NEX<span className="nexora-wordmark-accent">ORA</span>
        </span>
        {showTagline && (
          <span className="text-[9px] font-semibold tracking-[0.14em] uppercase text-slate-500 dark:text-slate-400 mt-1">
            The Next Step Starts Here.
          </span>
        )}
      </span>
    </span>
  );
}
