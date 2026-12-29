import React from 'react';
import type { ResumeData } from '../../types';
import type { ResumeTemplateSpec } from '../../data/resumeTemplates35';

function renderSkills(spec: ResumeTemplateSpec, skillsStr: string, softSkills?: string, compact?: boolean) {
  const items = skillsStr
    .split(/[,•|]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  if (!items.length && !softSkills) return null;

  if (spec.skillStyle === 'chips') {
    return (
      <div className="flex flex-wrap gap-1">
        {items.slice(0, compact ? 6 : 16).map((s) => (
          <span
            key={s}
            className="px-1.5 py-0.5 rounded text-[0.78em] font-medium border"
            style={{ backgroundColor: spec.accentSoft, borderColor: `${spec.accent}33`, color: spec.accent }}
          >
            {s}
          </span>
        ))}
      </div>
    );
  }
  if (spec.skillStyle === 'columns') {
    return (
      <ul className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-[0.84em] text-slate-700 list-disc list-inside">
        {items.slice(0, compact ? 6 : 14).map((s) => (
          <li key={s} className="truncate">{s}</li>
        ))}
      </ul>
    );
  }
  if (spec.skillStyle === 'bars') {
    return (
      <div className="space-y-1">
        {items.slice(0, compact ? 4 : 8).map((s, i) => {
          const pct = Math.max(66, 96 - i * 6);
          return (
            <div key={s} className="space-y-0.5">
              <div className="flex justify-between text-[0.78em] text-slate-700">
                <span className="truncate font-medium">{s}</span>
                <span className="text-slate-400">{pct}%</span>
              </div>
              <div className="h-1 w-full rounded bg-slate-200 overflow-hidden">
                <div className="h-full rounded" style={{ width: `${pct}%`, backgroundColor: spec.accent }} />
              </div>
            </div>
          );
        })}
      </div>
    );
  }
  if (spec.skillStyle === 'categorized') {
    const mid = Math.ceil(items.length / 2);
    return (
      <div className="text-[0.84em] text-slate-700 space-y-0.5">
        <p><strong>Core Stack:</strong> {items.slice(0, mid).join(', ')}</p>
        {items.length > mid && <p><strong>Tools &amp; Platforms:</strong> {items.slice(mid).join(', ')}</p>}
        {softSkills && !compact && <p><strong>Collaboration:</strong> {softSkills}</p>}
      </div>
    );
  }
  return (
    <p className="text-[0.85em] text-slate-700 leading-relaxed">
      {items.join(' · ')}
    </p>
  );
}

function SectionHeading({
  title,
  spec,
}: {
  title: string;
  spec: ResumeTemplateSpec;
}) {
  if (spec.borderStyle === 'left-bar') {
    return (
      <h3
        className="text-[0.88em] font-bold uppercase tracking-wider pl-2 mb-1.5"
        style={{ borderLeft: `3px solid ${spec.accent}`, color: spec.accent }}
      >
        {title}
      </h3>
    );
  }
  if (spec.borderStyle === 'double') {
    return (
      <h3
        className="text-[0.86em] font-bold uppercase tracking-widest pb-1 mb-1.5 border-b-2 border-double"
        style={{ borderColor: spec.accent, color: spec.accent }}
      >
        {title}
      </h3>
    );
  }
  if (spec.borderStyle === 'dotted') {
    return (
      <h3
        className="text-[0.86em] font-bold uppercase tracking-wider pb-1 mb-1.5 border-b border-dotted"
        style={{ borderColor: spec.accent, color: spec.accent }}
      >
        {title}
      </h3>
    );
  }
  if (spec.borderStyle === 'minimal') {
    return (
      <h3 className="text-[0.8em] font-bold uppercase tracking-[0.14em] mb-1.5" style={{ color: spec.accent }}>
        {title}
      </h3>
    );
  }
  return (
    <h3
      className="text-[0.88em] font-bold uppercase tracking-wide pb-1 mb-1.5 border-b"
      style={{ borderColor: `${spec.accent}44`, color: spec.accent }}
    >
      {title}
    </h3>
  );
}

export function ResumeTemplateRenderer({
  spec,
  data,
  compact = false,
}: {
  spec: ResumeTemplateSpec;
  data: ResumeData;
  compact?: boolean;
}) {
  const contactItems = [data.email, data.phone, data.location, data.linkedin, data.github, data.portfolio].filter(Boolean);
  const contactLine = compact ? contactItems.slice(0, 3).join(' · ') : contactItems.join(' · ');
  const initials = (data.fullName || 'AS')
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  const sectionsMap: Record<ResumeTemplateSpec['sectionOrder'][number], React.ReactNode> = {
    summary: data.summary ? (
      <section key="summary" className={compact ? 'mb-2.5' : 'mb-4'}>
        <SectionHeading title={spec.layoutEngine === 'academic-cv' ? 'Research Profile' : 'Profile Summary'} spec={spec} />
        <p className={`text-[0.85em] text-slate-700 leading-relaxed ${compact ? 'line-clamp-3' : ''}`}>{data.summary}</p>
        {data.objective && !compact && (
          <p className="text-[0.85em] text-slate-600 mt-1.5"><strong>Objective:</strong> {data.objective}</p>
        )}
      </section>
    ) : null,

    skills: data.skills || data.softSkills ? (
      <section
        key="skills"
        className={`${compact ? 'mb-2.5' : 'mb-4'} ${
          spec.layoutEngine === 'boxed-modules' ? 'p-2.5 rounded-lg border border-slate-200 bg-slate-50/70' : ''
        }`}
      >
        <SectionHeading title="Skills & Tools" spec={spec} />
        {renderSkills(spec, data.skills || '', data.softSkills, compact)}
      </section>
    ) : null,

    experience: data.experience.some((e) => e.company || e.role) ? (
      <section key="experience" className={compact ? 'mb-2.5' : 'mb-4'}>
        <SectionHeading title="Experience" spec={spec} />
        <div className={spec.layoutEngine === 'timeline-rail' ? 'space-y-2 border-l-2 pl-2.5' : 'space-y-2'} style={spec.layoutEngine === 'timeline-rail' ? { borderColor: `${spec.accent}55` } : undefined}>
          {data.experience
            .filter((e) => e.company || e.role)
            .slice(0, compact ? 1 : 6)
            .map((e) => (
              <div key={e.id} className="relative">
                {spec.layoutEngine === 'timeline-rail' && (
                  <span className="absolute -left-[15px] top-1 w-2 h-2 rounded-full" style={{ backgroundColor: spec.accent }} />
                )}
                <div className="flex justify-between gap-2 text-[0.87em] font-semibold text-slate-900">
                  <span className="truncate">{e.role}{e.company ? ` — ${e.company}` : ''}</span>
                  <span className="text-slate-500 font-normal shrink-0">{e.period}</span>
                </div>
                {e.highlights && (
                  <ul className={`list-disc list-inside text-[0.82em] text-slate-700 mt-0.5 space-y-0.5 ${compact ? 'line-clamp-2' : ''}`}>
                    {e.highlights
                      .split('\n')
                      .map((l) => l.trim())
                      .filter(Boolean)
                      .slice(0, compact ? 1 : 6)
                      .map((line, i) => (
                        <li key={i}>{line.replace(/^[-•]\s*/, '')}</li>
                      ))}
                  </ul>
                )}
              </div>
            ))}
        </div>
      </section>
    ) : null,

    projects: data.projects.some((p) => p.name) ? (
      <section key="projects" className={compact ? 'mb-2.5' : 'mb-4'}>
        <SectionHeading title={spec.layoutEngine === 'academic-cv' ? 'Publications & Research' : 'Key Projects'} spec={spec} />
        <div className={spec.layoutEngine === 'grid-cards' && !compact ? 'grid grid-cols-1 sm:grid-cols-2 gap-2.5' : 'space-y-2'}>
          {data.projects
            .filter((p) => p.name)
            .slice(0, compact ? 1 : 6)
            .map((p) => (
              <div
                key={p.id}
                className={
                  spec.layoutEngine === 'grid-cards' || spec.layoutEngine === 'boxed-modules'
                    ? 'p-2 rounded-lg border border-slate-200 bg-slate-50/70'
                    : ''
                }
              >
                <div className="flex justify-between gap-2 text-[0.87em]">
                  <p className="font-semibold text-slate-900 truncate">
                    {p.name}
                    {p.tech ? <span className="font-normal text-slate-500"> · {p.tech}</span> : null}
                  </p>
                  {p.link && !compact && <span className="text-[0.76em] shrink-0" style={{ color: spec.accent }}>{p.link}</span>}
                </div>
                {p.description && (
                  <p className={`text-[0.82em] text-slate-700 leading-snug mt-0.5 ${compact ? 'line-clamp-2' : ''}`}>
                    {p.description}
                  </p>
                )}
              </div>
            ))}
        </div>
      </section>
    ) : null,

    education: data.education.some((ed) => ed.institution || ed.degree) ? (
      <section key="education" className={compact ? 'mb-2.5' : 'mb-4'}>
        <SectionHeading title="Education" spec={spec} />
        <div className="space-y-1.5">
          {data.education
            .filter((ed) => ed.institution || ed.degree)
            .slice(0, compact ? 1 : 4)
            .map((ed) => (
              <div key={ed.id} className="flex justify-between gap-2 text-[0.84em] text-slate-700">
                <span className="truncate">
                  <strong className="text-slate-900">{ed.degree}</strong>
                  {ed.institution ? ` — ${ed.institution}` : ''}
                </span>
                <span className="text-slate-500 shrink-0">{[ed.year, ed.score].filter(Boolean).join(' · ')}</span>
              </div>
            ))}
        </div>
      </section>
    ) : null,

    extras:
      data.certifications || data.achievements || data.languagesSpoken || data.interests || data.additionalInfo ? (
        <section key="extras" className={compact ? 'mb-1' : 'mb-2'}>
          <SectionHeading title="Certifications & Highlights" spec={spec} />
          <div className={`text-[0.82em] text-slate-700 space-y-0.5 ${compact ? 'line-clamp-2' : ''}`}>
            {data.certifications && <p><strong>Certifications:</strong> {data.certifications}</p>}
            {data.achievements && !compact && <p><strong>Achievements:</strong> {data.achievements}</p>}
            {data.languagesSpoken && !compact && <p><strong>Languages:</strong> {data.languagesSpoken}</p>}
            {data.interests && !compact && <p><strong>Interests:</strong> {data.interests}</p>}
            {data.additionalInfo && !compact && <p className="whitespace-pre-line">{data.additionalInfo}</p>}
          </div>
        </section>
      ) : null,
  };

  // Distinct Header Architectures
  const renderHeader = () => {
    if (spec.layoutEngine === 'executive-band' || spec.layoutEngine === 'top-banner') {
      return (
        <header
          className={`${compact ? '-mx-3.5 -mt-3.5 px-3.5 pt-3.5 pb-2.5 mb-2.5' : '-mx-8 -mt-8 px-8 pt-8 pb-5 mb-5'} text-white`}
          style={{ backgroundColor: spec.accent }}
        >
          <h2 className={`${compact ? 'text-[1.15em]' : 'text-[2em]'} font-bold leading-tight`}>
            {data.fullName || 'Your Full Name'}
          </h2>
          <p className="text-[0.88em] opacity-90 mt-0.5">{data.headline || data.roleCategory}</p>
          <p className="text-[0.74em] opacity-80 mt-1.5 truncate">{contactLine || 'email@example.com · City · LinkedIn'}</p>
        </header>
      );
    }
    if (spec.layoutEngine === 'monogram-rail') {
      return (
        <header className={`flex items-center gap-3 pb-2.5 mb-3 border-b-2`} style={{ borderColor: spec.accent }}>
          <div
            className={`${compact ? 'w-9 h-9 text-xs' : 'w-14 h-14 text-lg'} rounded-xl flex items-center justify-center font-extrabold text-white shrink-0`}
            style={{ backgroundColor: spec.accent }}
          >
            {initials}
          </div>
          <div className="min-w-0">
            <h2 className={`${compact ? 'text-[1.1em]' : 'text-[1.9em]'} font-bold text-slate-900 leading-tight truncate`}>
              {data.fullName || 'Your Full Name'}
            </h2>
            <p className="text-[0.84em] font-medium truncate" style={{ color: spec.accent }}>
              {data.headline || data.roleCategory}
            </p>
            <p className="text-[0.72em] text-slate-500 truncate mt-0.5">{contactLine}</p>
          </div>
        </header>
      );
    }
    if (spec.layoutEngine === 'split-header') {
      return (
        <header className="flex flex-wrap justify-between items-end gap-2 pb-2.5 mb-3 border-b-2" style={{ borderColor: spec.accent }}>
          <div className="min-w-0">
            <h2 className={`${compact ? 'text-[1.12em]' : 'text-[1.9em]'} font-bold text-slate-900 leading-tight`}>
              {data.fullName || 'Your Full Name'}
            </h2>
            <p className="text-[0.84em] font-medium" style={{ color: spec.accent }}>
              {data.headline || data.roleCategory}
            </p>
          </div>
          <div className="text-right text-[0.72em] text-slate-600 leading-snug max-w-[48%]">
            {contactItems.slice(0, compact ? 2 : 5).map((c) => (
              <p key={c} className="truncate">{c}</p>
            ))}
          </div>
        </header>
      );
    }
    return (
      <header
        className={`pb-2.5 mb-3 ${spec.borderStyle === 'double' ? 'border-b-4 border-double' : 'border-b-2'} ${
          spec.headerAlign === 'center' ? 'text-center' : 'text-left'
        }`}
        style={{ borderColor: spec.accent }}
      >
        <h2 className={`${compact ? 'text-[1.12em]' : 'text-[1.95em]'} font-bold text-slate-900 leading-tight`}>
          {data.fullName || 'Your Full Name'}
        </h2>
        <p className="text-[0.85em] font-medium mt-0.5" style={{ color: spec.accent }}>
          {data.headline || data.roleCategory}
        </p>
        <p className="text-[0.73em] text-slate-600 mt-1 truncate">{contactLine || 'email@example.com · City · GitHub'}</p>
      </header>
    );
  };

  // Optional KPI Metric Strip
  const metricStrip =
    spec.layoutEngine === 'metric-strip' ? (
      <div className="grid grid-cols-3 gap-1.5 mb-3">
        {[
          { k: 'Projects', v: `${Math.max(1, data.projects.filter((p) => p.name).length)}+` },
          { k: 'Skills', v: `${Math.max(4, (data.skills || '').split(',').filter((x) => x.trim()).length)}` },
          { k: 'Level', v: data.experienceLevel },
        ].map((m) => (
          <div key={m.k} className="rounded px-2 py-1 text-center border" style={{ backgroundColor: spec.accentSoft, borderColor: `${spec.accent}33` }}>
            <p className="font-bold text-[0.88em]" style={{ color: spec.accent }}>{m.v}</p>
            <p className="text-[0.68em] uppercase tracking-wider text-slate-500">{m.k}</p>
          </div>
        ))}
      </div>
    ) : null;

  // Layout Body Split (Left Sidebar / Right Sidebar / Single Flow)
  const renderBody = () => {
    if (spec.layoutEngine === 'left-sidebar') {
      return (
        <div className="grid grid-cols-12 gap-3">
          <aside className="col-span-4 rounded-lg p-2" style={{ backgroundColor: spec.accentSoft }}>
            {sectionsMap.skills}
            {sectionsMap.education}
            {sectionsMap.extras}
          </aside>
          <main className="col-span-8 min-w-0">
            {sectionsMap.summary}
            {sectionsMap.experience}
            {sectionsMap.projects}
          </main>
        </div>
      );
    }
    if (spec.layoutEngine === 'right-sidebar') {
      return (
        <div className="grid grid-cols-12 gap-3">
          <main className="col-span-8 min-w-0">
            {sectionsMap.summary}
            {sectionsMap.experience}
            {sectionsMap.projects}
          </main>
          <aside className="col-span-4 rounded-lg p-2" style={{ backgroundColor: spec.accentSoft }}>
            {sectionsMap.skills}
            {sectionsMap.education}
            {sectionsMap.extras}
          </aside>
        </div>
      );
    }
    return (
      <div>
        {spec.sectionOrder.map((key) => sectionsMap[key])}
      </div>
    );
  };

  return (
    <div
      className={`bg-white text-slate-900 ${spec.fontClass} overflow-hidden ${
        compact ? 'p-3.5 text-[9.5px] leading-snug rounded-lg h-full' : 'p-8 text-[13px] leading-relaxed rounded-2xl print-resume-sheet'
      }`}
    >
      {renderHeader()}
      {metricStrip}
      {renderBody()}
    </div>
  );
}
