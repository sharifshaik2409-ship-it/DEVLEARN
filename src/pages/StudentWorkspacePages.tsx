import React, { useState } from 'react';
import { ArrowRight, Award, BookOpen, CheckCircle2, ExternalLink, FileText, Play, Trash2, Trophy, Video } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PROGRAMMING_LANGUAGES } from '../data/languages';
import { YouTubePlayerModal, type PlayableVideo } from '../components/YouTubePlayerModal';
import { YouTubeThumbnail } from '../components/YouTubeThumbnail';
import { ThemeSwitcher } from '../components/ThemeSwitcher';
import type { VideoLanguage } from '../types';

function SignInPrompt({ title }: { title: string }) {
  const { navigate } = useApp();
  return (
    <div className="max-w-lg mx-auto my-12 p-8 rounded-3xl border border-light-outline-variant dark:border-violet-400/35 bg-white dark:bg-[#130A30]/95 text-center shadow-xl dark:shadow-[0_24px_60px_-20px_rgba(168,85,247,0.5)]">
      <h1 className="font-display text-2xl font-bold mb-2 text-light-on-surface dark:text-white">{title}</h1>
      <p className="text-sm text-light-on-surface-variant dark:text-[#CFC6EE] mb-6">
        Sign in to keep your roadmap progress, saved YouTube tutorials, resumes, and assessment results synced to your account.
      </p>
      <button
        type="button"
        onClick={() => navigate('/login')}
        className="px-6 py-2.5 text-sm font-bold text-white explore-cta rounded-full hover:brightness-110 cursor-pointer"
      >
        Sign in to NEXORA
      </button>
    </div>
  );
}

export function DashboardPage() {
  const { user, profile, careers, progressMap, savedVideos, savedResumes, activities, preferredLanguage, navigate } = useApp();
  if (!user) return <SignInPrompt title="Your Student Dashboard" />;

  const completedSkills = Object.values(progressMap).filter((p) => p.status === 'completed');
  const inProgressSkills = Object.values(progressMap).filter((p) => p.status === 'in_progress');
  const activeCareers = careers.filter((c) => (profile?.selectedCareers || ['ai-engineer', 'data-analyst']).includes(c.id));
  const totalActiveSkills = activeCareers.reduce((acc, c) => acc + c.roadmap.length, 0);
  const doneActiveSkills = activeCareers.reduce(
    (acc, c) => acc + c.roadmap.filter((s) => progressMap[s.id]?.status === 'completed').length,
    0
  );
  const readinessPct = totalActiveSkills > 0 ? Math.round((doneActiveSkills / totalActiveSkills) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Neon Hero Greeting Banner (matches Student Dashboard mockup) */}
      <section className="relative overflow-hidden rounded-3xl p-6 sm:p-7 border border-violet-400/35 bg-gradient-to-r from-[#1B0C40] via-[#130A32] to-[#270D4A] text-white shadow-[0_24px_60px_-24px_rgba(168,85,247,0.6)]">
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
              Your Learning Journey — <span className="hero-gradient-text">{profile?.displayName || user.displayName || 'Student'}</span>
            </h1>
            <p className="text-xs sm:text-sm text-[#CFC6EE] mt-1">
              {preferredLanguage} track · {profile?.planTier === 'premium' ? 'Premium Plan' : 'Free Plan'} · Keep learning and getting certified
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => navigate('/roadmaps')}
              className="px-4 py-2 text-xs font-bold text-white explore-cta rounded-full hover:brightness-110 cursor-pointer whitespace-nowrap"
            >
              Open Roadmaps
            </button>
            <button
              type="button"
              onClick={() => navigate('/profile')}
              className="px-4 py-2 text-xs font-semibold border border-violet-300/35 bg-white/[0.08] rounded-full hover:border-fuchsia-300 cursor-pointer whitespace-nowrap"
            >
              Edit Profile
            </button>
          </div>
        </div>

        {/* 4 Neon KPI Cards Row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 mt-6">
          <div className="p-4 rounded-2xl neon-card-blue">
            <BookOpen className="w-5 h-5 text-sky-200 mb-3" />
            <p className="font-display text-3xl font-bold tabular-nums">{activeCareers.length}</p>
            <p className="text-xs text-sky-100/80 mt-0.5">Active Career Tracks</p>
          </div>
          <div className="p-4 rounded-2xl neon-card-violet">
            <CheckCircle2 className="w-5 h-5 text-violet-200 mb-3" />
            <p className="font-display text-3xl font-bold tabular-nums">{completedSkills.length}</p>
            <p className="text-xs text-violet-100/80 mt-0.5">Skills Completed</p>
          </div>
          <div className="p-4 rounded-2xl neon-card-emerald">
            <Video className="w-5 h-5 text-emerald-200 mb-3" />
            <p className="font-display text-3xl font-bold tabular-nums">{savedVideos.length}</p>
            <p className="text-xs text-emerald-100/80 mt-0.5">Saved Courses</p>
          </div>
          <div className="p-4 rounded-2xl neon-card-magenta">
            <Trophy className="w-5 h-5 text-pink-200 mb-3" />
            <p className="font-display text-3xl font-bold tabular-nums">{readinessPct}%</p>
            <p className="text-xs text-pink-100/80 mt-0.5">Overall Progress</p>
          </div>
        </div>
      </section>

      {/* Active Career Tracks (Continue Learning Bars) */}
      <section className="space-y-3.5">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-light-on-surface dark:text-white">Continue Learning</h2>
          <button
            type="button"
            onClick={() => navigate('/careers')}
            className="text-xs font-semibold text-violet-600 dark:text-fuchsia-300 hover:underline cursor-pointer"
          >
            Browse all {careers.length} roles →
          </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {activeCareers.map((career, idx) => {
            const done = career.roadmap.filter((s) => progressMap[s.id]?.status === 'completed').length;
            const pct = career.roadmap.length ? Math.round((done / career.roadmap.length) * 100) : 0;
            const nextSkill = career.roadmap.find((s) => progressMap[s.id]?.status !== 'completed') || career.roadmap[0];
            return (
              <div
                key={career.id}
                className="rounded-3xl p-5 bg-white dark:bg-[#110A2B]/92 border border-light-outline-variant dark:border-violet-400/25 shadow-sm dark:shadow-[0_16px_44px_-22px_rgba(147,51,234,0.45)] space-y-3.5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs text-light-on-surface-variant dark:text-[#AFA4D6]">{career.category}</p>
                    <button
                      type="button"
                      onClick={() => navigate(`/careers/${career.id}`)}
                      className="font-display text-lg font-bold text-light-on-surface dark:text-white hover:text-fuchsia-400 cursor-pointer text-left"
                    >
                      {career.title}
                    </button>
                  </div>
                  <span className="font-mono text-sm font-bold text-violet-700 dark:text-fuchsia-200 tabular-nums">
                    {pct}%
                  </span>
                </div>
                <div className="h-2.5 bg-light-surface-container dark:bg-white/10 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      idx % 2 === 0
                        ? 'bg-gradient-to-r from-sky-400 via-violet-500 to-fuchsia-500'
                        : 'bg-gradient-to-r from-emerald-400 to-cyan-400'
                    }`}
                    style={{ width: `${Math.max(pct, 2)}%` }}
                  />
                </div>
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="text-light-on-surface-variant dark:text-[#AFA4D6] tabular-nums">
                    {done}/{career.roadmap.length} topics done
                  </span>
                  {nextSkill && (
                    <button
                      type="button"
                      onClick={() => navigate(`/skill/${nextSkill.id}`)}
                      className="px-3.5 py-1.5 rounded-full neon-pill-cta text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer shrink-0"
                    >
                      Resume <ArrowRight className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Activity Feed & Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 rounded-3xl p-6 bg-white dark:bg-[#110A2B]/92 border border-light-outline-variant dark:border-violet-400/25">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-base font-bold text-light-on-surface dark:text-white">Recent Activity</h2>
            <button type="button" onClick={() => navigate('/progress')} className="text-xs text-violet-600 dark:text-fuchsia-300 hover:underline cursor-pointer">
              View all
            </button>
          </div>
          {activities.length === 0 ? (
            <p className="text-sm text-light-on-surface-variant dark:text-[#AFA4D6] py-4">
              Complete a roadmap skill, save a course, or build a resume to see your learning activity here.
            </p>
          ) : (
            <ul className="divide-y divide-light-outline-variant dark:divide-violet-400/15">
              {activities.slice(0, 7).map((a) => (
                <li key={a.id} className="py-3 flex items-center justify-between gap-4">
                  <button
                    type="button"
                    onClick={() => a.href && navigate(a.href)}
                    className="flex items-center gap-3 min-w-0 text-left cursor-pointer group"
                  >
                    <span className="w-8 h-8 rounded-xl bg-light-surface-container dark:bg-violet-500/20 text-violet-600 dark:text-fuchsia-300 flex items-center justify-center shrink-0">
                      <CheckCircle2 className="w-4 h-4" />
                    </span>
                    <span className="text-sm text-light-on-surface dark:text-[#EBE5FF] group-hover:text-fuchsia-400 truncate">
                      {a.label}
                    </span>
                  </button>
                  <span className="text-xs font-mono text-light-on-surface-variant dark:text-[#9D91C7] shrink-0 tabular-nums">
                    {a.createdAt ? a.createdAt.slice(0, 10) : 'Today'}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="lg:col-span-5 rounded-3xl p-6 bg-white dark:bg-[#110A2B]/92 border border-light-outline-variant dark:border-violet-400/25 space-y-3">
          <h2 className="font-display text-base font-bold text-light-on-surface dark:text-white">Quick Shortcuts</h2>
          <div className="space-y-2.5 text-xs">
            <div className="flex items-center justify-between text-light-on-surface-variant dark:text-[#AFA4D6] pb-1">
              <span>In-progress topics: <strong className="text-light-on-surface dark:text-white tabular-nums">{inProgressSkills.length}</strong></span>
              <span>Saved resumes: <strong className="text-light-on-surface dark:text-white tabular-nums">{savedResumes.length}</strong></span>
            </div>
            <button type="button" onClick={() => navigate('/academy')} className="w-full text-left px-4 py-3 text-sm rounded-2xl bg-light-surface-container/70 dark:bg-[#18103B] border border-transparent hover:border-sky-400/50 flex items-center justify-between cursor-pointer transition-colors">
              <span className="inline-flex items-center gap-2.5 font-medium"><Video className="w-4 h-4 text-sky-400" /> Full {preferredLanguage} courses</span>
              <ArrowRight className="w-4 h-4 text-slate-400" />
            </button>
            <button type="button" onClick={() => navigate('/assessments')} className="w-full text-left px-4 py-3 text-sm rounded-2xl bg-light-surface-container/70 dark:bg-[#18103B] border border-transparent hover:border-amber-400/50 flex items-center justify-between cursor-pointer transition-colors">
              <span className="inline-flex items-center gap-2.5 font-medium"><Award className="w-4 h-4 text-amber-400" /> Multi-round Assessments</span>
              <ArrowRight className="w-4 h-4 text-slate-400" />
            </button>
            <button type="button" onClick={() => navigate('/resumes')} className="w-full text-left px-4 py-3 text-sm rounded-2xl bg-light-surface-container/70 dark:bg-[#18103B] border border-transparent hover:border-emerald-400/50 flex items-center justify-between cursor-pointer transition-colors">
              <span className="inline-flex items-center gap-2.5 font-medium"><FileText className="w-4 h-4 text-emerald-400" /> Resume Builder &amp; ATS Check</span>
              <ArrowRight className="w-4 h-4 text-slate-400" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ProgressPage() {
  const { user, careers, progressMap, setSkillProgress, navigate } = useApp();
  if (!user) return <SignInPrompt title="My Learning Progress" />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-light-on-surface dark:text-white">
          My Learning Progress
        </h1>
        <p className="text-sm text-light-on-surface-variant dark:text-[#AFA4D6] mt-1">
          Track skill completion across every DEVLEARN career pathway. Changes save immediately.
        </p>
      </div>
      <div className="space-y-4">
        {careers.map((career, idx) => {
          const done = career.roadmap.filter((s) => progressMap[s.id]?.status === 'completed').length;
          const pct = career.roadmap.length ? Math.round((done / career.roadmap.length) * 100) : 0;
          return (
            <div key={career.id} className="p-5 rounded-3xl bg-white dark:bg-[#110A2B]/92 border border-light-outline-variant dark:border-violet-400/25">
              <div className="flex items-center justify-between gap-4 mb-3">
                <div>
                  <button type="button" onClick={() => navigate(`/careers/${career.id}`)} className="font-display font-bold text-light-on-surface dark:text-white hover:text-fuchsia-400 cursor-pointer">
                    {career.title}
                  </button>
                  <p className="text-xs text-light-on-surface-variant dark:text-[#AFA4D6]">{career.category}</p>
                </div>
                <span className="font-mono text-xs font-bold text-violet-700 dark:text-fuchsia-200 tabular-nums">
                  {done}/{career.roadmap.length} ({pct}%)
                </span>
              </div>
              <div className="h-2 bg-light-surface-container dark:bg-white/10 rounded-full overflow-hidden mb-4">
                <div
                  className={`h-full rounded-full transition-all ${
                    idx % 3 === 0
                      ? 'bg-gradient-to-r from-sky-400 to-violet-500'
                      : idx % 3 === 1
                      ? 'bg-gradient-to-r from-fuchsia-500 to-violet-500'
                      : 'bg-gradient-to-r from-emerald-400 to-cyan-400'
                  }`}
                  style={{ width: `${pct}%` }}
                />
              </div>
              <div className="flex flex-wrap gap-2">
                {career.roadmap.map((skill) => {
                  const isDone = progressMap[skill.id]?.status === 'completed';
                  return (
                    <button
                      key={skill.id}
                      type="button"
                      onClick={() => setSkillProgress(career.id, skill.id, skill.title, isDone ? 'not_started' : 'completed')}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-xl border cursor-pointer transition-colors ${
                        isDone
                          ? 'bg-emerald-500/15 border-emerald-400/50 text-emerald-700 dark:text-emerald-200'
                          : 'border-light-outline-variant dark:border-violet-400/20 text-light-on-surface-variant dark:text-[#CFC6EE] hover:border-fuchsia-400/60'
                      }`}
                    >
                      <CheckCircle2 className={`w-3.5 h-3.5 ${isDone ? 'text-emerald-400' : 'text-slate-400 dark:text-slate-600'}`} />
                      {skill.title}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function SavedResourcesPage() {
  const { user, savedVideos, savedResumes, toggleVideoCompleted, removeSavedVideo, deleteResume, navigate } = useApp();
  const [activeVideo, setActiveVideo] = useState<PlayableVideo | null>(null);
  if (!user) return <SignInPrompt title="Saved Resources" />;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-light-on-surface dark:text-white">
          Bookmarks &amp; Saved Resources
        </h1>
        <p className="text-sm text-light-on-surface-variant dark:text-[#AFA4D6] mt-1">
          Your bookmarked YouTube tutorials and saved resume drafts.
        </p>
      </div>

      <section>
        <h2 className="font-display text-lg font-bold mb-3 text-light-on-surface dark:text-white">
          Saved YouTube Tutorials ({savedVideos.length})
        </h2>
        {savedVideos.length === 0 ? (
          <div className="p-6 rounded-3xl bg-white dark:bg-[#110A2B]/92 border border-light-outline-variant dark:border-violet-400/25 text-sm text-light-on-surface-variant dark:text-[#AFA4D6]">
            No saved videos yet. Browse the{' '}
            <button type="button" onClick={() => navigate('/academy')} className="text-violet-600 dark:text-fuchsia-300 font-semibold hover:underline cursor-pointer">
              Learning Academy
            </button>{' '}
            to bookmark full-length courses.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {savedVideos.map((v) => {
              const done = v.aiReason === 'completed';
              return (
                <div key={v.videoId} className="rounded-3xl overflow-hidden bg-white dark:bg-[#110A2B]/92 border border-light-outline-variant dark:border-violet-400/25 flex flex-col">
                  <YouTubeThumbnail
                    videoId={v.videoId}
                    videoUrl={v.videoUrl}
                    initialUrl={v.thumbnailUrl}
                    title={v.title}
                    duration={v.duration}
                    onClick={() => setActiveVideo(v)}
                  />
                  <div className="p-4 flex-1 flex flex-col">
                    <p className="text-xs text-light-on-surface-variant dark:text-[#AFA4D6] mb-1">{v.language} · {v.level}</p>
                    <p className="font-display font-bold text-sm line-clamp-2 mb-1 text-light-on-surface dark:text-white">{v.title}</p>
                    <p className="text-xs text-light-on-surface-variant dark:text-[#AFA4D6] mb-4">{v.channelTitle}</p>
                    <div className="mt-auto flex items-center justify-between text-xs pt-3 border-t border-light-outline-variant dark:border-white/10">
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => setActiveVideo(v)}
                          className="text-violet-600 dark:text-fuchsia-300 font-semibold hover:underline inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Play className="w-3 h-3" /> Play in DEVLEARN
                        </button>
                      </div>
                      <div className="flex items-center gap-3">
                        <button type="button" onClick={() => toggleVideoCompleted(v.videoId, !done)} className={`cursor-pointer ${done ? 'text-emerald-400 font-semibold' : 'text-light-on-surface-variant dark:text-[#AFA4D6]'}`}>
                          {done ? 'Completed' : 'Mark done'}
                        </button>
                        <button type="button" onClick={() => removeSavedVideo(v.videoId)} aria-label="Remove video" className="text-slate-400 hover:text-rose-400 cursor-pointer">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <YouTubePlayerModal
        video={activeVideo}
        playlist={savedVideos}
        onSelectVideo={(next) => setActiveVideo(next)}
        onClose={() => setActiveVideo(null)}
        isCompleted={
          activeVideo
            ? savedVideos.find((sv) => sv.videoId === activeVideo.videoId)?.aiReason === 'completed'
            : false
        }
        onToggleComplete={
          activeVideo
            ? () => {
                const currentDone =
                  savedVideos.find((sv) => sv.videoId === activeVideo.videoId)?.aiReason === 'completed';
                void toggleVideoCompleted(activeVideo.videoId, !currentDone);
              }
            : undefined
        }
        onVideoEnded={() => {
          if (activeVideo) {
            const currentDone =
              savedVideos.find((sv) => sv.videoId === activeVideo.videoId)?.aiReason === 'completed';
            if (!currentDone) {
              void toggleVideoCompleted(activeVideo.videoId, true);
            }
          }
        }}
      />

      <section>
        <h2 className="font-display text-lg font-bold mb-3 text-light-on-surface dark:text-white">
          Saved Resumes ({savedResumes.length})
        </h2>
        {savedResumes.length === 0 ? (
          <div className="p-6 rounded-3xl bg-white dark:bg-[#110A2B]/92 border border-light-outline-variant dark:border-violet-400/25 text-sm text-light-on-surface-variant dark:text-[#AFA4D6]">
            No saved resumes yet. Open the{' '}
            <button type="button" onClick={() => navigate('/resume-builder')} className="text-violet-600 dark:text-fuchsia-300 font-semibold hover:underline cursor-pointer">
              Resume Builder
            </button>{' '}
            to create your first draft.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {savedResumes.map((r) => (
              <div key={r.id} className="p-5 rounded-3xl bg-white dark:bg-[#110A2B]/92 border border-light-outline-variant dark:border-violet-400/25 flex flex-col">
                <p className="text-xs text-light-on-surface-variant dark:text-[#AFA4D6] mb-1">{r.experienceLevel} · {r.templateId}</p>
                <p className="font-display font-bold text-sm mb-1 text-light-on-surface dark:text-white">{r.title}</p>
                <p className="text-xs text-light-on-surface-variant dark:text-[#AFA4D6] mb-4">{r.roleCategory}</p>
                <div className="mt-auto flex items-center justify-between text-xs pt-3 border-t border-light-outline-variant dark:border-white/10">
                  <button type="button" onClick={() => navigate('/resume-builder')} className="text-violet-600 dark:text-fuchsia-300 font-semibold hover:underline cursor-pointer">
                    Edit draft
                  </button>
                  {r.id && (
                    <button type="button" onClick={() => deleteResume(r.id!)} className="text-rose-400 hover:underline cursor-pointer">
                      Delete
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export function ProfilePage() {
  const { user, profile, careers, progressMap, savedVideos, savedResumes, updateUserPreferences } = useApp();
  const [displayName, setDisplayName] = useState(profile?.displayName || user?.displayName || '');
  const [college, setCollege] = useState(profile?.college || '');
  const [graduationYear, setGraduationYear] = useState(profile?.graduationYear || '');
  const [bio, setBio] = useState(profile?.bio || '');
  const [lang, setLang] = useState<VideoLanguage>(profile?.preferredVideoLanguage || 'English');
  const [selectedCareers, setSelectedCareers] = useState<string[]>(profile?.selectedCareers || ['ai-engineer', 'data-analyst']);
  const [selectedLanguages, setSelectedLanguages] = useState<string[]>(profile?.selectedLanguages || ['python', 'sql']);

  if (!user) return <SignInPrompt title="User Profile" />;

  const toggleItem = (list: string[], id: string, setter: (v: string[]) => void) => {
    setter(list.includes(id) ? list.filter((x) => x !== id) : [...list, id].slice(0, 10));
  };

  const completedSkillsCount = Object.values(progressMap).filter((p) => p.status === 'completed').length;
  const initials = (displayName || user.email || 'DL')
    .split(/\s+/)
    .map((p) => p.charAt(0).toUpperCase())
    .slice(0, 2)
    .join('');

  return (
    <div className="max-w-4xl space-y-6">
      {/* Neon Profile Summary Banner (matches Profile & Progress mockup) */}
      <section className="rounded-3xl p-6 border border-violet-400/35 bg-gradient-to-r from-[#1C0D40] via-[#130A32] to-[#270D4A] text-white flex flex-col sm:flex-row sm:items-center justify-between gap-5 shadow-[0_24px_60px_-24px_rgba(168,85,247,0.55)]">
        <div className="flex items-center gap-4">
          <span className="w-16 h-16 rounded-full bg-gradient-to-tr from-fuchsia-500 via-violet-500 to-cyan-400 p-[2.5px] shrink-0 shadow-[0_0_26px_rgba(217,70,239,0.7)]">
            <span className="w-full h-full rounded-full bg-[#130A30] inline-flex items-center justify-center font-display text-xl font-bold">
              {initials}
            </span>
          </span>
          <div>
            <h1 className="font-display text-2xl font-bold">{displayName || 'Student Profile'}</h1>
            <p className="text-xs text-[#CFC6EE] mt-0.5">{user.email} · {profile?.planTier === 'premium' ? 'Premium Plan' : 'Free Plan'}</p>
          </div>
        </div>
        <div className="flex items-center gap-5 text-center">
          <div>
            <p className="font-display text-2xl font-bold tabular-nums">{completedSkillsCount}</p>
            <p className="text-[11px] text-[#CFC6EE]">Skills</p>
          </div>
          <div>
            <p className="font-display text-2xl font-bold tabular-nums">{savedVideos.length}</p>
            <p className="text-[11px] text-[#CFC6EE]">Courses</p>
          </div>
          <div>
            <p className="font-display text-2xl font-bold tabular-nums">{savedResumes.length}</p>
            <p className="text-[11px] text-[#CFC6EE]">Resumes</p>
          </div>
        </div>
      </section>

      <div className="p-6 rounded-3xl bg-white dark:bg-[#110A2B]/92 border border-light-outline-variant dark:border-violet-400/25 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block">
            <span className="text-xs font-medium text-light-on-surface-variant dark:text-[#CFC6EE] block mb-1">Display Name</span>
            <input value={displayName} onChange={(e) => setDisplayName(e.target.value)} className="w-full px-3.5 py-2.5 text-sm border border-light-outline-variant dark:border-violet-400/25 rounded-xl bg-light-background dark:bg-[#18103B] text-light-on-surface dark:text-white" />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-light-on-surface-variant dark:text-[#CFC6EE] block mb-1">Preferred Video Language</span>
            <select value={lang} onChange={(e) => setLang(e.target.value as VideoLanguage)} className="w-full px-3.5 py-2.5 text-sm border border-light-outline-variant dark:border-violet-400/25 rounded-xl bg-light-background dark:bg-[#18103B] text-light-on-surface dark:text-white">
              <option value="English">English</option>
              <option value="Hindi">Hindi</option>
              <option value="Telugu">Telugu</option>
            </select>
          </label>
          <label className="block">
            <span className="text-xs font-medium text-light-on-surface-variant dark:text-[#CFC6EE] block mb-1">College / University</span>
            <input value={college} onChange={(e) => setCollege(e.target.value)} className="w-full px-3.5 py-2.5 text-sm border border-light-outline-variant dark:border-violet-400/25 rounded-xl bg-light-background dark:bg-[#18103B] text-light-on-surface dark:text-white" />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-light-on-surface-variant dark:text-[#CFC6EE] block mb-1">Graduation Year</span>
            <input value={graduationYear} onChange={(e) => setGraduationYear(e.target.value)} placeholder="2027" className="w-full px-3.5 py-2.5 text-sm border border-light-outline-variant dark:border-violet-400/25 rounded-xl bg-light-background dark:bg-[#18103B] text-light-on-surface dark:text-white" />
          </label>
        </div>
        <label className="block">
          <span className="text-xs font-medium text-light-on-surface-variant dark:text-[#CFC6EE] block mb-1">Short Bio</span>
          <textarea rows={2} value={bio} onChange={(e) => setBio(e.target.value)} className="w-full px-3.5 py-2.5 text-sm border border-light-outline-variant dark:border-violet-400/25 rounded-xl bg-light-background dark:bg-[#18103B] text-light-on-surface dark:text-white" />
        </label>

        <div>
          <span className="text-xs font-medium text-light-on-surface-variant dark:text-[#CFC6EE] block mb-2">Target Career Roles (up to 10)</span>
          <div className="flex flex-wrap gap-2">
            {careers.slice(0, 12).map((c) => {
              const active = selectedCareers.includes(c.id);
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => toggleItem(selectedCareers, c.id, setSelectedCareers)}
                  className={`px-3 py-1.5 text-xs rounded-xl border cursor-pointer transition-colors ${
                    active
                      ? 'sidebar-active-glow text-white border-transparent'
                      : 'border-light-outline-variant dark:border-violet-400/25 text-light-on-surface-variant dark:text-[#CFC6EE] hover:border-fuchsia-400'
                  }`}
                >
                  {c.title}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <span className="text-xs font-medium text-light-on-surface-variant dark:text-[#CFC6EE] block mb-2">Languages You’re Learning</span>
          <div className="flex flex-wrap gap-2">
            {PROGRAMMING_LANGUAGES.map((l) => {
              const active = selectedLanguages.includes(l.id);
              return (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => toggleItem(selectedLanguages, l.id, setSelectedLanguages)}
                  className={`px-3 py-1.5 text-xs rounded-xl border cursor-pointer transition-colors ${
                    active
                      ? 'sidebar-active-glow text-white border-transparent'
                      : 'border-light-outline-variant dark:border-violet-400/25 text-light-on-surface-variant dark:text-[#CFC6EE] hover:border-fuchsia-400'
                  }`}
                >
                  {l.name}
                </button>
              );
            })}
          </div>
        </div>

        <div className="pt-2 border-t border-light-outline-variant dark:border-violet-400/20">
          <span className="text-xs font-medium text-light-on-surface-variant dark:text-[#CFC6EE] block mb-2.5">Appearance Theme (Default: Dark Mode)</span>
          <ThemeSwitcher compact={false} />
        </div>

        <button
          type="button"
          onClick={() =>
            updateUserPreferences({
              displayName,
              college,
              graduationYear,
              bio,
              preferredVideoLanguage: lang,
              selectedCareers,
              selectedLanguages,
            })
          }
          className="px-6 py-2.5 text-sm font-bold text-white explore-cta rounded-full hover:brightness-110 cursor-pointer"
        >
          Save Preferences
        </button>
      </div>
    </div>
  );
}
