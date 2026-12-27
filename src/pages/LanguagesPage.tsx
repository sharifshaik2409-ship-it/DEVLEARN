import React, { useMemo, useState } from 'react';
import { ArrowLeft, ExternalLink, Search, Video } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PROGRAMMING_LANGUAGES } from '../data/languages';

export function LanguagesPage() {
  const { navigate } = useApp();
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return PROGRAMMING_LANGUAGES.filter(
      (l) =>
        !q ||
        l.name.toLowerCase().includes(q) ||
        l.paradigm.toLowerCase().includes(q) ||
        l.applications.some((a) => a.toLowerCase().includes(q))
    );
  }, [search]);

  return (
    <div className="max-w-[1200px] mx-auto px-6 py-12">
      <div className="mb-8">
        <h1 className="font-display text-3xl font-bold tracking-tight text-light-on-surface dark:text-dark-on-surface">
          Programming Languages
        </h1>
        <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-2">
          Explore all 13 core languages with staged learning roadmaps, official documentation, projects, and accurate career connections.
        </p>
      </div>

      <div className="relative max-w-md mb-8">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search language or use case..."
          aria-label="Search programming languages"
          className="w-full pl-10 pr-4 py-2 text-sm bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filtered.map((lang) => (
          <button
            key={lang.id}
            type="button"
            onClick={() => navigate(`/languages/${lang.id}`)}
            className="text-left p-6 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary/60 transition-colors flex flex-col cursor-pointer"
          >
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mb-2">{lang.paradigm}</p>
            <h2 className="font-display text-xl font-semibold text-light-on-surface dark:text-dark-on-surface mb-2">
              {lang.name}
            </h2>
            <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed flex-1">
              {lang.tagline}
            </p>
            <div className="mt-4 pt-3 border-t border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              <span>{lang.relatedCareers.length} connected career roles</span>
              <span className="text-light-secondary dark:text-dark-secondary font-medium">View guide</span>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}

export function LanguageDetailsPage({ languageId }: { languageId: string }) {
  const { careers, navigate, preferredLanguage } = useApp();
  const lang = PROGRAMMING_LANGUAGES.find((l) => l.id === languageId);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  if (!lang) {
    return (
      <div className="max-w-[900px] mx-auto px-6 py-16 text-center">
        <h1 className="font-display text-2xl font-semibold mb-3">Language not found</h1>
        <button
          type="button"
          onClick={() => navigate('/languages')}
          className="px-4 py-2 text-sm font-medium bg-blue-600 text-white rounded-lg cursor-pointer"
        >
          Back to Languages
        </button>
      </div>
    );
  }

  const connectedCareers = careers.filter((c) => lang.relatedCareers.includes(c.id));

  return (
    <div className="max-w-[1100px] mx-auto px-6 py-10">
      <button
        type="button"
        onClick={() => navigate('/languages')}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 dark:hover:text-white mb-6 cursor-pointer"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        All languages
      </button>

      <div className="pb-8 border-b border-light-outline-variant dark:border-dark-outline-variant">
        <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mb-2">{lang.paradigm}</p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-light-on-surface dark:text-dark-on-surface mb-3">
          {lang.name}
        </h1>
        <p className="text-base text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed max-w-3xl mb-6">
          {lang.introduction}
        </p>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() =>
              navigate(
                `/academy?q=${encodeURIComponent(lang.youtubeBaseQuery)}&lang=${encodeURIComponent(preferredLanguage)}`
              )
            }
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container hover:opacity-90 rounded-lg cursor-pointer"
          >
            <Video className="w-3.5 h-3.5" />
            Find {lang.name} Videos ({preferredLanguage})
          </button>
          <a
            href={lang.officialDocUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low rounded-lg"
          >
            Official Docs <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>

      {/* Concepts Grid */}
      <section className="py-10 border-b border-light-outline-variant dark:border-dark-outline-variant grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="p-5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant">
          <h2 className="font-display font-semibold text-base mb-3">Beginner Concepts</h2>
          <ul className="space-y-1.5 text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {lang.beginnerConcepts.map((c) => (
              <li key={c}>· {c}</li>
            ))}
          </ul>
        </div>
        <div className="p-5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant">
          <h2 className="font-display font-semibold text-base mb-3">Intermediate Concepts</h2>
          <ul className="space-y-1.5 text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {lang.intermediateConcepts.map((c) => (
              <li key={c}>· {c}</li>
            ))}
          </ul>
        </div>
        <div className="p-5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant">
          <h2 className="font-display font-semibold text-base mb-3">Advanced Concepts</h2>
          <ul className="space-y-1.5 text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {lang.advancedConcepts.map((c) => (
              <li key={c}>· {c}</li>
            ))}
          </ul>
        </div>
      </section>

      {/* Applications & Connected Careers */}
      <section className="py-10 border-b border-light-outline-variant dark:border-dark-outline-variant grid grid-cols-1 md:grid-cols-2 gap-8">
        <div>
          <h2 className="font-display text-lg font-semibold mb-3">Common Applications</h2>
          <ul className="space-y-2 text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {lang.applications.map((a) => (
              <li key={a}>· {a}</li>
            ))}
          </ul>
          <h3 className="font-semibold text-sm mt-6 mb-2">Practice Resources</h3>
          <ul className="space-y-1.5">
            {lang.practiceUrls.map((p) => (
              <li key={p.url}>
                <a href={p.url} target="_blank" rel="noopener noreferrer" className="text-sm text-light-secondary dark:text-dark-secondary hover:underline inline-flex items-center gap-1">
                  {p.label} <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="font-display text-lg font-semibold mb-3">Related Career Roles</h2>
          <div className="space-y-2">
            {connectedCareers.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => navigate(`/careers/${c.id}`)}
                className="w-full text-left p-3.5 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary transition-colors flex items-center justify-between cursor-pointer"
              >
                <span className="text-sm font-medium text-light-on-surface dark:text-dark-on-surface">{c.title}</span>
                <span className="text-xs text-slate-500">{c.category}</span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Projects & Interview Questions */}
      <section className="py-10 grid grid-cols-1 md:grid-cols-2 gap-8">
        <div>
          <h2 className="font-display text-lg font-semibold mb-3">Project Ideas</h2>
          <div className="space-y-3">
            {lang.projectIdeas.map((p) => (
              <div key={p.title} className="p-4 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant">
                <p className="text-xs text-slate-500 mb-1">{p.level}</p>
                <p className="font-semibold text-sm">{p.title}</p>
                <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">{p.description}</p>
              </div>
            ))}
          </div>
        </div>
        <div>
          <h2 className="font-display text-lg font-semibold mb-3">Common Interview Questions</h2>
          <div className="space-y-2">
            {lang.interviewQuestions.map((iq, idx) => (
              <div key={iq.question} className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant">
                <button
                  type="button"
                  onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                  className="w-full text-left p-4 text-sm font-medium text-light-on-surface dark:text-dark-on-surface cursor-pointer"
                >
                  {iq.question}
                </button>
                {openFaq === idx && (
                  <p className="px-4 pb-4 text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed border-t border-light-outline-variant dark:border-dark-outline-variant pt-3">
                    {iq.answer}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
