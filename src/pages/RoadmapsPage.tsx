import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Brain,
  CheckCircle2,
  Circle,
  Disc,
  ExternalLink,
  Play,
  Sparkles,
  Video,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { findSkillAcrossCareers } from '../data/careers';
import { YouTubePlayerModal, type PlayableVideo } from '../components/YouTubePlayerModal';
import { YouTubeThumbnail } from '../components/YouTubeThumbnail';
import { LiveRoadmapGraph } from '../components/LiveRoadmapGraph';
import type { VideoLanguage, YouTubeVideoItem } from '../types';

const STAGE_META: Array<{
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  heading: string;
  timeframe: string;
  textClass: string;
  headerGradient: string;
  cardBorder: string;
}> = [
  {
    level: 'Beginner',
    heading: 'Beginner',
    timeframe: '0–3 Months',
    textClass: 'text-emerald-300',
    headerGradient: 'bg-gradient-to-r from-emerald-600/80 to-teal-700/70 border-emerald-400/50 text-white',
    cardBorder: 'border-emerald-400/35 hover:border-emerald-300/60',
  },
  {
    level: 'Intermediate',
    heading: 'Intermediate',
    timeframe: '3–6 Months',
    textClass: 'text-sky-300',
    headerGradient: 'bg-gradient-to-r from-sky-600/85 to-blue-700/75 border-sky-400/50 text-white',
    cardBorder: 'border-sky-400/35 hover:border-sky-300/60',
  },
  {
    level: 'Advanced',
    heading: 'Advanced',
    timeframe: '6–12 Months',
    textClass: 'text-violet-300',
    headerGradient: 'bg-gradient-to-r from-violet-600/85 to-indigo-700/75 border-violet-400/50 text-white',
    cardBorder: 'border-violet-400/35 hover:border-violet-300/60',
  },
];

export function RoadmapsPage() {
  const {
    careers,
    navigate,
    progressMap,
    setSkillProgress,
    profile,
    user,
    preferredLanguage,
    curatedVideos,
    updateUserPreferences,
    showToast,
  } = useApp();

  const [selectedCareerId, setSelectedCareerId] = useState(
    profile?.selectedCareers?.[0] || careers[0]?.id || 'ai-engineer'
  );
  const selectedCareer = careers.find((c) => c.id === selectedCareerId) || careers[0];
  const [activeSkillId, setActiveSkillId] = useState<string>(
    selectedCareer?.roadmap[0]?.id || ''
  );
  const [videoLangFilter, setVideoLangFilter] = useState<'all' | VideoLanguage>('all');
  const [videosByKey, setVideosByKey] = useState<Record<string, YouTubeVideoItem[]>>({});
  const [loadingKey, setLoadingKey] = useState<string | null>(null);
  const [vidMessage, setVidMessage] = useState<string | null>(null);
  const [searchUrl, setSearchUrl] = useState<string | null>(null);
  const [activeVideo, setActiveVideo] = useState<PlayableVideo | null>(null);
  const [viewMode, setViewMode] = useState<'graph' | 'columns'>('graph');

  useEffect(() => {
    if (!selectedCareer) return;
    if (!selectedCareer.roadmap.some((s) => s.id === activeSkillId)) {
      const firstIncomplete =
        selectedCareer.roadmap.find((s) => progressMap[s.id]?.status !== 'completed') ||
        selectedCareer.roadmap[0];
      if (firstIncomplete) setActiveSkillId(firstIncomplete.id);
    }
  }, [selectedCareer?.id]);

  const activeSkill =
    selectedCareer?.roadmap.find((s) => s.id === activeSkillId) || selectedCareer?.roadmap[0] || null;

  const targetFetchLang: VideoLanguage = videoLangFilter === 'all' ? preferredLanguage : videoLangFilter;
  const cacheKey = activeSkill ? `${activeSkill.id}::${targetFetchLang}` : '';

  useEffect(() => {
    if (!selectedCareer || !activeSkill) return;
    if (videosByKey[cacheKey]) {
      setVidMessage(null);
      return;
    }

    let cancelled = false;
    setLoadingKey(cacheKey);
    setVidMessage(null);
    const params = new URLSearchParams({
      career: selectedCareer.title,
      careerId: selectedCareer.id,
      skill: activeSkill.title,
      skillId: activeSkill.id,
      q: activeSkill.youtubeQuery,
      language: targetFetchLang,
      level: activeSkill.level,
    });

    fetch(`/api/youtube/search?${params.toString()}`)
      .then((r) => r.json())
      .then((data) => {
        if (cancelled) return;
        const list = Array.isArray(data.videos) ? (data.videos as YouTubeVideoItem[]) : [];
        setVideosByKey((prev) => ({ ...prev, [cacheKey]: list }));
        setSearchUrl(data.youtubeSearchUrl || null);
        if (!data.configured && data.message) {
          setVidMessage(data.message);
        } else if (data.error) {
          setVidMessage(data.error);
        }
      })
      .catch(() => {
        if (!cancelled) setVidMessage('Unable to fetch YouTube courses right now.');
      })
      .finally(() => {
        if (!cancelled) setLoadingKey((prev) => (prev === cacheKey ? null : prev));
      });

    return () => {
      cancelled = true;
    };
  }, [cacheKey, selectedCareer?.id, activeSkill?.id, targetFetchLang]);

  const displayedVideos = useMemo(() => {
    if (!activeSkill) return [];
    const approvedCurated: YouTubeVideoItem[] = curatedVideos
      .filter(
        (v) =>
          v.skillId === activeSkill.id &&
          v.status === 'approved' &&
          (videoLangFilter === 'all' || v.language === videoLangFilter)
      )
      .map((v) => ({
        videoId: v.videoId,
        title: v.title,
        description: '',
        channelTitle: v.channelTitle,
        thumbnailUrl: v.thumbnailUrl || '',
        publishedAt: '',
        duration: '',
        videoUrl: v.videoUrl,
        language: v.language,
        languageConfidence: 'verified',
        level: v.level,
        careerId: v.careerId,
        skillId: v.skillId,
        source: 'admin_curated',
      }));

    let fetched: YouTubeVideoItem[] = [];
    if (videoLangFilter === 'all') {
      const prefix = `${activeSkill.id}::`;
      Object.entries(videosByKey).forEach(([k, list]) => {
        if (k.startsWith(prefix)) fetched.push(...list);
      });
    } else {
      fetched = videosByKey[cacheKey] || [];
    }

    const seen = new Set<string>();
    return [...approvedCurated, ...fetched].filter((v) => {
      if (seen.has(v.videoId)) return false;
      seen.add(v.videoId);
      return true;
    });
  }, [activeSkill?.id, videoLangFilter, videosByKey, cacheKey, curatedVideos]);

  if (!selectedCareer) return null;

  const doneCount = selectedCareer.roadmap.filter((s) => progressMap[s.id]?.status === 'completed').length;
  const totalCount = selectedCareer.roadmap.length;
  const pct = totalCount ? Math.round((doneCount / totalCount) * 100) : 0;
  const isSavedCareer = (profile?.selectedCareers || []).includes(selectedCareer.id);
  const activeStatus = activeSkill ? progressMap[activeSkill.id]?.status || 'not_started' : 'not_started';

  const handleSaveRoadmap = async () => {
    if (!user) {
      showToast('Sign in to save roadmaps to your profile.', 'info');
      navigate('/login');
      return;
    }
    const current = profile?.selectedCareers || [];
    const next = isSavedCareer
      ? current.filter((id) => id !== selectedCareer.id)
      : [selectedCareer.id, ...current.filter((id) => id !== selectedCareer.id)].slice(0, 5);
    await updateUserPreferences({ selectedCareers: next });
    showToast(
      isSavedCareer ? `Removed ${selectedCareer.title} from saved roadmaps.` : `Saved ${selectedCareer.title} roadmap!`,
      'success'
    );
  };

  const langBadgeClass = (lang: VideoLanguage | 'Unverified') => {
    if (lang === 'Telugu') {
      return 'bg-light-tertiary-container dark:bg-dark-tertiary-container text-light-on-tertiary-container dark:text-dark-on-tertiary-container';
    }
    if (lang === 'Hindi') {
      return 'bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container';
    }
    return 'bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container';
  };

  return (
    <div className="max-w-7xl mx-auto flex flex-col gap-6">
      {/* Career Role Selector Strip */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {careers.map((c) => {
          const isSelected = c.id === selectedCareer.id;
          const cDone = c.roadmap.filter((s) => progressMap[s.id]?.status === 'completed').length;
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => {
                setSelectedCareerId(c.id);
                const first = c.roadmap.find((s) => progressMap[s.id]?.status !== 'completed') || c.roadmap[0];
                if (first) setActiveSkillId(first.id);
              }}
              className={`shrink-0 px-3.5 py-2 rounded border text-left transition-colors cursor-pointer ${
                isSelected
                  ? 'bg-light-primary-container border-light-primary-container text-light-on-primary-container dark:bg-dark-primary-container dark:border-dark-primary-container dark:text-dark-on-primary-container'
                  : 'bg-light-surface-container-low dark:bg-dark-surface-container-low border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:border-light-primary dark:hover:border-dark-primary'
              }`}
            >
              <p className="text-xs font-semibold whitespace-nowrap">{c.title}</p>
              <p
                className={`text-[11px] font-mono tabular-nums mt-0.5 ${
                  isSelected
                    ? 'text-light-on-primary-container/85 dark:text-dark-on-primary-container/85'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                }`}
              >
                {cDone}/{c.roadmap.length} done
              </p>
            </button>
          );
        })}
      </div>

      {/* Role Header Card */}
      <section className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="flex items-start gap-4">
          <span className="w-12 h-12 rounded-md bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container inline-flex items-center justify-center shrink-0">
            <Brain className="w-6 h-6" aria-hidden="true" />
          </span>
          <div className="flex flex-col gap-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-2xl lg:text-[28px] font-bold tracking-tight text-light-on-surface dark:text-dark-on-surface">
                {selectedCareer.title} Roadmap
              </h1>
              <span className="px-2.5 py-0.5 rounded-full bg-light-tertiary-container dark:bg-dark-tertiary-container text-light-on-tertiary-container dark:text-dark-on-tertiary-container text-xs font-medium tabular-nums">
                {doneCount} of {totalCount} Completed ({pct}%)
              </span>
            </div>
            <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {selectedCareer.tagline}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() =>
              navigate(
                `/assistant?prompt=${encodeURIComponent(
                  `Explain the ${selectedCareer.title} roadmap step by step for a beginner, including the key projects to build at each stage.`
                )}`
              )
            }
            className="inline-flex items-center gap-2 px-4 py-2 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface text-sm font-medium hover:border-light-primary dark:hover:border-dark-primary transition-colors cursor-pointer"
          >
            <Sparkles className="w-4 h-4 text-light-primary dark:text-dark-primary" aria-hidden="true" />
            <span>Explain Roadmap</span>
          </button>
          <button
            type="button"
            onClick={() => void handleSaveRoadmap()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container text-sm font-medium hover:opacity-90 transition-opacity cursor-pointer"
          >
            {isSavedCareer ? 'Saved Roadmap' : 'Save Roadmap'}
          </button>
        </div>
      </section>

      {/* Roadmap Progress Dashboard */}
      {(() => {
        const inProgressCount = selectedCareer.roadmap.filter(
          (s) => progressMap[s.id]?.status === 'in_progress'
        ).length;
        const remainingCount = Math.max(0, totalCount - doneCount - inProgressCount);
        const currentMilestone =
          selectedCareer.roadmap.find((s) => progressMap[s.id]?.status === 'in_progress') ||
          selectedCareer.roadmap.find((s) => progressMap[s.id]?.status !== 'completed') ||
          selectedCareer.roadmap[selectedCareer.roadmap.length - 1];
        return (
          <section className="rounded-2xl border border-light-outline-variant dark:border-violet-400/25 bg-white dark:bg-[#10142D]/95 p-4 sm:p-5 shadow-sm">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
              <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.04] px-3.5 py-2.5">
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Total Milestones</p>
                <p className="font-display text-xl font-bold tabular-nums text-slate-900 dark:text-white">{totalCount}</p>
              </div>
              <div className="rounded-xl border border-emerald-200 dark:border-emerald-400/30 bg-emerald-50/70 dark:bg-emerald-500/10 px-3.5 py-2.5">
                <p className="text-[11px] font-medium text-emerald-700 dark:text-emerald-300">Completed</p>
                <p className="font-display text-xl font-bold tabular-nums text-emerald-700 dark:text-emerald-200">{doneCount}</p>
              </div>
              <div className="rounded-xl border border-indigo-200 dark:border-violet-400/30 bg-indigo-50/70 dark:bg-violet-500/10 px-3.5 py-2.5">
                <p className="text-[11px] font-medium text-indigo-700 dark:text-violet-300">In Progress</p>
                <p className="font-display text-xl font-bold tabular-nums text-indigo-700 dark:text-violet-200">{inProgressCount}</p>
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.04] px-3.5 py-2.5">
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Remaining</p>
                <p className="font-display text-xl font-bold tabular-nums text-slate-900 dark:text-white">{remainingCount}</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs mb-1.5">
              <span className="font-semibold text-slate-700 dark:text-slate-200">
                Journey Progress · <span className="font-mono text-indigo-600 dark:text-cyan-300 tabular-nums">{pct}%</span>
              </span>
              {currentMilestone && (
                <button
                  type="button"
                  onClick={() => setActiveSkillId(currentMilestone.id)}
                  className="text-indigo-600 dark:text-cyan-300 font-medium hover:underline cursor-pointer truncate max-w-full"
                >
                  Next Milestone: {currentMilestone.title} →
                </button>
              )}
            </div>
            <div className="h-2.5 w-full rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-indigo-600 via-blue-500 to-emerald-500 transition-all duration-700 ease-out"
                style={{ width: `${Math.min(100, Math.max(0, pct))}%` }}
              />
            </div>
          </section>
        );
      })()}

      {/* Sign-In First Banner to Persist Progress */}
      {!user && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-cyan-400/40 bg-gradient-to-r from-cyan-950/60 via-[#101835] to-violet-950/60 px-5 py-3.5 text-white">
          <div className="text-xs sm:text-sm">
            <strong className="text-cyan-200">Sign in first to store your data:</strong>{' '}
            <span className="text-slate-300">
              Save your roadmap progress, notes, skill completions, and certificates securely under your account.
            </span>
          </div>
          <button
            type="button"
            onClick={() => navigate('/login')}
            className="rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 px-4 py-2 text-xs font-bold text-white cursor-pointer shrink-0"
          >
            Sign In First →
          </button>
        </div>
      )}

      {/* View Mode Switcher: Live Motion Graph vs 3-Stage Columns */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl border border-slate-200 dark:border-white/15 bg-slate-100 dark:bg-[#110A2B] p-1">
          <button
            type="button"
            onClick={() => setViewMode('graph')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
              viewMode === 'graph'
                ? 'bg-indigo-600 dark:bg-violet-600 text-white shadow'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Animated Roadmap Path
          </button>
          <button
            type="button"
            onClick={() => setViewMode('columns')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
              viewMode === 'columns'
                ? 'bg-indigo-600 dark:bg-violet-600 text-white shadow'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            3-Stage Columns
          </button>
        </div>
        <a
          href={selectedCareer.roadmapShUrl || 'https://roadmap.sh/'}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-cyan-300 hover:underline"
        >
          View Official roadmap.sh Reference <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>

      {/* Roadmap Stages + Selected Skill Resource Drawer */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {viewMode === 'graph' ? (
          <div className="lg:col-span-8">
            <LiveRoadmapGraph
              career={selectedCareer}
              activeSkillId={activeSkill?.id || ''}
              progressMap={progressMap}
              onSelectSkill={(id) => setActiveSkillId(id)}
            />
          </div>
        ) : (
        /* 3-Stage Interactive Tree (mirrors attached image_ae18040f.png top-right panel) */
        <div className="lg:col-span-8 grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch relative">
          {STAGE_META.map((stage, stageIdx) => {
            const stageSkills = selectedCareer.roadmap.filter((s) => s.level === stage.level);
            const stageDone = stageSkills.filter((s) => progressMap[s.id]?.status === 'completed').length;
            return (
              <div
                key={stage.level}
                className={`relative rounded-xl bg-light-surface-container-low dark:bg-[#110A2B]/95 border flex flex-col ${stage.cardBorder} transition-colors`}
              >
                <div className={`px-4 py-3 rounded-t-[11px] border-b flex items-center justify-between ${stage.headerGradient}`}>
                  <div>
                    <h2 className="font-headline text-sm font-bold leading-tight">
                      {stage.heading}
                    </h2>
                    <p className="font-mono text-[11px] text-white/85">
                      {stage.timeframe}
                    </p>
                  </div>
                  <span className="font-mono text-xs tabular-nums bg-black/20 px-2 py-0.5 rounded-full">
                    {stageDone}/{stageSkills.length}
                  </span>
                </div>

                <div className="p-3.5 flex flex-col gap-2.5 flex-1">
                  {stageSkills.map((skill) => {
                    const status = progressMap[skill.id]?.status || 'not_started';
                    const isActive = activeSkill?.id === skill.id;
                    const nodeClasses = isActive
                      ? 'bg-light-surface-container-high dark:bg-[#1B2246] border-light-primary dark:border-violet-400 glow-violet'
                      : status === 'completed'
                      ? 'bg-light-surface-container dark:bg-[#121D35] border-light-tertiary dark:border-emerald-400/60'
                      : 'bg-light-surface-container dark:bg-[#141936] border-light-outline-variant dark:border-white/10 hover:border-violet-400/60';

                    return (
                      <button
                        key={skill.id}
                        type="button"
                        onClick={() => setActiveSkillId(skill.id)}
                        className={`text-left rounded-lg border p-3 flex items-center justify-between gap-2 transition-all hover:-translate-y-0.5 cursor-pointer ${nodeClasses}`}
                      >
                        <span className="text-xs sm:text-sm font-semibold text-light-on-surface dark:text-slate-100 leading-snug">
                          {skill.title}
                        </span>
                        {status === 'completed' ? (
                          <CheckCircle2
                            className="w-4 h-4 shrink-0 text-emerald-500 dark:text-emerald-400"
                            aria-hidden="true"
                          />
                        ) : isActive || status === 'in_progress' ? (
                          <Disc
                            className="w-4 h-4 shrink-0 text-violet-500 dark:text-violet-300"
                            aria-hidden="true"
                          />
                        ) : (
                          <Circle
                            className="w-4 h-4 shrink-0 text-slate-400 dark:text-slate-500"
                            aria-hidden="true"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>

                {stageIdx < STAGE_META.length - 1 && (
                  <span
                    aria-hidden="true"
                    className="hidden md:flex absolute -right-4 top-1/2 -translate-y-1/2 z-20 w-5 h-5 items-center justify-center rounded-full bg-[#0D1229] border border-cyan-400/60 text-cyan-300 text-xs font-bold shadow-[0_0_12px_rgba(34,211,238,0.5)]"
                  >
                    →
                  </span>
                )}
              </div>
            );
          })}
        </div>
        )}

        {/* Inline Sticky Selected Skill & Multilingual YouTube Resources Panel */}
        {activeSkill && (
          <aside className="lg:col-span-4 lg:sticky lg:top-20 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-5 flex flex-col gap-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <span className="font-mono text-xs text-light-primary dark:text-dark-primary">
                  SELECTED SKILL
                </span>
                <h2 className="font-headline text-lg font-semibold text-light-on-surface dark:text-dark-on-surface mt-0.5 leading-snug">
                  {activeSkill.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() =>
                  void setSkillProgress(
                    selectedCareer.id,
                    activeSkill.id,
                    activeSkill.title,
                    activeStatus === 'completed' ? 'in_progress' : 'completed',
                    progressMap[activeSkill.id]?.notes || ''
                  )
                }
                className={`px-3 py-1.5 rounded text-xs font-medium shrink-0 transition-opacity cursor-pointer ${
                  activeStatus === 'completed'
                    ? 'bg-light-tertiary-container dark:bg-dark-tertiary-container text-light-on-tertiary-container dark:text-dark-on-tertiary-container'
                    : 'bg-light-tertiary-container/90 dark:bg-dark-tertiary-container text-light-on-tertiary-container dark:text-dark-on-tertiary-container hover:opacity-90'
                }`}
              >
                {activeStatus === 'completed' ? 'Completed' : 'Mark Complete'}
              </button>
            </div>

            <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
              {activeSkill.explanation}
            </p>

            <div className="flex flex-wrap items-center gap-3 text-xs">
              <a
                href={activeSkill.docUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-light-secondary dark:text-dark-secondary hover:underline"
              >
                {activeSkill.docLabel} <ExternalLink className="w-3 h-3" />
              </a>
              <button
                type="button"
                onClick={() => navigate(`/skill/${activeSkill.id}`)}
                className="inline-flex items-center gap-1 font-medium text-light-primary dark:text-dark-primary hover:underline cursor-pointer"
              >
                Full Lesson & Notes <ArrowRight className="w-3 h-3" />
              </button>
            </div>

            {/* Language Filter */}
            <div className="flex flex-col gap-2 pt-3 border-t border-light-outline-variant dark:border-dark-outline-variant">
              <span className="text-xs font-medium text-light-on-surface dark:text-dark-on-surface">
                YouTube Learning Resources
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                {(['all', 'English', 'Hindi', 'Telugu'] as const).map((lang) => {
                  const selected = videoLangFilter === lang;
                  return (
                    <button
                      key={lang}
                      type="button"
                      onClick={() => setVideoLangFilter(lang)}
                      className={`px-3 py-1 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                        selected
                          ? 'bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container'
                          : 'bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:border-light-primary dark:hover:border-dark-primary'
                      }`}
                    >
                      {lang === 'all' ? 'All' : lang}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Live Fetched Full-Length Video Links */}
            <div className="flex flex-col gap-2.5">
              {loadingKey === cacheKey ? (
                <div className="space-y-2">
                  {[1, 2, 3].map((i) => (
                    <div
                      key={i}
                      className="h-16 rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant animate-pulse"
                    />
                  ))}
                </div>
              ) : displayedVideos.length > 0 ? (
                displayedVideos.slice(0, 5).map((vid) => (
                  <button
                    key={vid.videoId}
                    type="button"
                    onClick={() => setActiveVideo(vid)}
                    className="text-left rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-3 flex items-center justify-between gap-3 hover:border-light-primary dark:hover:border-dark-primary transition-colors cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface line-clamp-1">
                        {vid.title}
                      </p>
                      <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant truncate mt-0.5">
                        {vid.channelTitle}
                        {vid.duration ? ` · ${vid.duration}` : ''}
                      </p>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-medium shrink-0 ${langBadgeClass(
                        vid.language
                      )}`}
                    >
                      {vid.language}
                    </span>
                  </button>
                ))
              ) : (
                <div className="p-3 rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  <p>{vidMessage || 'No full-length courses returned for this filter yet.'}</p>
                  {searchUrl && (
                    <a
                      href={searchUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 mt-2 font-medium text-light-secondary dark:text-dark-secondary hover:underline"
                    >
                      Search on YouTube <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              )}
            </div>
          </aside>
        )}
      </section>

      <YouTubePlayerModal
        video={activeVideo}
        playlist={displayedVideos}
        onSelectVideo={(next) => setActiveVideo(next)}
        onClose={() => setActiveVideo(null)}
      />
    </div>
  );
}

export function SkillLearningPage({ skillId }: { skillId: string }) {
  const {
    careers,
    navigate,
    progressMap,
    setSkillProgress,
    preferredLanguage,
    setPreferredLanguage,
    saveVideo,
    curatedVideos,
  } = useApp();

  const match = findSkillAcrossCareers(careers, skillId);
  const existing = progressMap[skillId];
  const [notes, setNotes] = useState(existing?.notes || '');
  const [videos, setVideos] = useState<YouTubeVideoItem[]>([]);
  const [loadingVids, setLoadingVids] = useState(false);
  const [vidMessage, setVidMessage] = useState<string | null>(null);
  const [searchUrl, setSearchUrl] = useState<string | null>(null);
  const [activeVideo, setActiveVideo] = useState<PlayableVideo | null>(null);

  useEffect(() => {
    setNotes(progressMap[skillId]?.notes || '');
  }, [skillId, progressMap]);

  useEffect(() => {
    if (!match) return;
    let active = true;
    setLoadingVids(true);
    setVidMessage(null);
    const params = new URLSearchParams({
      career: match.career.title,
      careerId: match.career.id,
      skill: match.skill.title,
      skillId: match.skill.id,
      q: match.skill.youtubeQuery,
      language: preferredLanguage,
      level: match.skill.level,
    });
    fetch(`/api/youtube/search?${params.toString()}`)
      .then((r) => r.json())
      .then((data) => {
        if (!active) return;
        setVideos(Array.isArray(data.videos) ? data.videos : []);
        setSearchUrl(data.youtubeSearchUrl || null);
        if (!data.configured && data.message) {
          setVidMessage(data.message);
        } else if (data.error) {
          setVidMessage(data.error);
        }
      })
      .catch(() => {
        if (active) setVidMessage('Unable to fetch YouTube tutorials right now.');
      })
      .finally(() => {
        if (active) setLoadingVids(false);
      });
    return () => {
      active = false;
    };
  }, [match?.skill.id, preferredLanguage]);

  if (!match) {
    return (
      <div className="max-w-[900px] mx-auto px-6 py-16 text-center">
        <h1 className="font-display text-2xl font-semibold mb-3">Skill not found</h1>
        <button
          type="button"
          onClick={() => navigate('/roadmaps')}
          className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg cursor-pointer"
        >
          Back to Roadmaps
        </button>
      </div>
    );
  }

  const { career, skill } = match;
  const status = existing?.status || 'not_started';
  const adminCurated = curatedVideos.filter(
    (v) => v.skillId === skill.id && v.language === preferredLanguage && v.status === 'approved'
  );

  return (
    <div className="max-w-[1040px] mx-auto px-6 py-10">
      <button
        type="button"
        onClick={() => navigate(`/careers/${career.id}`)}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 dark:hover:text-white mb-6 cursor-pointer"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        Back to {career.title} Roadmap
      </button>

      <div className="pb-8 border-b border-light-outline-variant dark:border-dark-outline-variant flex flex-col md:flex-row md:items-start justify-between gap-6">
        <div className="max-w-2xl">
          <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mb-2">
            {career.title} · {skill.level} · {skill.estimatedHours}
          </p>
          <h1 className="font-display text-3xl font-bold tracking-tight text-light-on-surface dark:text-dark-on-surface mb-3">
            {skill.title}
          </h1>
          <p className="text-base text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">{skill.explanation}</p>
        </div>
        <div className="flex flex-col gap-2 shrink-0">
          <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">Progress Status</p>
          <div className="flex items-center gap-1 p-1 bg-light-surface-container dark:bg-dark-surface-container rounded-lg">
            {(['not_started', 'in_progress', 'completed'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setSkillProgress(career.id, skill.id, skill.title, st, notes)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer transition-colors ${
                  status === st
                    ? 'bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface shadow-sm'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                }`}
              >
                {st === 'not_started' ? 'To do' : st === 'in_progress' ? 'Learning' : 'Done'}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Subtopics & Practice */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 py-8 border-b border-light-outline-variant dark:border-dark-outline-variant">
        <div>
          <h2 className="font-display text-lg font-semibold mb-3">Key Subtopics to Master</h2>
          <ul className="space-y-2 text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {skill.subtopics.map((sub) => (
              <li key={sub}>· {sub}</li>
            ))}
          </ul>
          {skill.prerequisites.length > 0 && (
            <p className="text-xs text-slate-500 mt-4">
              Prerequisites: {skill.prerequisites.join(', ')}
            </p>
          )}
          <a
            href={skill.docUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 mt-5 text-sm font-medium text-light-secondary dark:text-dark-secondary hover:underline"
          >
            {skill.docLabel} <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
        <div className="space-y-5">
          <div>
            <h2 className="font-display text-lg font-semibold mb-3">Practice Exercises</h2>
            <ul className="space-y-2 text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {skill.practiceExercises.map((ex) => (
                <li key={ex}>· {ex}</li>
              ))}
            </ul>
          </div>
          <div className="p-4 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant">
            <p className="text-xs text-slate-500 mb-1">Mini Project Suggestion</p>
            <p className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">{skill.projectIdea}</p>
          </div>
        </div>
      </div>

      {/* Connected YouTube Tutorials */}
      <section className="py-8 border-b border-light-outline-variant dark:border-dark-outline-variant">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
          <div>
            <h2 className="font-display text-xl font-semibold">Tutorials for {skill.title}</h2>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
              Switch video language without leaving this skill.
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 bg-light-surface-container dark:bg-dark-surface-container rounded-lg">
            {(['English', 'Hindi', 'Telugu'] as VideoLanguage[]).map((lang) => (
              <button
                key={lang}
                type="button"
                onClick={() => setPreferredLanguage(lang)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                  preferredLanguage === lang
                    ? 'bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface shadow-sm'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                }`}
              >
                {lang}
              </button>
            ))}
          </div>
        </div>

        {adminCurated.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            {adminCurated.map((cv) => (
              <div key={cv.videoId} className="rounded-xl overflow-hidden bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col">
                <YouTubeThumbnail
                  videoId={cv.videoId}
                  videoUrl={cv.videoUrl}
                  initialUrl={cv.thumbnailUrl}
                  title={cv.title}
                  duration={cv.duration}
                  onClick={() => setActiveVideo(cv)}
                />
                <div className="p-4 flex-1 flex flex-col">
                  <p className="text-[11px] text-emerald-700 dark:text-emerald-400 mb-1">Admin-verified · {cv.language}</p>
                  <p className="text-sm font-semibold line-clamp-2 mb-1">{cv.title}</p>
                  <p className="text-xs text-slate-500 mb-3">{cv.channelTitle}</p>
                  <div className="mt-auto flex items-center gap-3 text-xs">
                    <button
                      type="button"
                      onClick={() => setActiveVideo(cv)}
                      className="font-medium text-light-secondary dark:text-dark-secondary hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Play className="w-3 h-3" /> Play in NEXORA
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {loadingVids ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-56 rounded-xl bg-light-surface-container dark:bg-dark-surface-container/50 animate-pulse" />
            ))}
          </div>
        ) : videos.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {videos.slice(0, 6).map((vid) => (
              <div key={vid.videoId} className="rounded-xl overflow-hidden bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col">
                <YouTubeThumbnail
                  videoId={vid.videoId}
                  videoUrl={vid.videoUrl}
                  initialUrl={vid.thumbnailUrl}
                  title={vid.title}
                  duration={vid.duration}
                  onClick={() => setActiveVideo(vid)}
                />
                <div className="p-4 flex-1 flex flex-col">
                  <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1">
                    {vid.language} · {vid.duration || vid.level}
                  </p>
                  <p className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface line-clamp-2 mb-1">{vid.title}</p>
                  <p className="text-xs text-slate-500 mb-3">{vid.channelTitle}</p>
                  <div className="mt-auto flex items-center justify-between gap-2 pt-2 border-t border-light-outline-variant dark:border-dark-outline-variant">
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setActiveVideo(vid)}
                        className="text-xs font-semibold text-light-secondary dark:text-dark-secondary hover:underline inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Play className="w-3 h-3" /> Play in NEXORA
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => saveVideo(vid)}
                      className="inline-flex items-center gap-1 text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-slate-900 dark:hover:text-white cursor-pointer"
                    >
                      <Bookmark className="w-3.5 h-3.5" /> Save
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-6 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            <p className="mb-3">{vidMessage || 'No live videos returned for this filter yet.'}</p>
            <div className="flex flex-wrap gap-3">
              {searchUrl && (
                <a
                  href={searchUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-light-secondary dark:text-dark-secondary hover:underline"
                >
                  <Video className="w-3.5 h-3.5" /> Search directly on YouTube in {preferredLanguage}
                </a>
              )}
              <button
                type="button"
                onClick={() => navigate(`/academy?career=${career.id}&skill=${skill.id}&lang=${preferredLanguage}`)}
                className="inline-flex items-center gap-1 text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant hover:underline cursor-pointer"
              >
                Open full Academy filters <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Personal Study Notes */}
      <section className="py-8">
        <h2 className="font-display text-lg font-semibold mb-2">Study Notes</h2>
        <textarea
          rows={4}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Record key takeaways, links, or questions while studying this skill..."
          className="w-full p-3.5 text-sm bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-xl"
        />
        <button
          type="button"
          onClick={() => setSkillProgress(career.id, skill.id, skill.title, status, notes)}
          className="mt-3 px-4 py-2 text-xs font-medium bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container rounded-lg cursor-pointer"
        >
          Save Notes
        </button>
      </section>
      <YouTubePlayerModal
        video={activeVideo}
        playlist={[...adminCurated, ...videos]}
        onSelectVideo={(next) => setActiveVideo(next)}
        onClose={() => setActiveVideo(null)}
      />
    </div>
  );
}
