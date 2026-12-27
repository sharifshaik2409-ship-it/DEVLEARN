import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, ExternalLink, FileText, Play, Trash2, Video } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PROGRAMMING_LANGUAGES } from '../data/languages';
import { YouTubePlayerModal, type PlayableVideo } from '../components/YouTubePlayerModal';
import type { VideoLanguage } from '../types';

function SignInPrompt({ title }: { title: string }) {
  const { navigate } = useApp();
  return (
    <div className="max-w-lg mx-auto py-16 text-center">
      <h1 className="font-display text-2xl font-semibold mb-2">{title}</h1>
      <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mb-6">
        Sign in to keep your roadmap progress, saved YouTube tutorials, resumes, and interview practice isolated and synced to your account.
      </p>
      <button
        type="button"
        onClick={() => navigate('/login')}
        className="px-5 py-2.5 text-sm font-medium bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container hover:opacity-90 rounded-lg cursor-pointer"
      >
        Sign in to DEVPATH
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
      {/* Top Greeting Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-light-on-surface dark:text-dark-on-surface">
            Welcome back, {profile?.displayName || user.displayName || 'Student'}
          </h1>
          <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
            {preferredLanguage} track · {profile?.planTier === 'premium' ? 'Premium Plan' : 'Free Plan'} · Overview of your career progress
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate('/roadmaps')}
            className="px-4 py-2 text-xs font-semibold bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container rounded-full hover:opacity-90 cursor-pointer"
          >
            Open Roadmaps
          </button>
          <button
            type="button"
            onClick={() => navigate('/profile')}
            className="px-4 py-2 text-xs font-medium border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low rounded-full hover:border-slate-400 cursor-pointer"
          >
            Preferences
          </button>
        </div>
      </div>

      {/* Hero Wallet Card + Bento KPI Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Career Readiness Hero Card */}
        <div className="xl:col-span-5 rounded-xl p-6 bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mb-3">
              <span>Career Readiness Balance</span>
              <span className="font-mono text-light-tertiary dark:text-dark-tertiary tabular-nums">{doneActiveSkills}/{totalActiveSkills || 1} skills</span>
            </div>
            <div className="flex items-baseline gap-2">
              <p className="font-display text-4xl sm:text-5xl font-bold tracking-tight tabular-nums text-light-on-surface dark:text-dark-on-surface">
                {readinessPct}%
              </p>
              <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">overall ready</span>
            </div>
            <div className="mt-4 h-2 w-full bg-light-surface-container dark:bg-dark-surface-container rounded-full overflow-hidden">
              <div
                className="h-full bg-light-tertiary-container dark:bg-dark-tertiary rounded-full transition-all duration-300"
                style={{ width: `${Math.max(4, readinessPct)}%` }}
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5 mt-6">
            <button
              type="button"
              onClick={() => navigate('/academy')}
              className="py-2.5 px-2 rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-[11px] font-semibold flex flex-col items-center gap-1 hover:border-light-secondary dark:hover:border-dark-secondary transition-colors cursor-pointer"
            >
              <Video className="w-4 h-4 text-light-secondary dark:text-dark-secondary" />
              <span>Courses</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/resume-builder')}
              className="py-2.5 px-2 rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-[11px] font-semibold flex flex-col items-center gap-1 hover:border-light-tertiary dark:hover:border-dark-tertiary transition-colors cursor-pointer"
            >
              <FileText className="w-4 h-4 text-light-tertiary dark:text-dark-tertiary" />
              <span>Resume</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/assistant')}
              className="py-2.5 px-2 rounded-lg bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container hover:opacity-90 text-[11px] font-semibold flex flex-col items-center gap-1 transition-opacity cursor-pointer"
            >
              <ArrowRight className="w-4 h-4" />
              <span>AI Coach</span>
            </button>
          </div>
        </div>

        {/* KPI Stat Cards */}
        <div className="xl:col-span-7 grid grid-cols-2 gap-4">
          <div className="p-5 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col justify-between">
            <div className="w-9 h-9 rounded-lg bg-light-tertiary-container dark:bg-dark-tertiary-container text-light-on-tertiary-container dark:text-dark-on-tertiary-container flex items-center justify-center mb-4">
              <CheckCircle2 className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">Completed Skills</p>
              <p className="font-display text-3xl font-bold tabular-nums mt-0.5 text-light-on-surface dark:text-dark-on-surface">
                {completedSkills.length}
              </p>
            </div>
          </div>
          <div className="p-5 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col justify-between">
            <div className="w-9 h-9 rounded-lg bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container flex items-center justify-center mb-4">
              <Play className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">In Progress</p>
              <p className="font-display text-3xl font-bold tabular-nums mt-0.5 text-light-on-surface dark:text-dark-on-surface">
                {inProgressSkills.length}
              </p>
            </div>
          </div>
          <div className="p-5 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col justify-between">
            <div className="w-9 h-9 rounded-lg bg-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center mb-4">
              <Video className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">Saved Courses</p>
              <p className="font-display text-3xl font-bold tabular-nums mt-0.5 text-light-on-surface dark:text-dark-on-surface">
                {savedVideos.length}
              </p>
            </div>
          </div>
          <div className="p-5 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col justify-between">
            <div className="w-9 h-9 rounded-lg bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container flex items-center justify-center mb-4">
              <FileText className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">Saved Resumes</p>
              <p className="font-display text-3xl font-bold tabular-nums mt-0.5 text-light-on-surface dark:text-dark-on-surface">
                {savedResumes.length}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Active Career "Sub-Account" Cards */}
      <section>
        <div className="flex items-center justify-between mb-3.5">
          <h2 className="font-display text-base font-bold text-light-on-surface dark:text-dark-on-surface">My Career Tracks</h2>
          <button type="button" onClick={() => navigate('/careers')} className="text-xs font-medium text-light-secondary dark:text-dark-secondary hover:underline cursor-pointer">
            Browse all 20 roles →
          </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {activeCareers.map((career, idx) => {
            const done = career.roadmap.filter((s) => progressMap[s.id]?.status === 'completed').length;
            const pct = career.roadmap.length ? Math.round((done / career.roadmap.length) * 100) : 0;
            const nextSkill = career.roadmap.find((s) => progressMap[s.id]?.status !== 'completed') || career.roadmap[0];
            return (
              <div key={career.id} className="wallet-card p-5 bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant">
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div>
                    <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">{career.category}</p>
                    <button type="button" onClick={() => navigate(`/careers/${career.id}`)} className="font-display text-lg font-bold text-light-on-surface dark:text-dark-on-surface hover:text-blue-600 cursor-pointer">
                      {career.title}
                    </button>
                  </div>
                  <span className={`font-mono text-sm font-bold px-2.5 py-1 rounded-xl tabular-nums ${
                    idx % 2 === 0
                      ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                      : 'bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300'
                  }`}>
                    {pct}%
                  </span>
                </div>
                <div className="h-2 bg-light-surface-container dark:bg-dark-surface-container rounded-full overflow-hidden mb-3.5">
                  <div
                    className={`h-full rounded-full transition-all ${idx % 2 === 0 ? 'bg-emerald-500' : 'bg-blue-600'}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <div className="flex items-center justify-between gap-2 text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  <span>{done}/{career.roadmap.length} topics done</span>
                  {nextSkill && (
                    <button type="button" onClick={() => navigate(`/skill/${nextSkill.id}`)} className="text-light-on-surface dark:text-dark-on-surface font-semibold inline-flex items-center gap-1 hover:text-blue-600 cursor-pointer truncate">
                      Next: {nextSkill.title} <ArrowRight className="w-3 h-3 shrink-0" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Ledger-Style Activity Feed & Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 wallet-card p-6 bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-base font-bold">Recent Activity</h2>
            <button type="button" onClick={() => navigate('/progress')} className="text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer">
              View all
            </button>
          </div>
          {activities.length === 0 ? (
            <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant py-4">
              Complete a roadmap skill, save a course, or build a resume to see your learning ledger here.
            </p>
          ) : (
            <ul className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
              {activities.slice(0, 7).map((a) => (
                <li key={a.id} className="py-3 flex items-center justify-between gap-4">
                  <button
                    type="button"
                    onClick={() => a.href && navigate(a.href)}
                    className="flex items-center gap-3 min-w-0 text-left cursor-pointer group"
                  >
                    <span className="w-8 h-8 rounded-xl bg-light-surface-container dark:bg-dark-surface-container text-slate-600 dark:text-slate-300 flex items-center justify-center shrink-0">
                      <CheckCircle2 className="w-4 h-4" />
                    </span>
                    <span className="text-sm text-slate-700 dark:text-slate-200 group-hover:text-blue-600 truncate">
                      {a.label}
                    </span>
                  </button>
                  <span className="text-xs font-mono text-slate-400 shrink-0 tabular-nums">
                    {a.createdAt ? a.createdAt.slice(0, 10) : 'Today'}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="lg:col-span-5 wallet-card p-6 bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant space-y-2.5">
          <h2 className="font-display text-base font-bold mb-3">Quick Shortcuts</h2>
          <button type="button" onClick={() => navigate('/academy')} className="w-full text-left px-4 py-3 text-sm rounded-2xl bg-[#F3F5F8] dark:bg-[#0D1320] hover:bg-slate-200/70 dark:hover:bg-slate-800 flex items-center justify-between cursor-pointer transition-colors">
            <span className="inline-flex items-center gap-2.5 font-medium"><Video className="w-4 h-4 text-blue-600" /> Full {preferredLanguage} courses</span>
            <ArrowRight className="w-4 h-4 text-slate-400" />
          </button>
          <button type="button" onClick={() => navigate('/resumes')} className="w-full text-left px-4 py-3 text-sm rounded-2xl bg-[#F3F5F8] dark:bg-[#0D1320] hover:bg-slate-200/70 dark:hover:bg-slate-800 flex items-center justify-between cursor-pointer transition-colors">
            <span className="inline-flex items-center gap-2.5 font-medium"><FileText className="w-4 h-4 text-emerald-600" /> Resume slideshow & ATS check</span>
            <ArrowRight className="w-4 h-4 text-slate-400" />
          </button>
          <button type="button" onClick={() => navigate('/interviews')} className="w-full text-left px-4 py-3 text-sm rounded-2xl bg-[#F3F5F8] dark:bg-[#0D1320] hover:bg-slate-200/70 dark:hover:bg-slate-800 flex items-center justify-between cursor-pointer transition-colors">
            <span className="inline-flex items-center gap-2.5 font-medium"><CheckCircle2 className="w-4 h-4 text-violet-600" /> Product & service interviews</span>
            <ArrowRight className="w-4 h-4 text-slate-400" />
          </button>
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
        <h1 className="font-display text-2xl font-bold tracking-tight">My Learning Progress</h1>
        <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
          Track skill completion across every DEVPATH career pathway. Changes save immediately to Firestore.
        </p>
      </div>
      <div className="space-y-4">
        {careers.map((career) => {
          const done = career.roadmap.filter((s) => progressMap[s.id]?.status === 'completed').length;
          const pct = career.roadmap.length ? Math.round((done / career.roadmap.length) * 100) : 0;
          return (
            <div key={career.id} className="p-5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant">
              <div className="flex items-center justify-between gap-4 mb-3">
                <div>
                  <button type="button" onClick={() => navigate(`/careers/${career.id}`)} className="font-display font-semibold hover:text-blue-600 cursor-pointer">
                    {career.title}
                  </button>
                  <p className="text-xs text-slate-500">{career.category}</p>
                </div>
                <span className="font-mono text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                  {done}/{career.roadmap.length} ({pct}%)
                </span>
              </div>
              <div className="h-1.5 bg-light-surface-container dark:bg-dark-surface-container rounded-full overflow-hidden mb-4">
                <div className="h-full bg-blue-600 transition-all" style={{ width: `${pct}%` }} />
              </div>
              <div className="flex flex-wrap gap-2">
                {career.roadmap.map((skill) => {
                  const isDone = progressMap[skill.id]?.status === 'completed';
                  return (
                    <button
                      key={skill.id}
                      type="button"
                      onClick={() => setSkillProgress(career.id, skill.id, skill.title, isDone ? 'not_started' : 'completed')}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-lg border cursor-pointer transition-colors ${
                        isDone
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-950/30 dark:border-emerald-900 dark:text-emerald-300'
                          : 'border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:border-light-primary dark:hover:border-dark-primary'
                      }`}
                    >
                      <CheckCircle2 className={`w-3.5 h-3.5 ${isDone ? 'text-emerald-600' : 'text-slate-300 dark:text-slate-600'}`} />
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
        <h1 className="font-display text-2xl font-bold tracking-tight">Saved Resources</h1>
        <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
          Your bookmarked YouTube tutorials and saved resume drafts.
        </p>
      </div>

      <section>
        <h2 className="font-display text-lg font-semibold mb-3">Saved YouTube Tutorials ({savedVideos.length})</h2>
        {savedVideos.length === 0 ? (
          <div className="p-6 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-sm text-slate-500">
            No saved videos yet. Browse the{' '}
            <button type="button" onClick={() => navigate('/academy')} className="text-blue-600 hover:underline cursor-pointer">
              YouTube Learning Academy
            </button>{' '}
            to save tutorials.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {savedVideos.map((v) => {
              const done = v.aiReason === 'completed';
              return (
                <div key={v.videoId} className="p-4 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col">
                  <p className="text-[11px] text-slate-500 mb-1">{v.language} · {v.level}</p>
                  <p className="font-semibold text-sm line-clamp-2 mb-1">{v.title}</p>
                  <p className="text-xs text-slate-500 mb-4">{v.channelTitle}</p>
                  <div className="mt-auto flex items-center justify-between text-xs pt-2 border-t border-light-outline-variant dark:border-dark-outline-variant">
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setActiveVideo(v)}
                        className="text-light-secondary dark:text-dark-secondary font-medium hover:underline inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Play className="w-3 h-3" /> Watch
                      </button>
                      <a href={v.videoUrl} target="_blank" rel="noopener noreferrer" className="text-slate-500 hover:text-slate-900 dark:hover:text-white inline-flex items-center gap-0.5">
                        YouTube <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                    <div className="flex items-center gap-3">
                      <button type="button" onClick={() => toggleVideoCompleted(v.videoId, !done)} className={`cursor-pointer ${done ? 'text-emerald-600 font-medium' : 'text-slate-500'}`}>
                        {done ? 'Completed' : 'Mark done'}
                      </button>
                      <button type="button" onClick={() => removeSavedVideo(v.videoId)} aria-label="Remove video" className="text-slate-400 hover:text-rose-600 cursor-pointer">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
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
        <h2 className="font-display text-lg font-semibold mb-3">Saved Resumes ({savedResumes.length})</h2>
        {savedResumes.length === 0 ? (
          <div className="p-6 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-sm text-slate-500">
            No saved resumes yet. Open the{' '}
            <button type="button" onClick={() => navigate('/resume-builder')} className="text-blue-600 hover:underline cursor-pointer">
              Resume Builder
            </button>{' '}
            to create your first draft.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {savedResumes.map((r) => (
              <div key={r.id} className="p-5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col">
                <p className="text-[11px] text-slate-500 mb-1">{r.experienceLevel} · {r.templateId}</p>
                <p className="font-semibold text-sm mb-1">{r.title}</p>
                <p className="text-xs text-slate-500 mb-4">{r.roleCategory}</p>
                <div className="mt-auto flex items-center justify-between text-xs pt-2 border-t border-light-outline-variant dark:border-dark-outline-variant">
                  <button type="button" onClick={() => navigate('/resume-builder')} className="text-blue-600 hover:underline cursor-pointer">
                    Edit draft
                  </button>
                  {r.id && (
                    <button type="button" onClick={() => deleteResume(r.id!)} className="text-rose-600 hover:underline cursor-pointer">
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
  const { user, profile, careers, updateUserPreferences } = useApp();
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

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight">Profile & Learning Preferences</h1>
        <p className="text-xs text-slate-500 mt-1">{user.email} · Plan: {profile?.planTier || 'free'}</p>
      </div>
      <div className="p-6 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block">
            <span className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant block mb-1">Display Name</span>
            <input value={displayName} onChange={(e) => setDisplayName(e.target.value)} className="w-full px-3 py-2 text-sm border border-light-outline-variant dark:border-dark-outline-variant rounded-lg bg-[#FAFAFA] dark:bg-[#0D1320]" />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant block mb-1">Preferred Video Language</span>
            <select value={lang} onChange={(e) => setLang(e.target.value as VideoLanguage)} className="w-full px-3 py-2 text-sm border border-light-outline-variant dark:border-dark-outline-variant rounded-lg bg-[#FAFAFA] dark:bg-[#0D1320]">
              <option value="English">English</option>
              <option value="Hindi">Hindi</option>
              <option value="Telugu">Telugu</option>
            </select>
          </label>
          <label className="block">
            <span className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant block mb-1">College / University</span>
            <input value={college} onChange={(e) => setCollege(e.target.value)} className="w-full px-3 py-2 text-sm border border-light-outline-variant dark:border-dark-outline-variant rounded-lg bg-[#FAFAFA] dark:bg-[#0D1320]" />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant block mb-1">Graduation Year</span>
            <input value={graduationYear} onChange={(e) => setGraduationYear(e.target.value)} placeholder="2027" className="w-full px-3 py-2 text-sm border border-light-outline-variant dark:border-dark-outline-variant rounded-lg bg-[#FAFAFA] dark:bg-[#0D1320]" />
          </label>
        </div>
        <label className="block">
          <span className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant block mb-1">Short Bio</span>
          <textarea rows={2} value={bio} onChange={(e) => setBio(e.target.value)} className="w-full px-3 py-2 text-sm border border-light-outline-variant dark:border-dark-outline-variant rounded-lg bg-[#FAFAFA] dark:bg-[#0D1320]" />
        </label>

        <div>
          <span className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant block mb-2">Target Career Roles (up to 10)</span>
          <div className="flex flex-wrap gap-2">
            {careers.slice(0, 12).map((c) => {
              const active = selectedCareers.includes(c.id);
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => toggleItem(selectedCareers, c.id, setSelectedCareers)}
                  className={`px-3 py-1 text-xs rounded-lg border cursor-pointer ${
                    active ? 'bg-blue-600 text-white border-blue-600' : 'border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant'
                  }`}
                >
                  {c.title}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <span className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant block mb-2">Languages You’re Learning</span>
          <div className="flex flex-wrap gap-2">
            {PROGRAMMING_LANGUAGES.map((l) => {
              const active = selectedLanguages.includes(l.id);
              return (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => toggleItem(selectedLanguages, l.id, setSelectedLanguages)}
                  className={`px-3 py-1 text-xs rounded-lg border cursor-pointer ${
                    active ? 'bg-slate-900 text-white border-slate-900 dark:bg-blue-600 dark:border-blue-600' : 'border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant'
                  }`}
                >
                  {l.name}
                </button>
              );
            })}
          </div>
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
          className="px-5 py-2.5 text-sm font-medium bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container hover:opacity-90 rounded-lg cursor-pointer"
        >
          Save Preferences
        </button>
      </div>
    </div>
  );
}
