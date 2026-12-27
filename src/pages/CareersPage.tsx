import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Circle,
  Clock,
  ExternalLink,
  Search,
  Video,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CAREER_CATEGORIES } from '../data/careers';
import { PROGRAMMING_LANGUAGES } from '../data/languages';
import { INTERVIEW_QUESTIONS, RESUME_SAMPLES } from '../data/interviewsAndResumes';

export function CareersPage() {
  const { careers, navigate, progressMap } = useApp();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return careers.filter((c) => {
      const catOk = category === 'All' || c.category === category;
      const qOk =
        !q ||
        c.title.toLowerCase().includes(q) ||
        c.tagline.toLowerCase().includes(q) ||
        c.requiredSkills.some((s) => s.toLowerCase().includes(q));
      return catOk && qOk;
    });
  }, [careers, search, category]);

  return (
    <div className="max-w-[1200px] mx-auto px-6 py-12">
      <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-light-on-surface dark:text-dark-on-surface">
            Explore Career Pathways
          </h1>
          <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-2">
            {careers.length} role-specific pathways covering software, data, AI, cloud, security, mobile, design, product, and databases.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('/compare')}
          className="px-4 py-2 text-xs font-medium border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low rounded-lg hover:border-slate-400 transition-colors cursor-pointer"
        >
          Compare two careers
        </button>
      </div>

      <div className="flex flex-col md:flex-row gap-4 mb-6">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search role or skill..."
            aria-label="Search career roles"
            className="w-full pl-10 pr-4 py-2 text-sm bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg"
          />
        </div>
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {CAREER_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                category === cat
                  ? 'bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container'
                  : 'bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="p-12 text-center border border-light-outline-variant dark:border-dark-outline-variant rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low">
          <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">No career roles match your filter.</p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setCategory('All');
            }}
            className="mt-3 text-xs font-medium text-light-secondary dark:text-dark-secondary hover:underline cursor-pointer"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((career) => {
            const doneCount = career.roadmap.filter((s) => progressMap[s.id]?.status === 'completed').length;
            const pct = career.roadmap.length ? Math.round((doneCount / career.roadmap.length) * 100) : 0;
            return (
              <button
                key={career.id}
                type="button"
                onClick={() => navigate(`/careers/${career.id}`)}
                className="text-left p-6 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary/60 transition-colors flex flex-col cursor-pointer"
              >
                <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mb-2">
                  {career.category} · {career.estimatedDuration}
                  {career.isNonProgramming ? ' · Non-coding track' : ''}
                </p>
                <h2 className="font-display text-lg font-semibold text-light-on-surface dark:text-dark-on-surface mb-2">
                  {career.title}
                </h2>
                <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed flex-1">
                  {career.tagline}
                </p>
                <div className="mt-5 pt-3 border-t border-light-outline-variant dark:border-dark-outline-variant space-y-2">
                  <div className="flex items-center justify-between text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    <span>{career.roadmap.length} skills</span>
                    <span className="font-mono tabular-nums">{pct}% complete</span>
                  </div>
                  <div className="h-1.5 w-full bg-light-surface-container dark:bg-dark-surface-container rounded-full overflow-hidden">
                    <div className="h-full bg-blue-600 dark:bg-blue-500 transition-all" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function CareerDetailsPage({ careerId }: { careerId: string }) {
  const { careers, navigate, progressMap, setSkillProgress, preferredLanguage } = useApp();
  const career = careers.find((c) => c.id === careerId);

  if (!career) {
    return (
      <div className="max-w-[900px] mx-auto px-6 py-16 text-center">
        <h1 className="font-display text-2xl font-semibold mb-2">Career not found</h1>
        <p className="text-sm text-slate-500 mb-6">This pathway does not exist or was removed.</p>
        <button
          type="button"
          onClick={() => navigate('/careers')}
          className="px-4 py-2 text-sm font-medium bg-blue-600 text-white rounded-lg cursor-pointer"
        >
          Back to Careers
        </button>
      </div>
    );
  }

  const completedCount = career.roadmap.filter((s) => progressMap[s.id]?.status === 'completed').length;
  const pct = career.roadmap.length ? Math.round((completedCount / career.roadmap.length) * 100) : 0;
  const relatedLanguages = PROGRAMMING_LANGUAGES.filter((l) => career.languages.includes(l.id));
  const relatedQuestions = INTERVIEW_QUESTIONS.filter((q) => q.careerId === career.id);
  const matchingResume = RESUME_SAMPLES.find(
    (r) => r.roleCategory.toLowerCase() === career.title.toLowerCase()
  );

  const groupedStages = (['Beginner', 'Intermediate', 'Advanced'] as const).map((level) => ({
    level,
    skills: career.roadmap.filter((s) => s.level === level),
  }));

  return (
    <div className="max-w-[1100px] mx-auto px-6 py-10">
      <button
        type="button"
        onClick={() => navigate('/careers')}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 dark:hover:text-white mb-6 cursor-pointer"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        All careers
      </button>

      <div className="pb-8 border-b border-light-outline-variant dark:border-dark-outline-variant grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8">
          <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mb-2">
            {career.category} · Est. {career.estimatedDuration} · Verified {career.lastVerified}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-light-on-surface dark:text-dark-on-surface mb-3">
            {career.title}
          </h1>
          <p className="text-base text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed mb-5">
            {career.overview}
          </p>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() =>
                navigate(`/academy?career=${encodeURIComponent(career.id)}&lang=${encodeURIComponent(preferredLanguage)}`)
              }
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container hover:opacity-90 rounded-lg cursor-pointer"
            >
              <Video className="w-3.5 h-3.5" />
              Watch Tutorials ({preferredLanguage})
            </button>
            <a
              href={career.roadmapShUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low rounded-lg hover:border-slate-400"
            >
              roadmap.sh Reference <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
        <div className="lg:col-span-4 p-5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant">
          <div className="flex items-center justify-between text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mb-2">
            <span>Your Roadmap Progress</span>
            <span className="font-mono font-semibold text-light-on-surface dark:text-dark-on-surface tabular-nums">{pct}%</span>
          </div>
          <div className="h-2 bg-light-surface-container dark:bg-dark-surface-container rounded-full overflow-hidden mb-3">
            <div className="h-full bg-blue-600 transition-all" style={{ width: `${pct}%` }} />
          </div>
          <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
            {completedCount} of {career.roadmap.length} roadmap stages completed.
          </p>
        </div>
      </div>

      {/* Responsibilities & Tools */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 py-10 border-b border-light-outline-variant dark:border-dark-outline-variant">
        <div>
          <h2 className="font-display text-lg font-semibold mb-3">Typical Responsibilities</h2>
          <ul className="space-y-2 text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {career.responsibilities.map((r) => (
              <li key={r} className="leading-relaxed">· {r}</li>
            ))}
          </ul>
        </div>
        <div className="space-y-5">
          <div>
            <h2 className="font-display text-lg font-semibold mb-2">Core Technologies & Tools</h2>
            <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
              {[...career.technologies, ...career.tools].join(' · ')}
            </p>
          </div>
          <div>
            <h3 className="text-sm font-semibold mb-2">Recommended Programming Languages</h3>
            {relatedLanguages.length === 0 ? (
              <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Non-programming track — coding is optional for this career pathway.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {relatedLanguages.map((lang) => (
                  <button
                    key={lang.id}
                    type="button"
                    onClick={() => navigate(`/languages/${lang.id}`)}
                    className="px-3 py-1.5 text-xs font-medium rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low hover:border-light-primary dark:hover:border-dark-primary transition-colors cursor-pointer"
                  >
                    {lang.name}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Interactive Roadmap by Level */}
      <section className="py-10 border-b border-light-outline-variant dark:border-dark-outline-variant">
        <h2 className="font-display text-2xl font-semibold mb-2">Interactive Learning Roadmap</h2>
        <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mb-6">
          Click any skill to open its dedicated learning page with subtopics, official docs, exercises, and multilingual tutorials.
        </p>
        <div className="space-y-8">
          {groupedStages.map(
            ({ level, skills }) =>
              skills.length > 0 && (
                <div key={level}>
                  <h3 className="text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant mb-3">
                    {level} Level
                  </h3>
                  <div className="space-y-3">
                    {skills.map((skill) => {
                      const status = progressMap[skill.id]?.status || 'not_started';
                      const isDone = status === 'completed';
                      return (
                        <div
                          key={skill.id}
                          className="p-5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                        >
                          <div className="flex items-start gap-3 min-w-0">
                            <button
                              type="button"
                              onClick={() =>
                                setSkillProgress(
                                  career.id,
                                  skill.id,
                                  skill.title,
                                  isDone ? 'not_started' : 'completed'
                                )
                              }
                              className={`mt-0.5 shrink-0 cursor-pointer ${
                                isDone
                                  ? 'text-emerald-600 dark:text-emerald-400'
                                  : 'text-slate-300 dark:text-slate-600 hover:text-blue-600'
                              }`}
                              aria-label={isDone ? `Mark ${skill.title} incomplete` : `Mark ${skill.title} complete`}
                            >
                              {isDone ? <CheckCircle2 className="w-5 h-5" /> : <Circle className="w-5 h-5" />}
                            </button>
                            <div className="min-w-0">
                              <button
                                type="button"
                                onClick={() => navigate(`/skill/${skill.id}`)}
                                className="font-display text-base font-semibold text-light-on-surface dark:text-dark-on-surface hover:text-blue-600 dark:hover:text-blue-400 text-left cursor-pointer"
                              >
                                {skill.title}
                              </button>
                              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1 flex flex-wrap items-center gap-x-2">
                                <span className="inline-flex items-center gap-1">
                                  <Clock className="w-3 h-3" /> {skill.estimatedHours}
                                </span>
                                <span>·</span>
                                <span>{skill.subtopics.slice(0, 4).join(', ')}</span>
                              </p>
                              <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1.5">{skill.summary}</p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => navigate(`/skill/${skill.id}`)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium border border-light-outline-variant dark:border-dark-outline-variant rounded-lg hover:border-light-primary dark:hover:border-dark-primary shrink-0 whitespace-nowrap cursor-pointer"
                          >
                            Learn skill <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )
          )}
        </div>
      </section>

      {/* Projects, Docs, Resume, Interviews, Related */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 py-10">
        <div>
          <h2 className="font-display text-lg font-semibold mb-4">Recommended Portfolio Projects</h2>
          <div className="space-y-3">
            {career.projects.map((p) => (
              <div key={p.title} className="p-4 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant">
                <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1">
                  {p.level} · {p.stack.join(', ')}
                </p>
                <p className="font-semibold text-sm text-light-on-surface dark:text-dark-on-surface">{p.title}</p>
                <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">{p.description}</p>
              </div>
            ))}
          </div>
        </div>
        <div className="space-y-6">
          <div>
            <h2 className="font-display text-lg font-semibold mb-3">Official Documentation & Sources</h2>
            <ul className="space-y-2">
              {career.docs.map((d) => (
                <li key={d.url}>
                  <a
                    href={d.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-sm text-light-secondary dark:text-dark-secondary hover:underline"
                  >
                    {d.label} <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                  <span className="text-xs text-slate-400 ml-2">{d.source}</span>
                </li>
              ))}
            </ul>
          </div>

          {matchingResume && (
            <div className="p-5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant">
              <h3 className="font-semibold text-sm mb-1">Sample Resume for {career.title}</h3>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mb-3">
                {matchingResume.experienceLevel} · {matchingResume.designType} · {matchingResume.formatInfo}
              </p>
              <button
                type="button"
                onClick={() => navigate(`/resume-builder?sample=${encodeURIComponent(matchingResume.id)}`)}
                className="text-xs font-medium text-light-secondary dark:text-dark-secondary hover:underline cursor-pointer"
              >
                Use this template in Resume Builder →
              </button>
            </div>
          )}

          {relatedQuestions.length > 0 && (
            <div>
              <h3 className="font-semibold text-sm mb-2">Interview Preparation</h3>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mb-2">
                {relatedQuestions.length} role-specific practice questions available.
              </p>
              <button
                type="button"
                onClick={() => navigate(`/interviews?career=${encodeURIComponent(career.id)}`)}
                className="text-xs font-medium text-light-secondary dark:text-dark-secondary hover:underline cursor-pointer"
              >
                Practice {career.title} interviews →
              </button>
            </div>
          )}

          <div>
            <h3 className="font-semibold text-sm mb-2">Related Career Roles</h3>
            <div className="flex flex-wrap gap-2">
              {career.relatedRoles.map((rid) => {
                const rc = careers.find((c) => c.id === rid);
                if (!rc) return null;
                return (
                  <button
                    key={rid}
                    type="button"
                    onClick={() => navigate(`/careers/${rid}`)}
                    className="px-3 py-1.5 text-xs font-medium rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low hover:border-light-primary dark:hover:border-dark-primary cursor-pointer"
                  >
                    {rc.title}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
