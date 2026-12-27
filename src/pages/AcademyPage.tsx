import React, { useEffect, useMemo, useState } from 'react';
import { Bookmark, CheckCircle2, ExternalLink, Play, Search } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { YouTubePlayerModal, type PlayableVideo } from '../components/YouTubePlayerModal';
import type { DifficultyLevel, VideoLanguage, YouTubeVideoItem } from '../types';

function formatCompactCount(n?: number): string {
  if (!n || n <= 0) return '';
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  return String(n);
}

export function AcademyPage({ queryString }: { queryString?: string }) {
  const {
    careers,
    profile,
    preferredLanguage,
    setPreferredLanguage,
    savedVideos,
    saveVideo,
    toggleVideoCompleted,
    curatedVideos,
  } = useApp();

  const initialParams = useMemo(() => new URLSearchParams(queryString || ''), [queryString]);
  const defaultCareerId =
    initialParams.get('career') || profile?.selectedCareers?.[0] || careers[0]?.id || 'ai-engineer';
  const [careerId, setCareerId] = useState(defaultCareerId);
  const [skillId, setSkillId] = useState(initialParams.get('skill') || '');
  const [level, setLevel] = useState<DifficultyLevel>('Beginner');
  const [language, setLanguage] = useState<VideoLanguage>(() => {
    const paramLang = initialParams.get('lang');
    if (paramLang === 'English' || paramLang === 'Hindi' || paramLang === 'Telugu') return paramLang;
    return profile?.preferredVideoLanguage || preferredLanguage;
  });
  const [customQuery, setCustomQuery] = useState(initialParams.get('q') || '');

  const [videos, setVideos] = useState<YouTubeVideoItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [apiInfo, setApiInfo] = useState<{
    configured: boolean;
    message?: string;
    error?: string;
    cached?: boolean;
    aiRanked?: boolean;
    query?: string;
    nextPageToken?: string | null;
    youtubeSearchUrl?: string;
  } | null>(null);
  const [activeVideo, setActiveVideo] = useState<PlayableVideo | null>(null);

  const selectedCareer = careers.find((c) => c.id === careerId) || careers[0];
  const selectedSkill = selectedCareer?.roadmap.find((s) => s.id === skillId) || selectedCareer?.roadmap[0];

  useEffect(() => {
    if (selectedCareer && !selectedCareer.roadmap.some((s) => s.id === skillId)) {
      setSkillId(selectedCareer.roadmap[0]?.id || '');
    }
  }, [careerId, selectedCareer, skillId]);

  const runSearch = async (pageToken = '') => {
    if (!selectedCareer) return;
    setLoading(true);
    const params = new URLSearchParams({
      career: selectedCareer.title,
      careerId: selectedCareer.id,
      skill: selectedSkill?.title || '',
      skillId: selectedSkill?.id || '',
      language,
      level,
      q: customQuery.trim() || selectedSkill?.youtubeQuery || `${selectedCareer.title} tutorial`,
    });
    if (pageToken) params.set('pageToken', pageToken);

    try {
      const resp = await fetch(`/api/youtube/search?${params.toString()}`);
      const data = await resp.json();
      if (pageToken) {
        setVideos((prev) => [...prev, ...(Array.isArray(data.videos) ? data.videos : [])]);
      } else {
        setVideos(Array.isArray(data.videos) ? data.videos : []);
      }
      setApiInfo({
        configured: Boolean(data.configured),
        message: data.message,
        error: data.error,
        cached: Boolean(data.cached),
        aiRanked: Boolean(data.aiRanked),
        query: data.query,
        nextPageToken: data.nextPageToken || null,
        youtubeSearchUrl: data.youtubeSearchUrl,
      });
    } catch {
      setApiInfo({
        configured: false,
        error: 'Unable to reach video search endpoint. Please try again.',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    runSearch();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [careerId, skillId, language, level]);

  const approvedFallbacks = curatedVideos.filter(
    (v) =>
      v.status === 'approved' &&
      v.language === language &&
      (!selectedSkill || v.skillId === selectedSkill.id || v.careerId === selectedCareer?.id)
  );

  const savedMap = new Map(savedVideos.map((v) => [v.videoId, v]));

  return (
    <div className="max-w-[1200px] mx-auto px-6 py-12">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-light-on-surface dark:text-dark-on-surface">
            YouTube Learning Academy
          </h1>
          <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-2 max-w-2xl">
            Full-length course videos (&gt;20 min, Shorts excluded) strictly matched to your target role, skill, and language — ranked by high views, high likes, and relevance.
          </p>
          {profile?.selectedCareers?.length ? (
            <p className="text-xs text-light-secondary dark:text-dark-secondary mt-1">
              Personalized to your saved goal: {careers.find((c) => c.id === careerId)?.title || selectedCareer?.title} ({language})
            </p>
          ) : null}
        </div>
        <div className="flex items-center gap-1 p-1 bg-light-surface-container dark:bg-dark-surface-container rounded-lg">
          {(['English', 'Hindi', 'Telugu'] as VideoLanguage[]).map((lang) => (
            <button
              key={lang}
              type="button"
              onClick={() => {
                setLanguage(lang);
                setPreferredLanguage(lang);
              }}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer transition-colors ${
                language === lang
                  ? 'bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface shadow-sm'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
              }`}
            >
              {lang}
            </button>
          ))}
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="p-5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant mb-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
          <label className="block">
            <span className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1.5 block">Career Role</span>
            <select
              value={careerId}
              onChange={(e) => {
                setCareerId(e.target.value);
                setCustomQuery('');
              }}
              className="w-full px-3 py-2 text-sm bg-[#F4F0FF] dark:bg-[#170F38] border border-light-outline-variant dark:border-dark-outline-variant rounded-lg"
            >
              {careers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1.5 block">Roadmap Skill</span>
            <select
              value={skillId}
              onChange={(e) => {
                setSkillId(e.target.value);
                setCustomQuery('');
              }}
              className="w-full px-3 py-2 text-sm bg-[#F4F0FF] dark:bg-[#170F38] border border-light-outline-variant dark:border-dark-outline-variant rounded-lg"
            >
              {selectedCareer?.roadmap.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1.5 block">Difficulty Level</span>
            <select
              value={level}
              onChange={(e) => setLevel(e.target.value as DifficultyLevel)}
              className="w-full px-3 py-2 text-sm bg-[#F4F0FF] dark:bg-[#170F38] border border-light-outline-variant dark:border-dark-outline-variant rounded-lg"
            >
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>
          </label>
          <div className="block">
            <span className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1.5 block">Custom Topic Search</span>
            <div className="flex gap-2">
              <input
                type="text"
                value={customQuery}
                onChange={(e) => setCustomQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') runSearch();
                }}
                placeholder="e.g., SQL Joins, NumPy"
                className="flex-1 min-w-0 px-3 py-2 text-sm bg-[#F4F0FF] dark:bg-[#170F38] border border-light-outline-variant dark:border-dark-outline-variant rounded-lg"
              />
              <button
                type="button"
                onClick={() => runSearch()}
                className="px-3 py-2 bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container hover:opacity-90 rounded-lg cursor-pointer shrink-0"
                aria-label="Search YouTube tutorials"
              >
                <Search className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
        {apiInfo?.query && (
          <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Query: <span className="font-mono text-light-on-surface-variant dark:text-dark-on-surface-variant">{apiInfo.query}</span>
            {apiInfo.cached ? ' · Served from cache' : ''}
            {apiInfo.aiRanked ? ' · Ranked by Gemini metadata analysis' : ''}
          </p>
        )}
      </div>

      {/* Admin-curated verified videos */}
      {approvedFallbacks.length > 0 && (
        <section className="mb-10">
          <h2 className="font-display text-lg font-semibold mb-4">Admin-Verified Tutorials ({language})</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {approvedFallbacks.map((cv) => (
              <div key={cv.videoId} className="p-5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col">
                <p className="text-xs text-emerald-700 dark:text-emerald-400 mb-1">
                  Admin verified · {cv.language} · {cv.level}
                </p>
                <h3 className="font-semibold text-sm text-light-on-surface dark:text-dark-on-surface mb-1 line-clamp-2">{cv.title}</h3>
                <p className="text-xs text-slate-500 mb-4">{cv.channelTitle}</p>
                <div className="mt-auto flex items-center gap-4 text-xs">
                  <button
                    type="button"
                    onClick={() => setActiveVideo(cv)}
                    className="inline-flex items-center gap-1 font-medium text-light-secondary dark:text-dark-secondary hover:underline cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5" /> Watch here
                  </button>
                  <a
                    href={cv.videoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-slate-500 hover:text-slate-900 dark:hover:text-white"
                  >
                    YouTube <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Results */}
      {loading && videos.length === 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="h-64 rounded-xl bg-light-surface-container dark:bg-dark-surface-container/60 animate-pulse" />
          ))}
        </div>
      ) : videos.length > 0 ? (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {videos.map((video) => {
              const saved = savedMap.get(video.videoId);
              const isCompleted = saved?.aiReason === 'completed';
              return (
                <article
                  key={video.videoId}
                  className="rounded-xl overflow-hidden bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col"
                >
                  <button
                    type="button"
                    onClick={() => setActiveVideo(video)}
                    className="relative group w-full aspect-video bg-slate-100 dark:bg-slate-900 overflow-hidden cursor-pointer"
                    aria-label={`Play ${video.title}`}
                  >
                    {video.thumbnailUrl && (
                      <img
                        src={video.thumbnailUrl}
                        alt={video.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    )}
                    <div className="absolute inset-0 bg-black/25 group-hover:bg-black/40 transition-colors flex items-center justify-center">
                      <span className="w-11 h-11 rounded-full bg-white/95 text-slate-900 flex items-center justify-center">
                        <Play className="w-4 h-4 ml-0.5" />
                      </span>
                    </div>
                  </button>
                  <div className="p-4 flex-1 flex flex-col">
                    <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1.5">
                      {video.language}
                      {video.language === 'Unverified' ? ' (check captions)' : ''} · {video.level}
                      {video.duration ? ` · ${video.duration}` : ''}
                    </p>
                    <h3 className="font-semibold text-sm text-light-on-surface dark:text-dark-on-surface line-clamp-2 mb-1">
                      {video.title}
                    </h3>
                    <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1.5">
                      {video.channelTitle}
                      {video.publishedAt ? ` · ${video.publishedAt.slice(0, 10)}` : ''}
                    </p>
                    {(video.viewCount || video.likeCount) ? (
                      <p className="text-[11px] font-mono text-light-on-surface-variant dark:text-dark-on-surface-variant mb-2 tabular-nums">
                        {video.viewCount ? `${formatCompactCount(video.viewCount)} views` : ''}
                        {video.viewCount && video.likeCount ? ' · ' : ''}
                        {video.likeCount ? `${formatCompactCount(video.likeCount)} likes` : ''}
                      </p>
                    ) : null}
                    {video.aiReason && video.aiRankScore !== undefined && (
                      <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant mb-3">
                        Relevance note: {video.aiReason}
                      </p>
                    )}
                    <div className="mt-auto pt-3 border-t border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => setActiveVideo(video)}
                          className="font-medium text-light-secondary dark:text-dark-secondary hover:underline cursor-pointer"
                        >
                          Watch
                        </button>
                        <a
                          href={video.videoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-slate-500 hover:text-slate-900 dark:hover:text-white inline-flex items-center gap-0.5"
                        >
                          YouTube <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                      <div className="flex items-center gap-2">
                        {saved && (
                          <button
                            type="button"
                            onClick={() => toggleVideoCompleted(video.videoId, !isCompleted)}
                            className={`inline-flex items-center gap-1 cursor-pointer ${
                              isCompleted ? 'text-emerald-600 dark:text-emerald-400 font-medium' : 'text-slate-500 hover:text-slate-900'
                            }`}
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            {isCompleted ? 'Done' : 'Complete'}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => saveVideo(video)}
                          className="inline-flex items-center gap-1 text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-slate-900 dark:hover:text-white cursor-pointer"
                        >
                          <Bookmark className="w-3.5 h-3.5" /> {saved ? 'Saved' : 'Save'}
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
          {apiInfo?.nextPageToken && (
            <div className="mt-8 text-center">
              <button
                type="button"
                disabled={loading}
                onClick={() => runSearch(apiInfo.nextPageToken || '')}
                className="px-5 py-2 text-sm font-medium border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low rounded-lg hover:border-slate-400 cursor-pointer disabled:opacity-50"
              >
                {loading ? 'Loading more...' : 'Load more results'}
              </button>
            </div>
          )}
        </>
      ) : (
        <div className="p-8 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant max-w-2xl">
          <h2 className="font-display text-lg font-semibold mb-2">
            {apiInfo?.configured ? 'No tutorials matched this query' : 'YouTube Data API v3 awaiting configuration'}
          </h2>
          <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed mb-4">
            {apiInfo?.error ||
              apiInfo?.message ||
              'Configure YOUTUBE_API_KEY in Settings > Secrets to enable live tutorial search with quota caching and Gemini ranking.'}
          </p>
          {apiInfo?.youtubeSearchUrl && (
            <a
              href={apiInfo.youtubeSearchUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container hover:opacity-90 rounded-lg"
            >
              Search "{apiInfo.query}" on YouTube <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>
      )}

      {/* YouTube IFrame Player API Modal */}
      <YouTubePlayerModal
        video={activeVideo}
        onClose={() => setActiveVideo(null)}
        isCompleted={activeVideo ? savedMap.get(activeVideo.videoId)?.aiReason === 'completed' : false}
        onToggleComplete={
          activeVideo && savedMap.has(activeVideo.videoId)
            ? () =>
                toggleVideoCompleted(
                  activeVideo.videoId,
                  savedMap.get(activeVideo.videoId)?.aiReason !== 'completed'
                )
            : undefined
        }
        onVideoEnded={() => {
          if (activeVideo && savedMap.has(activeVideo.videoId)) {
            const alreadyDone = savedMap.get(activeVideo.videoId)?.aiReason === 'completed';
            if (!alreadyDone) {
              void toggleVideoCompleted(activeVideo.videoId, true);
            }
          }
        }}
      />
    </div>
  );
}
