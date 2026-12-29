import React, { useEffect, useMemo, useState } from 'react';
import { Play } from 'lucide-react';
import { extractSingleYouTubeVideoId } from '../lib/youtube';

const THUMB_TIERS = ['maxresdefault', 'sddefault', 'hqdefault', 'mqdefault'] as const;
const verifiedTierCache = new Map<string, string>();

const FALLBACK_SVG = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#1e1047"/>
        <stop offset="50%" stop-color="#12092e"/>
        <stop offset="100%" stop-color="#07223a"/>
      </linearGradient>
    </defs>
    <rect width="640" height="360" fill="url(#g)"/>
    <circle cx="320" cy="180" r="46" fill="rgba(168,85,247,0.28)" stroke="rgba(103,232,249,0.7)" stroke-width="3"/>
    <polygon points="308,158 346,180 308,202" fill="#e2e8f0"/>
    <text x="320" y="264" fill="#cbd5e1" font-family="system-ui,sans-serif" font-size="18" font-weight="600" text-anchor="middle">NEXORA Video Lesson</text>
  </svg>`
)}`;

export function YouTubeThumbnail({
  videoId,
  videoUrl,
  initialUrl,
  title,
  onClick,
  duration,
  className = '',
}: {
  videoId?: string;
  videoUrl?: string;
  initialUrl?: string;
  title: string;
  onClick?: () => void;
  duration?: string;
  className?: string;
}) {
  const resolvedId = useMemo(
    () => extractSingleYouTubeVideoId(videoId, videoUrl),
    [videoId, videoUrl]
  );

  const candidates = useMemo(() => {
    const list: string[] = [];
    if (resolvedId && verifiedTierCache.has(resolvedId)) {
      list.push(verifiedTierCache.get(resolvedId)!);
    }
    if (initialUrl && /^https:\/\//i.test(initialUrl) && !list.includes(initialUrl)) {
      list.push(initialUrl);
    }
    if (resolvedId) {
      for (const tier of THUMB_TIERS) {
        const url = `https://i.ytimg.com/vi/${resolvedId}/${tier}.jpg`;
        if (!list.includes(url)) list.push(url);
      }
    }
    list.push(FALLBACK_SVG);
    return list;
  }, [resolvedId, initialUrl]);

  const [tierIdx, setTierIdx] = useState(0);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setTierIdx(0);
    setLoaded(false);
  }, [resolvedId, initialUrl]);

  const currentSrc = candidates[Math.min(tierIdx, candidates.length - 1)];

  const advanceFallback = () => {
    setTierIdx((prev) => (prev + 1 < candidates.length ? prev + 1 : prev));
  };

  const handleLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    // YouTube returns a 120x90 grey placeholder when maxresdefault/sddefault does not exist
    if (currentSrc !== FALLBACK_SVG && img.naturalWidth <= 120 && tierIdx + 1 < candidates.length) {
      advanceFallback();
      return;
    }
    setLoaded(true);
    if (resolvedId && currentSrc !== FALLBACK_SVG) {
      verifiedTierCache.set(resolvedId, currentSrc);
    }
  };

  const content = (
    <div className={`relative w-full aspect-video bg-[#11092B] overflow-hidden ${className}`}>
      {!loaded && (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-br from-violet-950/80 via-[#120A2F] to-cyan-950/70 animate-pulse"
        />
      )}
      <img
        src={currentSrc}
        alt={title}
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        onLoad={handleLoad}
        onError={advanceFallback}
        className={`w-full h-full object-cover transition-opacity duration-300 ${
          loaded ? 'opacity-100' : 'opacity-0'
        }`}
      />
      <div className="absolute inset-0 bg-black/20 group-hover:bg-black/40 transition-colors flex items-center justify-center">
        <span className="w-11 h-11 rounded-full bg-white/95 text-slate-900 flex items-center justify-center shadow-lg transition-transform group-hover:scale-105">
          <Play className="w-4 h-4 ml-0.5 fill-slate-900" />
        </span>
      </div>
      {duration && (
        <span className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded bg-black/80 text-[10px] font-mono font-semibold text-white">
          {duration}
        </span>
      )}
    </div>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="group block w-full text-left cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
        aria-label={`Play ${title}`}
      >
        {content}
      </button>
    );
  }

  return <div className="group block w-full">{content}</div>;
}
