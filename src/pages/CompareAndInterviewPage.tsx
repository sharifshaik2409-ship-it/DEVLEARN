import React, { useMemo, useState } from 'react';
import { Bookmark, CheckCircle2, ChevronDown, ChevronUp } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { INTERVIEW_QUESTIONS } from '../data/interviewsAndResumes';
import {
  COMPANY_INTERVIEW_QUESTIONS,
  PRODUCT_COMPANIES,
  SERVICE_COMPANIES,
} from '../data/companyInterviews';
import { PROGRAMMING_LANGUAGES } from '../data/languages';

export function CompareCareersPage() {
  const { careers, navigate } = useApp();
  const [leftId, setLeftId] = useState('ai-engineer');
  const [rightId, setRightId] = useState('data-scientist');

  const left = careers.find((c) => c.id === leftId) || careers[0];
  const right = careers.find((c) => c.id === rightId) || careers[1];

  const langNames = (ids: string[]) =>
    ids.length === 0
      ? 'Optional / Non-programming role'
      : ids.map((id) => PROGRAMMING_LANGUAGES.find((l) => l.id === id)?.name || id).join(', ');

  const rows = [
    { label: 'Category', a: left.category, b: right.category },
    { label: 'Estimated Prep Time', a: left.estimatedDuration, b: right.estimatedDuration },
    { label: 'Languages', a: langNames(left.languages), b: langNames(right.languages) },
    { label: 'Required Skills', a: left.requiredSkills.join(' · '), b: right.requiredSkills.join(' · ') },
    { label: 'Core Tools', a: left.tools.join(' · '), b: right.tools.join(' · ') },
    { label: 'Responsibilities', a: left.responsibilities.join('; '), b: right.responsibilities.join('; ') },
    { label: 'Starter Projects', a: left.projects.map((p) => p.title).join(' · '), b: right.projects.map((p) => p.title).join(' · ') },
  ];

  return (
    <div className="max-w-[1160px] mx-auto px-6 py-12">
      <h1 className="font-display text-3xl font-bold tracking-tight text-light-on-surface dark:text-dark-on-surface mb-2">
        Compare Career Pathways
      </h1>
      <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mb-8">
        Compare two roles honestly across required skills, programming languages, tools, and project ideas. No invented salary or hiring projections.
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
        <select value={leftId} onChange={(e) => setLeftId(e.target.value)} className="px-3.5 py-2.5 text-sm font-medium bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg">
          {careers.map((c) => (
            <option key={c.id} value={c.id}>{c.title}</option>
          ))}
        </select>
        <select value={rightId} onChange={(e) => setRightId(e.target.value)} className="px-3.5 py-2.5 text-sm font-medium bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg">
          {careers.map((c) => (
            <option key={c.id} value={c.id}>{c.title}</option>
          ))}
        </select>
      </div>

      <div className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low overflow-hidden">
        <table className="w-full text-sm border-collapse">
          <thead>
            <tr className="bg-light-surface-container dark:bg-dark-surface-container border-b border-light-outline-variant dark:border-dark-outline-variant">
              <th className="text-left p-4 text-xs font-semibold text-slate-500 w-44">Dimension</th>
              <th className="text-left p-4 font-display font-semibold">
                <button type="button" onClick={() => navigate(`/careers/${left.id}`)} className="hover:text-blue-600 cursor-pointer">
                  {left.title}
                </button>
              </th>
              <th className="text-left p-4 font-display font-semibold">
                <button type="button" onClick={() => navigate(`/careers/${right.id}`)} className="hover:text-blue-600 cursor-pointer">
                  {right.title}
                </button>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
            {rows.map((row) => (
              <tr key={row.label} className="align-top">
                <td className="p-4 text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">{row.label}</td>
                <td className="p-4 text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">{row.a}</td>
                <td className="p-4 text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">{row.b}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function InterviewsPage({ queryString }: { queryString?: string }) {
  const { careers, interviewMap, setInterviewStatus, navigate } = useApp();
  const initialCareer = new URLSearchParams(queryString || '').get('career') || 'All';
  const [careerFilter, setCareerFilter] = useState(initialCareer);
  const [companyTypeFilter, setCompanyTypeFilter] = useState<'All' | 'Product-Based' | 'Service-Based'>('All');
  const [companyFilter, setCompanyFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  const allQuestions = useMemo(() => [...COMPANY_INTERVIEW_QUESTIONS, ...INTERVIEW_QUESTIONS], []);
  const [openId, setOpenId] = useState<string | null>(allQuestions[0]?.id || null);

  const categories = [
    'All',
    'DSA & Coding',
    'System Design',
    'Role-Specific',
    'Programming',
    'Technical Fundamentals',
    'Database',
    'Aptitude & SQL',
    'Project Discussion',
    'Behavioral',
  ];

  const availableCompanies = useMemo(() => {
    if (companyTypeFilter === 'Product-Based') return PRODUCT_COMPANIES;
    if (companyTypeFilter === 'Service-Based') return SERVICE_COMPANIES;
    return [...PRODUCT_COMPANIES, ...SERVICE_COMPANIES];
  }, [companyTypeFilter]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allQuestions.filter((item) => {
      const okC = careerFilter === 'All' || item.careerId === careerFilter;
      const okCat = categoryFilter === 'All' || item.category === categoryFilter;
      const okType =
        companyTypeFilter === 'All' ||
        item.companyType === companyTypeFilter ||
        item.companyType === 'Both';
      const okCompany = companyFilter === 'All' || (item.companies || []).includes(companyFilter);
      const okQuery =
        !q ||
        item.question.toLowerCase().includes(q) ||
        item.answer.toLowerCase().includes(q) ||
        (item.companies || []).some((c) => c.toLowerCase().includes(q));
      return okC && okCat && okType && okCompany && okQuery;
    });
  }, [allQuestions, careerFilter, categoryFilter, companyTypeFilter, companyFilter, searchQuery]);

  const practicedCount = allQuestions.filter(
    (q) => interviewMap[q.id] === 'practiced' || interviewMap[q.id] === 'confident'
  ).length;

  return (
    <div className="max-w-[1120px] mx-auto px-6 py-10 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-light-on-surface dark:text-dark-on-surface">
            Company Interview Preparation
          </h1>
          <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1.5 max-w-2xl">
            Practice commonly asked technical, DSA, system design, SQL, aptitude, and HR questions across top product-based and service-based company hiring tracks. Representative study prompts — not leaked live exam papers.
          </p>
        </div>
        <div className="text-xs font-mono text-slate-600 dark:text-slate-300 bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg px-3.5 py-2 tabular-nums">
          Practiced: {practicedCount} / {allQuestions.length}
        </div>
      </div>

      {/* Product-Based vs Service-Based Track Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 bg-light-surface-container dark:bg-dark-surface-container rounded-lg">
          {(['All', 'Product-Based', 'Service-Based'] as const).map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => {
                setCompanyTypeFilter(type);
                setCompanyFilter('All');
              }}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer transition-colors ${
                companyTypeFilter === type
                  ? 'bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface shadow-sm'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
              }`}
            >
              {type === 'All' ? 'All Companies' : type}
            </button>
          ))}
        </div>
        <p className="text-xs font-mono text-slate-500 tabular-nums">
          Showing {filtered.length} question{filtered.length === 1 ? '' : 's'}
        </p>
      </div>

      {/* Filter Toolbar */}
      <div className="p-4 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search topic, question, or company..."
            className="px-3.5 py-2 text-sm bg-[#F4F0FF] dark:bg-[#170F38] border border-light-outline-variant dark:border-dark-outline-variant rounded-lg"
          />
          <select
            value={companyFilter}
            onChange={(e) => setCompanyFilter(e.target.value)}
            className="px-3 py-2 text-sm bg-[#F4F0FF] dark:bg-[#170F38] border border-light-outline-variant dark:border-dark-outline-variant rounded-lg"
          >
            <option value="All">All companies in track</option>
            {availableCompanies.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <select
            value={careerFilter}
            onChange={(e) => setCareerFilter(e.target.value)}
            className="px-3 py-2 text-sm bg-[#F4F0FF] dark:bg-[#170F38] border border-light-outline-variant dark:border-dark-outline-variant rounded-lg"
          >
            <option value="All">All career roles</option>
            {careers.map((c) => (
              <option key={c.id} value={c.id}>{c.title}</option>
            ))}
          </select>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer transition-colors ${
                categoryFilter === cat
                  ? 'bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container'
                  : 'bg-[#F4F0FF] dark:bg-[#170F38] border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:border-light-primary dark:hover:border-dark-primary'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Questions Accordion */}
      {filtered.length === 0 ? (
        <div className="p-10 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-center text-sm text-slate-500">
          No questions match these filters. Try switching company track or clearing the search.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((q) => {
            const isOpen = openId === q.id;
            const status = interviewMap[q.id];
            const careerTitle = careers.find((c) => c.id === q.careerId)?.title || q.careerId;
            return (
              <div key={q.id} className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenId(isOpen ? null : q.id)}
                  className="w-full p-5 text-left flex items-start justify-between gap-4 cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                      {q.companyType && (
                        <span
                          className={`font-semibold ${
                            q.companyType === 'Product-Based'
                              ? 'text-light-secondary dark:text-dark-secondary'
                              : 'text-emerald-700 dark:text-emerald-400'
                          }`}
                        >
                          {q.companyType}
                        </span>
                      )}
                      {q.companyType && <span>·</span>}
                      <span>{careerTitle}</span>
                      <span>·</span>
                      <span>{q.category}</span>
                      <span>·</span>
                      <span>{q.difficulty}</span>
                      {status ? <span className="font-medium text-light-secondary dark:text-dark-secondary">· {status}</span> : null}
                    </p>
                    <h2 className="font-medium text-sm sm:text-base text-light-on-surface dark:text-dark-on-surface">
                      {q.question}
                    </h2>
                    {q.companies && q.companies.length > 0 && (
                      <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1.5">
                        Common track: {q.companies.join(' · ')}
                      </p>
                    )}
                  </div>
                  {isOpen ? <ChevronUp className="w-4 h-4 text-slate-400 shrink-0 mt-1" /> : <ChevronDown className="w-4 h-4 text-slate-400 shrink-0 mt-1" />}
                </button>
                {isOpen && (
                  <div className="px-5 pb-5 pt-3 border-t border-light-outline-variant dark:border-dark-outline-variant space-y-3">
                    <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">{q.answer}</p>
                    {q.followUp && (
                      <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        Follow-up prompt: {q.followUp}
                      </p>
                    )}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => setInterviewStatus(q.id, q.careerId, 'practiced')}
                          className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border cursor-pointer ${
                            status === 'practiced'
                              ? 'bg-blue-50 border-blue-200 text-blue-700 dark:bg-blue-950/40 dark:border-blue-800 dark:text-blue-300'
                              : 'border-light-outline-variant dark:border-dark-outline-variant'
                          }`}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" /> Practiced
                        </button>
                        <button
                          type="button"
                          onClick={() => setInterviewStatus(q.id, q.careerId, 'confident')}
                          className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border cursor-pointer ${
                            status === 'confident'
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-emerald-950/40 dark:border-emerald-800 dark:text-emerald-300'
                              : 'border-light-outline-variant dark:border-dark-outline-variant'
                          }`}
                        >
                          Confident
                        </button>
                        <button
                          type="button"
                          onClick={() => setInterviewStatus(q.id, q.careerId, 'bookmarked')}
                          className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border cursor-pointer ${
                            status === 'bookmarked'
                              ? 'bg-amber-50 border-amber-200 text-amber-700 dark:bg-amber-950/40 dark:border-amber-800 dark:text-amber-300'
                              : 'border-light-outline-variant dark:border-dark-outline-variant'
                          }`}
                        >
                          <Bookmark className="w-3.5 h-3.5" /> Bookmark
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => navigate(`/assistant?prompt=${encodeURIComponent(`Mock interview me on: ${q.question}`)}`)}
                        className="text-light-secondary dark:text-dark-secondary font-medium hover:underline cursor-pointer"
                      >
                        Practice with AI Coach →
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
