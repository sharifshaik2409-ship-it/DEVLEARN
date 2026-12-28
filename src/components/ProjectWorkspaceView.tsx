import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  Bot,
  Briefcase,
  Check,
  CheckCircle2,
  ChevronDown,
  Code2,
  Compass,
  Copy,
  Cpu,
  ExternalLink,
  FileCode2,
  GitBranch,
  Layers,
  ListChecks,
  Save,
  ShieldAlert,
  Sparkles,
  Target,
  Wrench,
} from 'lucide-react';
import type {
  AcceleratorProject,
  FlowchartNodeStatus,
  ProjectStageKey,
  StudentProjectState,
} from '../types/projectAccelerator';
import { EXPANSION_CATEGORY_META, PROJECT_LEVEL_META } from '../types/projectAccelerator';
import { computeSkillReadiness, generateReadmeMarkdown } from '../data/projectAcceleratorCatalog';
import { ProjectFlowchart } from './ProjectFlowchart';
import { ProjectMentorPanel } from './ProjectMentorPanel';

type WorkspaceTab = 'details' | 'stages' | 'flowchart' | 'mentor' | 'skills' | 'placement';

export function ProjectWorkspaceView({
  project,
  state,
  progressMap,
  initialTab = 'details',
  getIdToken,
  studentName,
  onNavigate,
  onBack,
  onUpdateState,
  onResetFlowchart,
  onNotify,
}: {
  project: AcceleratorProject;
  state: StudentProjectState;
  progressMap: Record<string, { skillTitle: string; skillId: string; status: string; careerId: string }>;
  initialTab?: WorkspaceTab;
  getIdToken: () => Promise<string | null>;
  studentName: string;
  onNavigate: (path: string) => void;
  onBack: () => void;
  onUpdateState: (patch: Partial<StudentProjectState>) => Promise<void>;
  onResetFlowchart: () => Promise<void>;
  onNotify: (msg: string, type?: 'success' | 'error' | 'info') => void;
}) {
  const [tab, setTab] = useState<WorkspaceTab>(initialTab);
  const [activeStageKey, setActiveStageKey] = useState<ProjectStageKey>(state.currentStageKey || 'understand');
  const [githubUrl, setGithubUrl] = useState(state.githubUrl || '');
  const [liveUrl, setLiveUrl] = useState(state.liveUrl || '');
  const [readmeNotes, setReadmeNotes] = useState(state.readmeNotes || '');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [openViva, setOpenViva] = useState<number | null>(0);
  const [savingLinks, setSavingLinks] = useState(false);
  const [showStep13, setShowStep13] = useState(true);

  const meta = PROJECT_LEVEL_META[project.level];
  const isExpansion = project.projectGroup === 'real_world_expansion';
  const expMeta = project.expansionCategory ? EXPANSION_CATEGORY_META[project.expansionCategory] : null;
  const readiness = useMemo(() => computeSkillReadiness(project, progressMap), [project, progressMap]);
  const activeStage = project.stages.find((s) => s.stageKey === activeStageKey) || project.stages[0];

  const readmePreview = useMemo(
    () => generateReadmeMarkdown(project, { githubUrl, liveUrl, customNotes: readmeNotes }),
    [project, githubUrl, liveUrl, readmeNotes]
  );

  const copyText = async (id: string, text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      onNotify(`${label} copied to clipboard.`, 'success');
      window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
    } catch {
      onNotify('Unable to copy automatically. Select and copy manually.', 'error');
    }
  };

  const toggleChecklistItem = async (itemKey: string) => {
    const current = new Set(state.checklistDone || []);
    if (current.has(itemKey)) current.delete(itemKey);
    else current.add(itemKey);
    const nextList = Array.from(current);
    const nextStatus: StudentProjectState['status'] =
      state.status === 'completed' ? 'completed' : nextList.length > 0 ? 'in_progress' : 'not_started';
    await onUpdateState({ checklistDone: nextList, status: nextStatus });
  };

  const handleSaveSubmission = async () => {
    setSavingLinks(true);
    try {
      await onUpdateState({
        githubUrl: githubUrl.trim(),
        liveUrl: liveUrl.trim(),
        readmeNotes,
      });
      onNotify('Project links and README notes saved.', 'success');
    } finally {
      setSavingLinks(false);
    }
  };

  const tabs: Array<{ key: WorkspaceTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { key: 'details', label: 'Project Details', icon: Layers },
    { key: 'stages', label: '7-Stage Workspace', icon: Code2 },
    { key: 'flowchart', label: 'Interactive Flowchart', icon: GitBranch },
    { key: 'mentor', label: 'AI Project Mentor', icon: Bot },
    { key: 'skills', label: 'Skill Gap & Courses', icon: Target },
    { key: 'placement', label: 'Placement & Viva', icon: Briefcase },
  ];

  const completedChecklistCount = (state.checklistDone || []).length;
  const totalChecklistCount = project.stages.reduce((acc, s) => acc + s.checklist.length, 0);
  const stagePct = totalChecklistCount ? Math.round((completedChecklistCount / totalChecklistCount) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Visual Project Hero Banner */}
      <div className={`relative overflow-hidden rounded-3xl border border-violet-400/35 bg-gradient-to-br ${project.visualGradient} p-6 sm:p-8`}>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-16 -right-12 w-64 h-64 rounded-full blur-3xl opacity-45"
          style={{ backgroundColor: project.visualAccent }}
        />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-3 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onBack}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold bg-black/35 border border-white/20 text-white hover:border-white/50 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Back to Role Projects
              </button>
              <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full border ${meta.badgeClass}`}>
                {project.level} · {project.projectType}
              </span>
              {isExpansion && (
                <span className="text-[11px] font-bold px-2.5 py-1 rounded-full border border-emerald-400/50 bg-emerald-500/20 text-emerald-100">
                  Real-World Expansion · Batch {project.expansionBatch || 2}
                </span>
              )}
              {expMeta && project.expansionCategory && (
                <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full border ${expMeta.badgeClass}`}>
                  {project.expansionCategory}
                </span>
              )}
              <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full border border-white/20 bg-black/30 text-white/95">
                {project.roleName}
              </span>
            </div>
            <h1 className="font-headline text-2xl sm:text-3xl font-extrabold text-white tracking-tight leading-tight">
              {project.title}
            </h1>
            <p className="text-sm text-white/85 leading-relaxed max-w-2xl">{project.overview}</p>
            <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-white/90 font-medium">
              <span>Est. Time: <strong>{project.estimatedTime}</strong></span>
              <span>Skill Readiness: <strong className="text-cyan-200">{readiness.readinessPercent}%</strong></span>
              <span>Checklist Progress: <strong className="text-emerald-200">{stagePct}%</strong></span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void onUpdateState({ bookmarked: !state.bookmarked })}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border cursor-pointer transition-colors ${
                state.bookmarked
                  ? 'bg-amber-400/25 border-amber-300 text-amber-100'
                  : 'bg-black/30 border-white/25 text-white hover:border-amber-300/60'
              }`}
            >
              <Bookmark className="w-3.5 h-3.5" />
              {state.bookmarked ? 'Saved' : 'Save Project'}
            </button>
            <button
              type="button"
              onClick={() =>
                void onUpdateState({
                  status: state.status === 'completed' ? 'in_progress' : 'completed',
                })
              }
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                state.status === 'completed'
                  ? 'bg-emerald-500/30 border border-emerald-300 text-emerald-50'
                  : 'explore-cta text-white'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              {state.status === 'completed' ? 'Completed' : 'Mark Complete'}
            </button>
          </div>
        </div>
      </div>

      {/* Workspace Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-violet-400/20 pb-3">
        {tabs.map((item) => {
          const Icon = item.icon;
          const active = tab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                active
                  ? 'sidebar-active-glow text-white'
                  : 'bg-[#120A2E]/80 border border-violet-400/20 text-slate-300 hover:text-white hover:border-violet-400/50'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: ALL PROJECT DETAILS */}
      {tab === 'details' && (
        <div className="space-y-4">
          {project.securityLabNotice && (
            <SecurityNoticeBanner notice={project.securityLabNotice} />
          )}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-8 space-y-4">
              <div className="rounded-2xl border border-violet-400/25 bg-[#110A2B]/90 p-5 space-y-4">
                <DetailBlock title="Problem Statement" text={project.problemStatement} />
                <DetailBlock title="Real-World Use Case" text={project.realWorldUseCase} />
                <DetailBlock title="Who Will Use This Project?" text={project.targetUsers} />
                <DetailBlock title="Expected Final Output" text={project.expectedOutput} />
                <DetailBlock title="Industry Relevance" text={project.industryRelevance} />
                <DetailBlock title="Placement Interview Relevance" text={project.interviewRelevance} />
              </div>

              {(project.whyExistingInsufficient || project.proposedSolution || project.practicalBenefits?.length || project.limitationsAndAssumptions?.length) && (
                <div className="rounded-2xl border border-emerald-400/30 bg-[#0D102A]/95 p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
                    <h3 className="font-headline text-sm font-bold text-white flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-emerald-300" /> Real-World Problem Analysis
                    </h3>
                    {project.expansionCategory && expMeta && (
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${expMeta.badgeClass}`}>
                        {project.expansionCategory}
                      </span>
                    )}
                  </div>
                  {project.whyExistingInsufficient && (
                    <DetailBlock title="Why Existing Solutions Are Insufficient" text={project.whyExistingInsufficient} />
                  )}
                  {project.proposedSolution && (
                    <DetailBlock title="Proposed Solution" text={project.proposedSolution} />
                  )}
                  {project.practicalBenefits && project.practicalBenefits.length > 0 && (
                    <div className="space-y-1.5">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-300">Practical Benefits</h4>
                      <ul className="space-y-1.5">
                        {project.practicalBenefits.map((b) => (
                          <li key={b} className="flex items-start gap-2 text-xs text-slate-200">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                            <span>{b}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {project.limitationsAndAssumptions && project.limitationsAndAssumptions.length > 0 && (
                    <div className="space-y-1.5">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-amber-300">Limitations & Assumptions</h4>
                      <ul className="space-y-1.5 text-xs text-slate-300 list-disc pl-4">
                        {project.limitationsAndAssumptions.map((lim) => (
                          <li key={lim}>{lim}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}

              {project.technicalRequirements && (
                <div className="rounded-2xl border border-cyan-400/25 bg-[#0C0A28]/95 p-5 space-y-3">
                  <h3 className="font-headline text-sm font-bold text-white flex items-center gap-2">
                    <Cpu className="w-4 h-4 text-cyan-300" /> Extended Technical Requirements
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="rounded-xl border border-white/10 bg-[#070416] p-3 space-y-1.5">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-cyan-300">Frameworks</p>
                      <div className="flex flex-wrap gap-1.5">
                        {project.technicalRequirements.frameworks.map((fw) => (
                          <span key={fw} className="px-2 py-0.5 rounded bg-cyan-500/15 border border-cyan-400/30 text-cyan-100 text-[11px]">
                            {fw}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div className="rounded-xl border border-white/10 bg-[#070416] p-3 space-y-1.5">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-violet-300">Libraries</p>
                      <div className="flex flex-wrap gap-1.5">
                        {project.technicalRequirements.libraries.map((lib) => (
                          <span key={lib} className="px-2 py-0.5 rounded bg-violet-500/15 border border-violet-400/30 text-violet-100 text-[11px]">
                            {lib}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div className="rounded-xl border border-white/10 bg-[#070416] p-3 space-y-1">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">Database</p>
                      <p className="text-slate-200">{project.technicalRequirements.database}</p>
                    </div>
                    <div className="rounded-xl border border-white/10 bg-[#070416] p-3 space-y-1">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-amber-300">Cloud Services</p>
                      <p className="text-slate-200">{project.technicalRequirements.cloudServices}</p>
                    </div>
                    <div className="sm:col-span-2 rounded-xl border border-white/10 bg-[#070416] p-3 space-y-1">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-fuchsia-300">Hardware / Simulation Components</p>
                      <p className="text-slate-200">{project.technicalRequirements.hardwareComponents}</p>
                    </div>
                  </div>
                </div>
              )}

              {project.aiPrompts && project.aiPrompts.length > 0 && (
                <AiPromptsCard
                  prompts={project.aiPrompts}
                  copiedId={copiedId}
                  onCopy={copyText}
                  onOpenMentor={() => setTab('mentor')}
                />
              )}

            <div className="rounded-2xl border border-violet-400/25 bg-[#110A2B]/90 p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-headline text-sm font-bold text-white">Resume-Ready Project Description</h3>
                <button
                  type="button"
                  onClick={() => void copyText('resume', project.resumeDescription, 'Resume description')}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-lg border border-violet-400/35 bg-white/[0.04] text-violet-100 hover:border-fuchsia-400 cursor-pointer"
                >
                  {copiedId === 'resume' ? <Check className="w-3 h-3 text-emerald-300" /> : <Copy className="w-3 h-3" />}
                  Copy
                </button>
              </div>
              <p className="text-xs text-slate-200 leading-relaxed bg-[#0A061C] border border-white/10 rounded-xl p-3.5">
                {project.resumeDescription}
              </p>
              <p className="text-[11px] text-slate-400">
                Customize with your own real, verified measurements after testing.
              </p>
            </div>

            <div className="rounded-2xl border border-violet-400/25 bg-[#110A2B]/90 p-5 space-y-3">
              <h3 className="font-headline text-sm font-bold text-white">GitHub Documentation Requirements</h3>
              <ul className="space-y-2">
                {project.githubRequirements.map((req) => (
                  <li key={req} className="flex items-start gap-2 text-xs text-slate-200">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                    <span>{req}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="lg:col-span-4 space-y-4">
            <div className="rounded-2xl border border-violet-400/25 bg-[#110A2B]/90 p-5 space-y-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-fuchsia-300 mb-2">
                  Technical Skills Required
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {project.requiredSkills.map((sk) => (
                    <span key={sk} className="text-[11px] px-2.5 py-1 rounded-lg border border-violet-400/35 bg-violet-500/15 text-violet-100">
                      {sk}
                    </span>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-cyan-300 mb-2">
                  Programming Languages
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {project.programmingLanguages.map((lang) => (
                    <span key={lang} className="text-[11px] px-2.5 py-1 rounded-lg border border-cyan-400/35 bg-cyan-500/10 text-cyan-100">
                      {lang}
                    </span>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-amber-300 mb-2">
                  APIs & Datasets
                </p>
                <ul className="space-y-1.5 text-xs text-slate-200 list-disc pl-4">
                  {project.apisAndDatasets.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-300 mb-2">
                  Industries Applied
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {project.industries.map((ind) => (
                    <span key={ind} className="text-[11px] px-2 py-0.5 rounded-md bg-white/[0.06] text-slate-200 border border-white/10">
                      {ind}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-violet-400/25 bg-[#110A2B]/90 p-5 space-y-3">
              <h4 className="font-headline text-sm font-bold text-white flex items-center gap-2">
                <Wrench className="w-4 h-4 text-fuchsia-300" /> Role-Specific Tools
              </h4>
              <div className="space-y-2">
                {project.tools.map((tool) => (
                  <a
                    key={tool.name}
                    href={tool.officialUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="block rounded-xl border border-white/10 bg-[#0A061C] p-3 hover:border-violet-400/55 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-white flex items-center gap-1">
                        {tool.name} <ExternalLink className="w-3 h-3 text-slate-400" />
                      </span>
                      <span className={`text-[10px] font-semibold px-2 py-0.5 rounded ${
                        tool.pricing === 'Free'
                          ? 'bg-emerald-500/20 text-emerald-200'
                          : tool.pricing === 'Freemium'
                          ? 'bg-cyan-500/20 text-cyan-200'
                          : 'bg-amber-500/20 text-amber-200'
                      }`}>
                        {tool.pricing}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1">{tool.purpose}</p>
                  </a>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setTab('stages')}
              className="w-full py-3 rounded-xl text-sm font-bold text-white explore-cta cursor-pointer inline-flex items-center justify-center gap-2"
            >
              <Sparkles className="w-4 h-4" /> Start {project.stepGuide13?.length ? '13-Step & 7-Stage' : '7-Stage'} Build Guide
            </button>
          </div>
          </div>
        </div>
      )}

      {/* TAB 2: 7-STAGE PROJECT DEVELOPMENT WORKSPACE */}
      {tab === 'stages' && (
        <div className="space-y-4">
          {project.securityLabNotice && (
            <SecurityNoticeBanner notice={project.securityLabNotice} />
          )}

          {project.stepGuide13 && project.stepGuide13.length > 0 && (
            <div className="rounded-2xl border border-emerald-400/30 bg-[#0D102A]/95 overflow-hidden">
              <button
                type="button"
                onClick={() => setShowStep13((prev) => !prev)}
                className="w-full px-5 py-3.5 flex items-center justify-between gap-2 text-left cursor-pointer hover:bg-white/[0.02]"
              >
                <div className="flex items-center gap-2">
                  <ListChecks className="w-4 h-4 text-emerald-300" />
                  <span className="font-headline text-sm font-bold text-white">
                    13-Step Domain-Adapted Development Guide
                  </span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-200 border border-emerald-400/30">
                    {project.stepGuide13.length} Steps
                  </span>
                </div>
                <ChevronDown className={`w-4 h-4 text-slate-300 transition-transform ${showStep13 ? 'rotate-180' : ''}`} />
              </button>
              {showStep13 && (
                <div className="px-5 pb-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 border-t border-white/10 pt-4">
                  {project.stepGuide13.map((step) => (
                    <div
                      key={step.stepNumber}
                      className="rounded-xl border border-white/10 bg-[#08051A] p-3.5 space-y-1"
                    >
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center justify-center w-5 h-5 rounded-md bg-emerald-500/20 border border-emerald-400/40 text-[10px] font-bold text-emerald-200 shrink-0">
                          {step.stepNumber}
                        </span>
                        <h4 className="text-xs font-bold text-white leading-tight">{step.title}</h4>
                      </div>
                      <p className="text-[11px] text-slate-300 leading-relaxed pl-7">{step.instruction}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Stage Navigation Rail */}
            <div className="lg:col-span-3 space-y-2">
              {project.stages.map((st) => {
              const doneCount = st.checklist.filter((_, idx) =>
                (state.checklistDone || []).includes(`${st.stageKey}:${idx}`)
              ).length;
              const active = st.stageKey === activeStageKey;
              return (
                <button
                  key={st.stageKey}
                  type="button"
                  onClick={() => {
                    setActiveStageKey(st.stageKey);
                    void onUpdateState({ currentStageKey: st.stageKey });
                  }}
                  className={`w-full text-left rounded-xl p-3 border transition-all cursor-pointer ${
                    active
                      ? 'sidebar-active-glow border-violet-300 text-white'
                      : 'bg-[#110A2B]/85 border-violet-400/20 text-slate-200 hover:border-violet-400/50'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold">Stage {st.stageNumber}: {st.title}</span>
                    <span className="text-[11px] opacity-80">{doneCount}/{st.checklist.length}</span>
                  </div>
                </button>
              );
            })}

            <div className="rounded-xl border border-violet-400/25 bg-[#0F0826] p-3.5 space-y-2 mt-4">
              <p className="text-[11px] font-bold text-cyan-300">Official & Course Links</p>
              {project.resources.map((res) =>
                res.url.startsWith('/') ? (
                  <button
                    key={res.label}
                    type="button"
                    onClick={() => onNavigate(res.url)}
                    className="block w-full text-left text-[11px] text-violet-200 hover:text-white underline-offset-2 hover:underline cursor-pointer"
                  >
                    → {res.label}
                  </button>
                ) : (
                  <a
                    key={res.label}
                    href={res.url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-1 text-[11px] text-slate-300 hover:text-white"
                  >
                    <ExternalLink className="w-3 h-3 shrink-0" /> {res.label}
                  </a>
                )
              )}
            </div>
          </div>

          {/* Active Stage Content */}
          <div className="lg:col-span-9 space-y-4">
            <div className="rounded-2xl border border-violet-400/30 bg-[#110A2B]/90 p-6 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-fuchsia-300">
                    Stage {activeStage.stageNumber} of 7 · {project.roleName}
                  </p>
                  <h2 className="font-headline text-2xl font-bold text-white mt-0.5">{activeStage.title}</h2>
                  <p className="text-xs text-slate-300 mt-1">{activeStage.summary}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setTab('mentor')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border border-fuchsia-400/45 bg-fuchsia-500/15 text-fuchsia-100 hover:bg-fuchsia-500/25 cursor-pointer"
                >
                  <Bot className="w-3.5 h-3.5" /> Ask Mentor About This Stage
                </button>
              </div>

              {/* Checklist */}
              <div className="rounded-xl border border-emerald-400/25 bg-emerald-950/20 p-4 space-y-2.5">
                <p className="text-xs font-bold text-emerald-200">Action Checklist</p>
                {activeStage.checklist.map((item, idx) => {
                  const key = `${activeStage.stageKey}:${idx}`;
                  const checked = (state.checklistDone || []).includes(key);
                  return (
                    <label
                      key={key}
                      className="flex items-start gap-2.5 text-xs text-slate-100 cursor-pointer select-none"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => void toggleChecklistItem(key)}
                        className="mt-0.5 accent-emerald-400"
                      />
                      <span className={checked ? 'line-through text-slate-400' : ''}>{item}</span>
                    </label>
                  );
                })}
              </div>

              {/* Stage Detailed Blocks */}
              <div className="space-y-4">
                {activeStage.details.map((block) => (
                  <div key={block.heading} className="rounded-xl border border-white/10 bg-[#0A061C] p-4 space-y-2">
                    <h4 className="text-xs font-bold text-violet-200">{block.heading}</h4>
                    <pre className="text-xs text-slate-200 whitespace-pre-wrap font-sans leading-relaxed">
                      {block.content}
                    </pre>
                  </div>
                ))}
              </div>

              {/* Starter Code Snippet (Stage 4: Build) */}
              {activeStage.codeSnippet && (
                <div className="rounded-xl border border-cyan-400/35 bg-[#060312] overflow-hidden">
                  <div className="flex items-center justify-between px-4 py-2.5 border-b border-white/10 bg-white/[0.03]">
                    <span className="text-xs font-bold text-cyan-200 flex items-center gap-1.5">
                      <FileCode2 className="w-4 h-4" /> {activeStage.codeSnippet.label}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        void copyText('code', activeStage.codeSnippet!.code, 'Starter code')
                      }
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-white hover:text-cyan-200 cursor-pointer"
                    >
                      {copiedId === 'code' ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
                      Copy code
                    </button>
                  </div>
                  <pre className="p-4 text-xs font-mono text-cyan-100 overflow-x-auto leading-relaxed">
                    {activeStage.codeSnippet.code}
                  </pre>
                </div>
              )}

              {/* Deploy / Submission & README Generator (Stages 6 & 7) */}
              {(activeStage.stageKey === 'deploy' || activeStage.stageKey === 'present') && (
                <div className="rounded-xl border border-violet-400/35 bg-[#0B061E] p-5 space-y-4">
                  <h4 className="font-headline text-sm font-bold text-white">Submit Links & README Generator</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <input
                      type="url"
                      value={githubUrl}
                      onChange={(e) => setGithubUrl(e.target.value)}
                      placeholder="GitHub Repository URL (https://github.com/...)"
                      className="rounded-lg border border-violet-400/30 bg-[#140D33] px-3 py-2 text-xs text-white"
                    />
                    <input
                      type="url"
                      value={liveUrl}
                      onChange={(e) => setLiveUrl(e.target.value)}
                      placeholder="Live Demo URL (https://...)"
                      className="rounded-lg border border-violet-400/30 bg-[#140D33] px-3 py-2 text-xs text-white"
                    />
                  </div>
                  <textarea
                    rows={2}
                    value={readmeNotes}
                    onChange={(e) => setReadmeNotes(e.target.value)}
                    placeholder="Personal benchmark results, screenshots checklist, or lessons learned..."
                    className="w-full rounded-lg border border-violet-400/30 bg-[#140D33] px-3 py-2 text-xs text-white"
                  />
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={savingLinks}
                      onClick={() => void handleSaveSubmission()}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-white explore-cta cursor-pointer"
                    >
                      <Save className="w-3.5 h-3.5" />
                      {savingLinks ? 'Saving...' : 'Save Links & Notes'}
                    </button>
                    <button
                      type="button"
                      onClick={() => void copyText('readme-md', readmePreview, 'README.md')}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold border border-cyan-400/40 bg-cyan-500/15 text-cyan-100 cursor-pointer"
                    >
                      {copiedId === 'readme-md' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      Copy Generated README.md
                    </button>
                  </div>
                  <pre className="max-h-60 overflow-auto rounded-lg border border-white/10 bg-[#05020F] p-3.5 text-[11px] font-mono text-slate-200 whitespace-pre-wrap">
                    {readmePreview}
                  </pre>
                </div>
              )}
            </div>
          </div>
          </div>
        </div>
      )}

      {/* TAB 3: INTERACTIVE FLOWCHART */}
      {tab === 'flowchart' && (
        <ProjectFlowchart
          project={project}
          nodeStates={state.nodeStates || {}}
          nodeNotes={state.nodeNotes || {}}
          missingSkills={readiness.missingSkills}
          onSaveProgress={async (nextStates: Record<string, FlowchartNodeStatus>, nextNotes: Record<string, string>) => {
            await onUpdateState({ nodeStates: nextStates, nodeNotes: nextNotes, status: 'in_progress' });
            onNotify('Flowchart progress saved.', 'success');
          }}
          onReset={onResetFlowchart}
          onJumpStage={(sk) => {
            setActiveStageKey(sk);
            setTab('stages');
          }}
        />
      )}

      {/* TAB 4: AI PROJECT MENTOR */}
      {tab === 'mentor' && (
        <div className="space-y-5">
          <ProjectMentorPanel
            project={project}
            stageKey={activeStageKey}
            missingSkills={readiness.missingSkills}
            getIdToken={getIdToken}
            studentName={studentName}
          />
          {project.aiPrompts && project.aiPrompts.length > 0 && (
            <AiPromptsCard
              prompts={project.aiPrompts}
              copiedId={copiedId}
              onCopy={copyText}
            />
          )}
        </div>
      )}

      {/* TAB 5: SKILL GAP & COURSE INTEGRATION */}
      {tab === 'skills' && (
        <div className="rounded-2xl border border-violet-400/30 bg-[#110A2B]/90 p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="font-headline text-lg font-bold text-white">Skill Gap Analysis</h3>
              <p className="text-xs text-slate-300 mt-0.5">
                Calculated live from your DEVLEARN learning progress map.
              </p>
            </div>
            <div className="text-right">
              <p className="text-2xl font-extrabold text-cyan-300">{readiness.readinessPercent}%</p>
              <p className="text-[11px] text-slate-400">Readiness Score</p>
            </div>
          </div>

          <div className="w-full h-3 rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-violet-500 via-fuchsia-500 to-cyan-400 transition-all"
              style={{ width: `${readiness.readinessPercent}%` }}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <SkillBucket title="Completed Skills" items={readiness.completedSkills} tone="emerald" />
            <SkillBucket title="In Progress" items={readiness.inProgressSkills} tone="cyan" />
            <SkillBucket title="Missing / Recommended" items={readiness.missingSkills} tone="orange" />
          </div>

          <div className="space-y-2 pt-2 border-t border-white/10">
            <p className="text-xs font-bold text-white">Recommended DEVLEARN Learning Paths</p>
            <div className="flex flex-wrap gap-2">
              {readiness.recommendedRoutes.map((r) => (
                <button
                  key={r.href}
                  type="button"
                  onClick={() => onNavigate(r.href)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border border-violet-400/35 bg-violet-500/15 text-violet-100 hover:border-cyan-400/60 cursor-pointer"
                >
                  <Compass className="w-3.5 h-3.5" /> {r.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: PLACEMENT & VIVA PREP */}
      {tab === 'placement' && (
        <div className="space-y-4">
          {project.portfolioChecklist && project.portfolioChecklist.length > 0 && (
            <div className="rounded-2xl border border-emerald-400/30 bg-[#0D102A]/95 p-5 space-y-3">
              <h3 className="font-headline text-base font-bold text-white flex items-center gap-2">
                <ListChecks className="w-4 h-4 text-emerald-300" /> Portfolio Readiness Checklist
              </h3>
              <ul className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {project.portfolioChecklist.map((item) => (
                  <li key={item} className="flex items-start gap-2 text-xs text-slate-200 rounded-lg border border-white/10 bg-[#08051A] p-2.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="rounded-2xl border border-violet-400/30 bg-[#110A2B]/90 p-5 space-y-3">
            <h3 className="font-headline text-base font-bold text-white">Project-Specific Viva Questions</h3>
            <p className="text-xs text-slate-400">
              Strong portfolio projects strengthen interview readiness — DEVLEARN never guarantees placement outcomes.
            </p>
            <div className="space-y-2">
              {project.vivaQuestions.map((vq, idx) => (
                <div key={vq.question} className="rounded-xl border border-white/10 bg-[#0A061C] overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setOpenViva(openViva === idx ? null : idx)}
                    className="w-full px-4 py-3 text-left flex items-center justify-between gap-2 text-xs font-semibold text-white cursor-pointer"
                  >
                    <span>{idx + 1}. {vq.question}</span>
                    <ChevronDown className={`w-4 h-4 shrink-0 transition-transform ${openViva === idx ? 'rotate-180' : ''}`} />
                  </button>
                  {openViva === idx && (
                    <div className="px-4 pb-3 text-xs text-cyan-200 border-t border-white/5 pt-2">
                      <strong>What interviewers listen for:</strong> {vq.focus}. Tie your answer back to actual code decisions and test numbers from your repository.
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function DetailBlock({ title, text }: { title: string; text: string }) {
  return (
    <div className="space-y-1">
      <h3 className="text-xs font-bold uppercase tracking-wider text-fuchsia-300">{title}</h3>
      <p className="text-sm text-slate-100 leading-relaxed">{text}</p>
    </div>
  );
}

function SecurityNoticeBanner({ notice }: { notice: string }) {
  return (
    <div className="rounded-2xl border border-amber-400/50 bg-amber-950/35 p-4 flex items-start gap-3">
      <ShieldAlert className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
      <div className="space-y-0.5">
        <p className="text-xs font-bold uppercase tracking-wider text-amber-200">
          Authorized Lab & Safety Notice
        </p>
        <p className="text-xs text-amber-50/90 leading-relaxed">{notice}</p>
      </div>
    </div>
  );
}

function AiPromptsCard({
  prompts,
  copiedId,
  onCopy,
  onOpenMentor,
}: {
  prompts: Array<{ purpose: string; prompt: string }>;
  copiedId: string | null;
  onCopy: (id: string, text: string, label: string) => Promise<void>;
  onOpenMentor?: () => void;
}) {
  return (
    <div className="rounded-2xl border border-fuchsia-400/30 bg-[#13092D]/95 p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-headline text-sm font-bold text-white flex items-center gap-2">
            <Bot className="w-4 h-4 text-fuchsia-300" /> Project-Specific AI Prompts ({prompts.length})
          </h3>
          <p className="text-[11px] text-slate-400 mt-0.5">
            Copy any prompt into the AI Project Mentor to accelerate design, coding, testing, and documentation.
          </p>
        </div>
        {onOpenMentor && (
          <button
            type="button"
            onClick={onOpenMentor}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-semibold border border-fuchsia-400/40 bg-fuchsia-500/15 text-fuchsia-100 hover:bg-fuchsia-500/25 cursor-pointer"
          >
            <Bot className="w-3.5 h-3.5" /> Open AI Mentor
          </button>
        )}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {prompts.map((item, idx) => {
          const id = `ai-prompt-${idx}`;
          return (
            <div key={item.purpose} className="rounded-xl border border-white/10 bg-[#080417] p-3.5 flex flex-col justify-between gap-2">
              <div className="space-y-1">
                <p className="text-[10px] font-bold uppercase tracking-wider text-fuchsia-300">{idx + 1}. {item.purpose}</p>
                <p className="text-[11px] text-slate-200 leading-relaxed">{item.prompt}</p>
              </div>
              <button
                type="button"
                onClick={() => void onCopy(id, item.prompt, item.purpose)}
                className="self-start inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-1 rounded border border-violet-400/35 bg-white/[0.04] text-violet-100 hover:border-fuchsia-400 cursor-pointer"
              >
                {copiedId === id ? <Check className="w-3 h-3 text-emerald-300" /> : <Copy className="w-3 h-3" />}
                {copiedId === id ? 'Copied' : 'Copy prompt'}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function SkillBucket({ title, items, tone }: { title: string; items: string[]; tone: 'emerald' | 'cyan' | 'orange' }) {
  const styles =
    tone === 'emerald'
      ? 'border-emerald-400/30 bg-emerald-950/20 text-emerald-200'
      : tone === 'cyan'
      ? 'border-cyan-400/30 bg-cyan-950/20 text-cyan-200'
      : 'border-orange-400/30 bg-orange-950/20 text-orange-200';
  return (
    <div className={`rounded-xl border p-4 space-y-2 ${styles}`}>
      <p className="text-xs font-bold">{title} ({items.length})</p>
      {items.length === 0 ? (
        <p className="text-[11px] opacity-75">None in this bucket right now.</p>
      ) : (
        <div className="flex flex-wrap gap-1.5">
          {items.map((sk) => (
            <span key={sk} className="text-[11px] px-2 py-0.5 rounded bg-black/30 border border-white/10 text-white">
              {sk}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
