import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Bookmark,
  Bot,
  Briefcase,
  Compass,
  ExternalLink,
  FolderGit2,
  GitBranch,
  LayoutDashboard,
  Rocket,
  Search,
  ShieldCheck,
  Sparkles,
  Target,
  Wrench,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { devlearnFetch } from '../lib/studentClient';
import {
  ACCELERATOR_PROJECTS,
  ACCELERATOR_ROLES,
  BUILTIN_CATEGORIES,
  computeSkillReadiness,
  getAllUniqueTools,
} from '../data/projectAcceleratorCatalog';
import {
  ALL_INDUSTRIES,
  EXPANSION_CATEGORIES,
  EXPANSION_CATEGORY_META,
  PROJECT_LEVEL_META,
  PROJECT_LEVEL_ORDER,
  type AcceleratorProject,
  type AcceleratorRoleDef,
  type ExpansionCategory,
  type ProjectDifficulty,
  type ProjectGroup,
  type StudentProjectState,
  type ToolPricing,
} from '../types/projectAccelerator';
import { ProjectWorkspaceView } from '../components/ProjectWorkspaceView';
import { ProjectAdminManager } from '../components/ProjectAdminManager';

type TopSection =
  | 'home'
  | 'roles'
  | 'recommendations'
  | 'tools'
  | 'skills'
  | 'placement'
  | 'dashboard'
  | 'admin'
  | 'workspace';

function createEmptyState(projectId: string): StudentProjectState {
  return {
    projectId,
    status: 'not_started',
    currentStageKey: 'understand',
    nodeStates: {},
    nodeNotes: {},
    bookmarked: false,
    githubUrl: '',
    liveUrl: '',
    readmeNotes: '',
    checklistDone: [],
    updatedAt: new Date().toISOString(),
  };
}

export function ProjectAcceleratorPage({
  subPath,
  projectIdParam,
}: {
  subPath?: string;
  projectIdParam?: string;
}) {
  const { navigate, progressMap, user, profile, getIdToken, showToast } = useApp();
  const studentName = profile?.displayName || user?.displayName || 'Student';

  const [section, setSection] = useState<TopSection>(() => {
    if (projectIdParam) return 'workspace';
    if (subPath === 'roles' || subPath === 'tools' || subPath === 'skills' || subPath === 'placement' || subPath === 'dashboard' || subPath === 'admin' || subPath === 'recommendations') {
      return subPath;
    }
    return 'home';
  });

  const [customDomains, setCustomDomains] = useState<string[]>([]);
  const [customIndustries, setCustomIndustries] = useState<string[]>([]);
  const [customRoles, setCustomRoles] = useState<AcceleratorRoleDef[]>([]);
  const [customProjects, setCustomProjects] = useState<AcceleratorProject[]>([]);

  const [selectedRoleSlug, setSelectedRoleSlug] = useState<string>('ai-engineer');
  const [activeProjectId, setActiveProjectId] = useState<string | null>(projectIdParam || null);
  const [workspaceInitialTab, setWorkspaceInitialTab] = useState<'details' | 'stages' | 'flowchart' | 'mentor' | 'skills' | 'placement'>('details');

  const [statesMap, setStatesMap] = useState<Record<string, StudentProjectState>>({});
  const [mentorSummary, setMentorSummary] = useState<Record<string, { count: number; lastMessage: string; lastAt: string }>>({});

  // Filters
  const [roleSearch, setRoleSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [industryFilter, setIndustryFilter] = useState('All');
  const [toolSearch, setToolSearch] = useState('');
  const [toolPricingFilter, setToolPricingFilter] = useState<'All' | ToolPricing>('All');
  const [toolRoleFilter, setToolRoleFilter] = useState('All');
  const [dashboardFilter, setDashboardFilter] = useState<'all' | 'saved' | 'in_progress' | 'completed'>('all');
  const [groupFilter, setGroupFilter] = useState<'all' | ProjectGroup>('all');
  const [difficultyFilter, setDifficultyFilter] = useState<'All' | ProjectDifficulty>('All');
  const [expCategoryFilter, setExpCategoryFilter] = useState<'All' | ExpansionCategory>('All');

  const [recSummary, setRecSummary] = useState<{
    originalIds: string[];
    expansionIds: string[];
    readinessAvg: number;
  } | null>(null);
  const [recLoading, setRecLoading] = useState(false);

  const allCategories = useMemo(
    () => Array.from(new Set([...BUILTIN_CATEGORIES, ...customDomains])),
    [customDomains]
  );
  const allIndustries = useMemo(
    () => Array.from(new Set([...ALL_INDUSTRIES, ...customIndustries])),
    [customIndustries]
  );
  const allRoles = useMemo(
    () => [...ACCELERATOR_ROLES, ...customRoles],
    [customRoles]
  );
  const allProjects = useMemo(
    () => [...ACCELERATOR_PROJECTS, ...customProjects],
    [customProjects]
  );
  const originalProjects = useMemo(
    () => allProjects.filter((p) => p.projectGroup !== 'real_world_expansion'),
    [allProjects]
  );
  const expansionProjects = useMemo(
    () => allProjects.filter((p) => p.projectGroup === 'real_world_expansion'),
    [allProjects]
  );

  const selectedRole = useMemo(
    () => allRoles.find((r) => r.slug === selectedRoleSlug) || allRoles[0],
    [allRoles, selectedRoleSlug]
  );

  const activeProject = useMemo(
    () => (activeProjectId ? allProjects.find((p) => p.id === activeProjectId) || null : null),
    [allProjects, activeProjectId]
  );

  const loadCatalog = useCallback(async () => {
    try {
      const res = await fetch('/api/projects/catalog');
      if (!res.ok) return;
      const data = (await res.json()) as {
        customDomains?: string[];
        customIndustries?: string[];
        customRoles?: AcceleratorRoleDef[];
        customProjects?: AcceleratorProject[];
      };
      setCustomDomains(data.customDomains || []);
      setCustomIndustries(data.customIndustries || []);
      setCustomRoles(data.customRoles || []);
      setCustomProjects(data.customProjects || []);
    } catch {
      // Built-in catalog stays available offline
    }
  }, []);

  const loadStudentState = useCallback(async () => {
    try {
      const token = await getIdToken();
      const res = await devlearnFetch('/api/projects/state', { idToken: token, studentName });
      if (!res.ok) return;
      const data = (await res.json()) as {
        states?: Record<string, StudentProjectState>;
        mentorSummary?: Record<string, { count: number; lastMessage: string; lastAt: string }>;
      };
      setStatesMap(data.states || {});
      setMentorSummary(data.mentorSummary || {});
    } catch {
      // ignore initial offline load
    }
  }, [getIdToken, studentName]);

  useEffect(() => {
    void loadCatalog();
    void loadStudentState();
  }, [loadCatalog, loadStudentState]);

  useEffect(() => {
    if (projectIdParam) {
      setActiveProjectId(projectIdParam);
      setSection('workspace');
    } else if (subPath && ['roles', 'tools', 'skills', 'placement', 'dashboard', 'admin', 'recommendations'].includes(subPath)) {
      setSection(subPath as TopSection);
    }
  }, [projectIdParam, subPath]);

  const originalFiveForRole = useMemo(() => {
    const pool = originalProjects.filter((p) => p.roleSlug === selectedRole.slug);
    if (recSummary && recSummary.originalIds.length > 0 && pool.some((p) => recSummary.originalIds.includes(p.id))) {
      const ordered = recSummary.originalIds
        .map((id) => pool.find((p) => p.id === id))
        .filter((p): p is AcceleratorProject => Boolean(p));
      if (ordered.length > 0) return ordered.slice(0, 5);
    }
    const picked: AcceleratorProject[] = [];
    for (const lv of PROJECT_LEVEL_ORDER) {
      const found = pool.find((p) => p.level === lv);
      if (found) picked.push(found);
    }
    for (const item of pool) {
      if (picked.length >= 5) break;
      if (!picked.some((x) => x.id === item.id)) picked.push(item);
    }
    return picked.slice(0, 5);
  }, [originalProjects, selectedRole.slug, recSummary]);

  const expansionFiveForRole = useMemo(() => {
    const pool = expansionProjects.filter((p) => p.roleSlug === selectedRole.slug);
    if (recSummary && recSummary.expansionIds.length > 0 && pool.some((p) => recSummary.expansionIds.includes(p.id))) {
      const ordered = recSummary.expansionIds
        .map((id) => pool.find((p) => p.id === id))
        .filter((p): p is AcceleratorProject => Boolean(p));
      if (ordered.length > 0) return ordered;
    }
    return pool;
  }, [expansionProjects, selectedRole.slug, recSummary]);

  const matchesProjectFilters = useCallback(
    (p: AcceleratorProject) => {
      if (difficultyFilter !== 'All' && p.level !== difficultyFilter) return false;
      if (industryFilter !== 'All' && !p.industries.includes(industryFilter)) return false;
      if (expCategoryFilter !== 'All') {
        if (p.projectGroup !== 'real_world_expansion' || p.expansionCategory !== expCategoryFilter) return false;
      }
      return true;
    },
    [difficultyFilter, industryFilter, expCategoryFilter]
  );

  const visibleOriginalProjects = useMemo(
    () => (groupFilter === 'real_world_expansion' ? [] : originalFiveForRole.filter(matchesProjectFilters)),
    [groupFilter, originalFiveForRole, matchesProjectFilters]
  );
  const visibleExpansionProjects = useMemo(
    () => (groupFilter === 'original_core' ? [] : expansionFiveForRole.filter(matchesProjectFilters)),
    [groupFilter, expansionFiveForRole, matchesProjectFilters]
  );

  const runRecommendations = useCallback(
    async (roleSlug: string) => {
      setSelectedRoleSlug(roleSlug);
      setSection('recommendations');
      setRecLoading(true);
      try {
        const completedSkills = Object.values(progressMap)
          .filter((p) => p.status === 'completed')
          .map((p) => p.skillTitle);
        const inProgressSkills = Object.values(progressMap)
          .filter((p) => p.status === 'in_progress')
          .map((p) => p.skillTitle);
        const token = await getIdToken();
        const res = await devlearnFetch('/api/projects/recommendations', {
          method: 'POST',
          idToken: token,
          studentName,
          body: JSON.stringify({ roleSlug, completedSkills, inProgressSkills }),
        });
        if (res.ok) {
          const data = (await res.json()) as {
            projectIds?: string[];
            originalIds?: string[];
            expansionIds?: string[];
            readinessAvg?: number;
          };
          setRecSummary({
            originalIds: data.originalIds || data.projectIds || [],
            expansionIds: data.expansionIds || [],
            readinessAvg: data.readinessAvg || 0,
          });
        }
      } catch {
        // Local deterministic selection remains displayed
      } finally {
        setRecLoading(false);
      }
    },
    [progressMap, getIdToken, studentName]
  );

  const updateProjectState = useCallback(
    async (projectId: string, patch: Partial<StudentProjectState>) => {
      const optimistic: StudentProjectState = {
        ...(statesMap[projectId] || createEmptyState(projectId)),
        ...patch,
        projectId,
        updatedAt: new Date().toISOString(),
      };
      setStatesMap((prev) => ({ ...prev, [projectId]: optimistic }));
      try {
        const token = await getIdToken();
        const res = await devlearnFetch(`/api/projects/state/${encodeURIComponent(projectId)}`, {
          method: 'POST',
          idToken: token,
          studentName,
          body: JSON.stringify(patch),
        });
        if (res.ok) {
          const data = (await res.json()) as { state?: StudentProjectState };
          if (data.state) {
            setStatesMap((prev) => ({ ...prev, [projectId]: data.state! }));
          }
        }
      } catch {
        showToast('Could not sync change to server right now.', 'error');
      }
    },
    [statesMap, getIdToken, studentName, showToast]
  );

  const resetProjectFlowchart = useCallback(
    async (projectId: string) => {
      try {
        const token = await getIdToken();
        const res = await devlearnFetch(`/api/projects/state/${encodeURIComponent(projectId)}/reset`, {
          method: 'POST',
          idToken: token,
          studentName,
        });
        if (res.ok) {
          const data = (await res.json()) as { state?: StudentProjectState };
          if (data.state) setStatesMap((prev) => ({ ...prev, [projectId]: data.state! }));
          showToast('Flowchart reset to starting step.', 'info');
        }
      } catch {
        showToast('Failed to reset flowchart.', 'error');
      }
    },
    [getIdToken, studentName, showToast]
  );

  const openWorkspace = (projectId: string, tab: typeof workspaceInitialTab = 'details') => {
    setActiveProjectId(projectId);
    setWorkspaceInitialTab(tab);
    setSection('workspace');
  };

  const getAdminToken = useCallback(async () => {
    try {
      const fbToken = await getIdToken();
      if (fbToken && user?.email === 'datasciencecity23@gmail.com') return fbToken;
    } catch {
      // ignore
    }
    return null;
  }, [getIdToken, user?.email]);

  const filteredRoles = useMemo(() => {
    const q = roleSearch.trim().toLowerCase();
    return allRoles.filter((r) => {
      if (categoryFilter !== 'All' && r.category !== categoryFilter) return false;
      if (industryFilter !== 'All' && !r.industries.includes(industryFilter)) return false;
      if (q && !`${r.name} ${r.category} ${r.summary} ${r.languages.join(' ')}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [allRoles, categoryFilter, industryFilter, roleSearch]);

  const allUniqueTools = useMemo(() => getAllUniqueTools(allRoles), [allRoles]);
  const filteredTools = useMemo(() => {
    const q = toolSearch.trim().toLowerCase();
    return allUniqueTools.filter((tool) => {
      if (toolPricingFilter !== 'All' && tool.pricing !== toolPricingFilter) return false;
      if (toolRoleFilter !== 'All' && !tool.roles.includes(toolRoleFilter)) return false;
      if (q && !`${tool.name} ${tool.category} ${tool.purpose} ${tool.roles.join(' ')}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [allUniqueTools, toolPricingFilter, toolRoleFilter, toolSearch]);

  const dashboardProjects = useMemo(() => {
    const list = allProjects.filter((p) => {
      const st = statesMap[p.id];
      if (dashboardFilter === 'saved') return Boolean(st?.bookmarked);
      if (dashboardFilter === 'in_progress') return st?.status === 'in_progress';
      if (dashboardFilter === 'completed') return st?.status === 'completed';
      return Boolean(st?.bookmarked || st?.status === 'in_progress' || st?.status === 'completed' || mentorSummary[p.id]);
    });
    return list;
  }, [allProjects, statesMap, dashboardFilter, mentorSummary]);

  const placementProjects = useMemo(() => {
    return allProjects.filter((p) => {
      if (p.roleSlug !== selectedRole.slug && industryFilter === 'All') return false;
      if (industryFilter !== 'All' && !p.industries.includes(industryFilter)) return false;
      return true;
    }).slice(0, 12);
  }, [allProjects, selectedRole.slug, industryFilter]);

  const navItems: Array<{ key: TopSection; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { key: 'home', label: 'Overview', icon: Rocket },
    { key: 'roles', label: 'Career Roles', icon: Compass },
    { key: 'recommendations', label: '10 Projects', icon: Sparkles },
    { key: 'tools', label: 'Tools Explorer', icon: Wrench },
    { key: 'skills', label: 'Skill Gaps', icon: Target },
    { key: 'placement', label: 'Placement Prep', icon: Briefcase },
    { key: 'dashboard', label: 'My Dashboard', icon: LayoutDashboard },
    { key: 'admin', label: 'Admin', icon: ShieldCheck },
  ];

  const savedCount = Object.values(statesMap).filter((s) => s.bookmarked).length;
  const ongoingCount = Object.values(statesMap).filter((s) => s.status === 'in_progress').length;
  const completedCount = Object.values(statesMap).filter((s) => s.status === 'completed').length;

  return (
    <div className="space-y-6 pb-8">
      {/* Top Section Header & Sub-Navigation */}
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-widest text-fuchsia-300">
              DEVLEARN 5X Project Accelerator
            </p>
            <h1 className="font-headline text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              AI-Powered Career Project Builder
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="px-3 py-1.5 rounded-lg border border-violet-400/30 bg-[#120A2E] text-violet-100 font-semibold">
              {allRoles.length} Roles · {originalProjects.length} Core + {expansionProjects.length} Real-World = {allProjects.length} Projects
            </span>
          </div>
        </div>

        <nav aria-label="Project Accelerator Sections" className="flex flex-wrap gap-1.5 border-b border-violet-400/20 pb-3">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = section === item.key || (section === 'workspace' && item.key === 'recommendations');
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setSection(item.key)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  active
                    ? 'sidebar-active-glow text-white'
                    : 'bg-[#100926]/80 border border-violet-400/15 text-slate-300 hover:text-white hover:border-violet-400/45'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* VIEW 1: ACCELERATOR HOME */}
      {section === 'home' && (
        <div className="space-y-6">
          <div className="relative overflow-hidden rounded-3xl border border-violet-400/35 bg-gradient-to-br from-[#1B0E4A] via-[#11092E] to-[#081229] p-6 sm:p-10">
            <div aria-hidden="true" className="pointer-events-none absolute -top-24 right-0 w-96 h-96 rounded-full bg-fuchsia-600/20 blur-3xl" />
            <div className="relative z-10 max-w-3xl space-y-4">
              <h2 className="font-headline text-2xl sm:text-4xl font-extrabold text-white leading-tight">
                Turn your learning courses into <span className="text-transparent bg-clip-text bg-gradient-to-r from-fuchsia-300 via-violet-300 to-cyan-300">ten portfolio-ready projects</span>.
              </h2>
              <p className="text-sm text-slate-200 leading-relaxed">
                Pick any of {allRoles.length} supported career roles to unlock 5 Original Core builds plus 5 Real-World Expansion builds — complete with domain-adapted 13-step guides, interactive per-project flowcharts, skill gap checks, and a project-scoped AI mentor.
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setSection('roles')}
                  className="px-5 py-2.5 rounded-xl text-sm font-bold text-white explore-cta cursor-pointer inline-flex items-center gap-2"
                >
                  <Compass className="w-4 h-4" /> Choose My Career Role
                </button>
                <button
                  type="button"
                  onClick={() => setSection('dashboard')}
                  className="px-5 py-2.5 rounded-xl text-sm font-semibold border border-violet-400/40 bg-white/[0.06] text-white hover:border-cyan-400/60 cursor-pointer"
                >
                  Open My Project Dashboard
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
            <StatCard label="Career Roles" value={String(allRoles.length)} accent="text-fuchsia-300" />
            <StatCard label="Original Core Builds" value={String(originalProjects.length)} accent="text-violet-300" />
            <StatCard label="Real-World Expansion" value={String(expansionProjects.length)} accent="text-emerald-300" />
            <StatCard label="Total Unique Projects" value={String(allProjects.length)} accent="text-cyan-300" />
            <StatCard label="Your Completed" value={String(completedCount)} accent="text-amber-300" />
          </div>

          <div className="space-y-3">
            <h3 className="font-headline text-base font-bold text-white">Explore {allCategories.length} Engineering & Tech Domains</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {allCategories.map((cat) => {
                const count = allRoles.filter((r) => r.category === cat).length;
                const projCount = allProjects.filter((p) => p.category === cat).length;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      setCategoryFilter(cat);
                      setSection('roles');
                    }}
                    className="text-left rounded-2xl border border-violet-400/25 bg-[#110A2B]/85 p-4 hover:border-fuchsia-400/60 transition-colors cursor-pointer"
                  >
                    <p className="text-sm font-bold text-white">{cat}</p>
                    <p className="text-xs text-slate-400 mt-1">{count} career roles · {projCount} unique projects</p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* VIEW 2: CAREER ROLE SELECTION (33+ roles) */}
      {section === 'roles' && (
        <div className="space-y-4">
          <div className="flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={roleSearch}
                onChange={(e) => setRoleSearch(e.target.value)}
                placeholder="Search career role, skill, or language..."
                className="w-full rounded-xl border border-violet-400/30 bg-[#100926] pl-9 pr-3 py-2.5 text-xs text-white"
              />
            </div>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="rounded-xl border border-violet-400/30 bg-[#100926] px-3 py-2.5 text-xs text-white"
            >
              <option value="All">All Domains ({allCategories.length})</option>
              {allCategories.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <select
              value={industryFilter}
              onChange={(e) => setIndustryFilter(e.target.value)}
              className="rounded-xl border border-violet-400/30 bg-[#100926] px-3 py-2.5 text-xs text-white"
            >
              <option value="All">All Industries ({allIndustries.length})</option>
              {allIndustries.map((ind) => (
                <option key={ind} value={ind}>{ind}</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredRoles.map((role) => (
              <div
                key={role.slug}
                className="rounded-2xl border border-violet-400/25 bg-[#110A2B]/90 p-5 flex flex-col justify-between gap-4 hover:border-fuchsia-400/55 transition-colors"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-fuchsia-300">
                      {role.category}
                    </span>
                    {role.isCustom && (
                      <span className="text-[10px] px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-200 border border-cyan-400/30">
                        Custom
                      </span>
                    )}
                  </div>
                  <h3 className="font-headline text-base font-bold text-white">{role.name}</h3>
                  <p className="text-xs text-slate-300 leading-relaxed">{role.summary}</p>
                  <div className="flex flex-wrap gap-1 pt-1">
                    {role.languages.slice(0, 4).map((l) => (
                      <span key={l} className="text-[10px] px-2 py-0.5 rounded bg-white/[0.06] text-slate-200 border border-white/10">
                        {l}
                      </span>
                    ))}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void runRecommendations(role.slug)}
                  className="w-full py-2.5 rounded-xl text-xs font-bold text-white explore-cta cursor-pointer inline-flex items-center justify-center gap-1.5"
                >
                  <Sparkles className="w-3.5 h-3.5" /> Explore 10 Projects (5 + 5)
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* VIEW 3: 10 PROJECTS (5 ORIGINAL CORE + 5 REAL-WORLD EXPANSION) */}
      {section === 'recommendations' && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-violet-400/30 bg-[#110A2B]/90 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="text-[11px] font-bold uppercase tracking-wider text-cyan-300">
                  {originalFiveForRole.length} Core + {expansionFiveForRole.length} Real-World Projects
                </p>
                <h2 className="font-headline text-xl font-bold text-white">{selectedRole.name}</h2>
                <p className="text-xs text-slate-300">{selectedRole.summary}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={selectedRoleSlug}
                  onChange={(e) => void runRecommendations(e.target.value)}
                  className="rounded-xl border border-violet-400/35 bg-[#0A061C] px-3 py-2 text-xs text-white"
                >
                  {allRoles.map((r) => (
                    <option key={r.slug} value={r.slug}>{r.name}</option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => setSection('roles')}
                  className="px-3.5 py-2 rounded-xl text-xs font-semibold border border-violet-400/30 bg-white/[0.05] text-white cursor-pointer"
                >
                  Browse All Roles
                </button>
              </div>
            </div>

            {/* Filters */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 pt-3 border-t border-white/10">
              <select
                value={groupFilter}
                onChange={(e) => setGroupFilter(e.target.value as 'all' | ProjectGroup)}
                className="rounded-xl border border-violet-400/25 bg-[#0A061C] px-3 py-2 text-xs text-white"
              >
                <option value="all">All Groups (Original + Real-World)</option>
                <option value="original_core">Original Core Only (Batch 1)</option>
                <option value="real_world_expansion">Real-World Expansion Only (Batch 2)</option>
              </select>
              <select
                value={expCategoryFilter}
                onChange={(e) => setExpCategoryFilter(e.target.value as 'All' | ExpansionCategory)}
                className="rounded-xl border border-violet-400/25 bg-[#0A061C] px-3 py-2 text-xs text-white"
              >
                <option value="All">All Expansion Categories</option>
                {EXPANSION_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
              <select
                value={difficultyFilter}
                onChange={(e) => setDifficultyFilter(e.target.value as 'All' | ProjectDifficulty)}
                className="rounded-xl border border-violet-400/25 bg-[#0A061C] px-3 py-2 text-xs text-white"
              >
                <option value="All">All Difficulty Levels</option>
                {PROJECT_LEVEL_ORDER.map((lv) => (
                  <option key={lv} value={lv}>{lv}</option>
                ))}
              </select>
              <select
                value={industryFilter}
                onChange={(e) => setIndustryFilter(e.target.value)}
                className="rounded-xl border border-violet-400/25 bg-[#0A061C] px-3 py-2 text-xs text-white"
              >
                <option value="All">All Industries ({allIndustries.length})</option>
                {allIndustries.map((ind) => (
                  <option key={ind} value={ind}>{ind}</option>
                ))}
              </select>
            </div>
          </div>

          {recLoading && (
            <p className="text-xs text-violet-200">Personalizing your original core & real-world expansion projects...</p>
          )}

          {/* SECTION 1: ORIGINAL 5 CAREER LEARNING PROJECTS */}
          {groupFilter !== 'real_world_expansion' && expCategoryFilter === 'All' && (
            <section className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <h3 className="font-headline text-base font-bold text-white">
                    Original 5 Career Learning Projects
                  </h3>
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border border-violet-400/50 bg-violet-500/20 text-violet-100">
                    Original 5 · Batch 1
                  </span>
                </div>
                <span className="text-xs text-slate-400">
                  Showing {visibleOriginalProjects.length} of {originalFiveForRole.length} preserved builds
                </span>
              </div>

              {visibleOriginalProjects.length === 0 ? (
                <p className="text-xs text-slate-400 rounded-xl border border-dashed border-violet-400/25 bg-[#0F0826] p-4">
                  No original core projects match the current difficulty/industry filter.
                </p>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {visibleOriginalProjects.map((proj, idx) => (
                    <ProjectCard
                      key={proj.id}
                      proj={proj}
                      index={idx}
                      wide={visibleOriginalProjects.length === 5 && idx === 4}
                      state={statesMap[proj.id]}
                      readinessPercent={computeSkillReadiness(proj, progressMap).readinessPercent}
                      onToggleBookmark={() => void updateProjectState(proj.id, { bookmarked: !statesMap[proj.id]?.bookmarked })}
                      onOpenWorkspace={(tab) => openWorkspace(proj.id, tab)}
                    />
                  ))}
                </div>
              )}
            </section>
          )}

          {/* SECTION 2: ADDITIONAL 5 REAL-WORLD EXPANSION PROJECTS */}
          {groupFilter !== 'original_core' && (
            <section className="space-y-3 pt-2 border-t border-emerald-400/20">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <h3 className="font-headline text-base font-bold text-white">
                    Additional 5 Real-World Expansion Projects
                  </h3>
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border border-emerald-400/50 bg-emerald-500/20 text-emerald-100">
                    Real-World 5 · Batch 2
                  </span>
                </div>
                <span className="text-xs text-slate-400">
                  Showing {visibleExpansionProjects.length} of {expansionFiveForRole.length} real-world problem-solving builds
                </span>
              </div>

              {visibleExpansionProjects.length === 0 ? (
                <p className="text-xs text-slate-400 rounded-xl border border-dashed border-emerald-400/25 bg-[#0F0826] p-4">
                  No real-world expansion projects match the current filters.
                </p>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {visibleExpansionProjects.map((proj, idx) => (
                    <ProjectCard
                      key={proj.id}
                      proj={proj}
                      index={idx}
                      wide={visibleExpansionProjects.length === 5 && idx === 4}
                      state={statesMap[proj.id]}
                      readinessPercent={computeSkillReadiness(proj, progressMap).readinessPercent}
                      onToggleBookmark={() => void updateProjectState(proj.id, { bookmarked: !statesMap[proj.id]?.bookmarked })}
                      onOpenWorkspace={(tab) => openWorkspace(proj.id, tab)}
                      isExpansion
                    />
                  ))}
                </div>
              )}
            </section>
          )}
        </div>
      )}

      {/* VIEW 4 & 5 & 6 & 8: PROJECT DETAILS / 7-STAGE WORKSPACE / FLOWCHART / MENTOR */}
      {section === 'workspace' && activeProject && (
        <ProjectWorkspaceView
          key={`${activeProject.id}-${workspaceInitialTab}`}
          project={activeProject}
          state={statesMap[activeProject.id] || createEmptyState(activeProject.id)}
          progressMap={progressMap}
          initialTab={workspaceInitialTab}
          getIdToken={getIdToken}
          studentName={studentName}
          onNavigate={navigate}
          onBack={() => {
            setSelectedRoleSlug(activeProject.roleSlug);
            setSection('recommendations');
          }}
          onUpdateState={(patch) => updateProjectState(activeProject.id, patch)}
          onResetFlowchart={() => resetProjectFlowchart(activeProject.id)}
          onNotify={showToast}
        />
      )}

      {/* VIEW 7: TOOLS & TECHNOLOGY EXPLORER */}
      {section === 'tools' && (
        <div className="space-y-4">
          <div className="flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={toolSearch}
                onChange={(e) => setToolSearch(e.target.value)}
                placeholder="Search tool, framework, or purpose..."
                className="w-full rounded-xl border border-violet-400/30 bg-[#100926] pl-9 pr-3 py-2.5 text-xs text-white"
              />
            </div>
            <select
              value={toolPricingFilter}
              onChange={(e) => setToolPricingFilter(e.target.value as 'All' | ToolPricing)}
              className="rounded-xl border border-violet-400/30 bg-[#100926] px-3 py-2.5 text-xs text-white"
            >
              <option value="All">All Pricing</option>
              <option value="Free">Free</option>
              <option value="Freemium">Freemium</option>
              <option value="Paid">Paid</option>
            </select>
            <select
              value={toolRoleFilter}
              onChange={(e) => setToolRoleFilter(e.target.value)}
              className="rounded-xl border border-violet-400/30 bg-[#100926] px-3 py-2.5 text-xs text-white"
            >
              <option value="All">All Career Roles</option>
              {allRoles.map((r) => (
                <option key={r.slug} value={r.name}>{r.name}</option>
              ))}
            </select>
          </div>
          <p className="text-xs text-slate-400">Showing {filteredTools.length} verified industry tools with official documentation links.</p>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {filteredTools.map((tool) => (
              <a
                key={tool.name}
                href={tool.officialUrl}
                target="_blank"
                rel="noreferrer"
                className="rounded-2xl border border-violet-400/25 bg-[#110A2B]/90 p-4 space-y-2 hover:border-cyan-400/60 transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-headline text-sm font-bold text-white flex items-center gap-1.5">
                    {tool.name} <ExternalLink className="w-3 h-3 text-slate-400" />
                  </span>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                    tool.pricing === 'Free'
                      ? 'bg-emerald-500/20 text-emerald-200'
                      : tool.pricing === 'Freemium'
                      ? 'bg-cyan-500/20 text-cyan-200'
                      : 'bg-amber-500/20 text-amber-200'
                  }`}>
                    {tool.pricing}
                  </span>
                </div>
                <p className="text-xs text-slate-300">{tool.purpose}</p>
                <p className="text-[11px] text-violet-300 truncate">Roles: {tool.roles.slice(0, 3).join(', ')}{tool.roles.length > 3 ? ` +${tool.roles.length - 3}` : ''}</p>
              </a>
            ))}
          </div>
        </div>
      )}

      {/* VIEW 9: SKILL GAP ANALYZER */}
      {section === 'skills' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-violet-400/30 bg-[#110A2B]/90 p-5">
            <div>
              <h2 className="font-headline text-lg font-bold text-white">Skill Gap Analyzer</h2>
              <p className="text-xs text-slate-300">
                Compare your completed DEVLEARN courses against all {originalFiveForRole.length + expansionFiveForRole.length} builds ({originalFiveForRole.length} core + {expansionFiveForRole.length} real-world) for {selectedRole.name}.
              </p>
            </div>
            <select
              value={selectedRoleSlug}
              onChange={(e) => setSelectedRoleSlug(e.target.value)}
              className="rounded-xl border border-violet-400/35 bg-[#0A061C] px-3 py-2 text-xs text-white"
            >
              {allRoles.map((r) => (
                <option key={r.slug} value={r.slug}>{r.name}</option>
              ))}
            </select>
          </div>
          {([
            { label: 'Original 5 Core Learning Projects', items: originalFiveForRole, tone: 'text-violet-300' },
            { label: 'Additional 5 Real-World Expansion Projects', items: expansionFiveForRole, tone: 'text-emerald-300' },
          ] as const).map((group) => (
            <div key={group.label} className="space-y-3">
              <h3 className={`text-xs font-bold uppercase tracking-wider ${group.tone}`}>{group.label}</h3>
              {group.items.map((proj) => {
                const gap = computeSkillReadiness(proj, progressMap);
                return (
                  <div key={proj.id} className="rounded-2xl border border-violet-400/25 bg-[#110A2B]/90 p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="text-[10px] font-bold text-fuchsia-300 uppercase">
                          {proj.level}{proj.expansionCategory ? ` · ${proj.expansionCategory}` : ''}
                        </span>
                        <h4 className="font-headline text-sm font-bold text-white">{proj.title}</h4>
                      </div>
                      <span className="text-lg font-extrabold text-cyan-300">{gap.readinessPercent}% Ready</span>
                    </div>
                    <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                      <div className="h-full bg-gradient-to-r from-violet-500 to-cyan-400" style={{ width: `${gap.readinessPercent}%` }} />
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {gap.completedSkills.map((sk) => (
                        <span key={sk} className="text-[11px] px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/35 text-emerald-100">✓ {sk}</span>
                      ))}
                      {gap.missingSkills.map((sk) => (
                        <button
                          key={sk}
                          type="button"
                          onClick={() => navigate(`/academy?q=${encodeURIComponent(sk)}`)}
                          className="text-[11px] px-2 py-0.5 rounded bg-orange-500/20 border border-orange-400/35 text-orange-100 hover:border-white cursor-pointer"
                        >
                          Missing: {sk} → Learn
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      )}

      {/* VIEW 10: PLACEMENT PREPARATION & 14 INDUSTRIES */}
      {section === 'placement' && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-violet-400/30 bg-[#110A2B]/90 p-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-headline text-lg font-bold text-white">Placement & Industry Portfolio Prep</h2>
              <p className="text-xs text-slate-300">Filter by industry sector to align project narratives, resume bullets, and viva prep. DEVLEARN never guarantees placement.</p>
            </div>
            <select
              value={industryFilter}
              onChange={(e) => setIndustryFilter(e.target.value)}
              className="rounded-xl border border-violet-400/35 bg-[#0A061C] px-3 py-2 text-xs text-white"
            >
              <option value="All">All 14+ Industries</option>
              {allIndustries.map((ind) => (
                <option key={ind} value={ind}>{ind}</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {placementProjects.map((proj) => (
              <div key={proj.id} className="rounded-2xl border border-violet-400/25 bg-[#110A2B]/90 p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[10px] font-bold uppercase text-cyan-300">{proj.roleName} · {proj.level}</span>
                  {proj.projectGroup === 'real_world_expansion' && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/40 text-emerald-200">
                      Real-World
                    </span>
                  )}
                </div>
                <h3 className="font-headline text-sm font-bold text-white">{proj.title}</h3>
                <p className="text-xs text-slate-300"><strong>Interview Focus:</strong> {proj.interviewRelevance}</p>
                <p className="text-xs text-slate-400 bg-[#0A061C] border border-white/10 rounded-lg p-2.5">{proj.resumeDescription}</p>
                <button
                  type="button"
                  onClick={() => openWorkspace(proj.id, 'placement')}
                  className="text-xs font-semibold text-fuchsia-300 hover:text-white cursor-pointer"
                >
                  Open Viva Questions & Checklist →
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* VIEW 11: STUDENT PROJECT DASHBOARD */}
      {section === 'dashboard' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <StatCard label="Projects Per Role" value={String(originalFiveForRole.length + expansionFiveForRole.length)} accent="text-violet-300" />
            <StatCard label="Saved Bookmarks" value={String(savedCount)} accent="text-amber-300" />
            <StatCard label="Ongoing Builds" value={String(ongoingCount)} accent="text-cyan-300" />
            <StatCard label="Completed Builds" value={String(completedCount)} accent="text-emerald-300" />
          </div>

          <div className="flex flex-wrap gap-2">
            {([
              ['all', 'All Active & Saved'],
              ['saved', 'Saved'],
              ['in_progress', 'Ongoing'],
              ['completed', 'Completed'],
            ] as const).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setDashboardFilter(key)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer ${
                  dashboardFilter === key
                    ? 'bg-violet-600/35 border-violet-300 text-white'
                    : 'bg-[#100926] border-white/10 text-slate-300'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {dashboardProjects.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-violet-400/30 bg-[#100926] p-8 text-center space-y-3">
              <FolderGit2 className="w-8 h-8 text-fuchsia-300 mx-auto" />
              <p className="text-sm font-bold text-white">No projects tracked yet in this view</p>
              <p className="text-xs text-slate-400">Pick a career role to explore your 5 original core + 5 real-world expansion projects and start tracking progress.</p>
              <button
                type="button"
                onClick={() => setSection('roles')}
                className="px-4 py-2 rounded-xl text-xs font-bold text-white explore-cta cursor-pointer"
              >
                Pick Career Role
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {dashboardProjects.map((proj) => {
                const st = statesMap[proj.id];
                const mentorInfo = mentorSummary[proj.id];
                return (
                  <div key={proj.id} className="rounded-2xl border border-violet-400/25 bg-[#110A2B]/90 p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[10px] font-bold uppercase text-fuchsia-300">
                        {proj.roleName} · {proj.level}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {proj.projectGroup === 'real_world_expansion' && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/40 text-emerald-200">
                            Real-World
                          </span>
                        )}
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-white/10 text-white capitalize">
                          {st?.status?.replace('_', ' ') || 'tracked'}
                        </span>
                      </div>
                    </div>
                    <h3 className="font-headline text-base font-bold text-white">{proj.title}</h3>
                    {st?.githubUrl && (
                      <a href={st.githubUrl} target="_blank" rel="noreferrer" className="block text-[11px] text-cyan-300 truncate hover:underline">
                        GitHub: {st.githubUrl}
                      </a>
                    )}
                    {mentorInfo && (
                      <p className="text-[11px] text-slate-400 truncate">
                        AI Mentor ({mentorInfo.count} msgs): {mentorInfo.lastMessage}
                      </p>
                    )}
                    <button
                      type="button"
                      onClick={() => openWorkspace(proj.id, 'stages')}
                      className="px-4 py-2 rounded-xl text-xs font-semibold text-white explore-cta cursor-pointer"
                    >
                      Continue Building
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* VIEW 12: ADMIN PROJECT MANAGER */}
      {section === 'admin' && (
        <ProjectAdminManager
          categories={allCategories}
          industries={allIndustries}
          roles={allRoles}
          customRoles={customRoles}
          customProjects={customProjects}
          getAdminToken={getAdminToken}
          onCatalogChanged={loadCatalog}
        />
      )}
    </div>
  );
}

function ProjectCard({
  proj,
  index,
  wide,
  state,
  readinessPercent,
  onToggleBookmark,
  onOpenWorkspace,
  isExpansion,
}: {
  proj: AcceleratorProject;
  index: number;
  wide?: boolean;
  state?: StudentProjectState;
  readinessPercent: number;
  onToggleBookmark: () => void;
  onOpenWorkspace: (tab: 'details' | 'stages' | 'flowchart' | 'mentor' | 'skills' | 'placement') => void;
  isExpansion?: boolean;
}) {
  const meta = PROJECT_LEVEL_META[proj.level];
  const expMeta = proj.expansionCategory ? EXPANSION_CATEGORY_META[proj.expansionCategory] : null;
  const completedItems = (state?.checklistDone || []).length;
  const totalItems = proj.stages.reduce((acc, s) => acc + s.checklist.length, 0);
  const progressPct = totalItems ? Math.round((completedItems / totalItems) * 100) : 0;

  return (
    <article
      className={`rounded-2xl border ${
        isExpansion ? 'border-emerald-400/35' : 'border-violet-400/30'
      } bg-[#110A2B]/95 overflow-hidden flex flex-col ${wide ? 'lg:col-span-2' : ''}`}
    >
      <div className={`bg-gradient-to-r ${proj.visualGradient} px-5 py-4 flex flex-wrap items-center justify-between gap-2`}>
        <div className="flex flex-wrap items-center gap-1.5">
          <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full border ${meta.badgeClass}`}>
            #{index + 1} · {proj.level}
          </span>
          {isExpansion && expMeta && proj.expansionCategory && (
            <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full border ${expMeta.badgeClass}`}>
              {expMeta.short}
            </span>
          )}
          {!isExpansion && (
            <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full border border-white/25 bg-black/25 text-white/95">
              {proj.projectType}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-semibold text-white/90">{proj.estimatedTime}</span>
          <button
            type="button"
            onClick={onToggleBookmark}
            aria-label="Bookmark project"
            className={`w-7 h-7 rounded-lg inline-flex items-center justify-center border cursor-pointer ${
              state?.bookmarked
                ? 'bg-amber-400/30 border-amber-300 text-amber-100'
                : 'bg-black/30 border-white/25 text-white hover:border-amber-300'
            }`}
          >
            <Bookmark className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
        <div className="space-y-2.5">
          <h3 className="font-headline text-lg font-bold text-white">{proj.title}</h3>
          <p className="text-xs text-slate-300 leading-relaxed">{proj.problemStatement}</p>
          <div className="flex flex-wrap gap-1.5 pt-1">
            {proj.requiredSkills.slice(0, 6).map((sk) => (
              <span key={sk} className="text-[10px] px-2 py-0.5 rounded bg-violet-500/15 border border-violet-400/30 text-violet-100">
                {sk}
              </span>
            ))}
          </div>
          {isExpansion && proj.industries.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {proj.industries.slice(0, 3).map((ind) => (
                <span key={ind} className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/10 border border-emerald-400/25 text-emerald-200">
                  {ind}
                </span>
              ))}
            </div>
          )}
          <div className="grid grid-cols-2 gap-3 pt-1">
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-slate-400">Skill Match</span>
                <span className="font-bold text-cyan-300">{readinessPercent}%</span>
              </div>
              <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-violet-500 to-cyan-400"
                  style={{ width: `${readinessPercent}%` }}
                />
              </div>
            </div>
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-slate-400">Checklist</span>
                <span className="font-bold text-emerald-300">{progressPct}%</span>
              </div>
              <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-cyan-400"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onOpenWorkspace('details')}
            className="flex-1 min-w-[130px] py-2 rounded-xl text-xs font-bold text-white explore-cta cursor-pointer"
          >
            Open Project Workspace
          </button>
          <button
            type="button"
            onClick={() => onOpenWorkspace('flowchart')}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold border border-cyan-400/40 bg-cyan-500/10 text-cyan-100 hover:bg-cyan-500/20 cursor-pointer inline-flex items-center gap-1"
          >
            <GitBranch className="w-3.5 h-3.5" /> Flowchart
          </button>
          <button
            type="button"
            onClick={() => onOpenWorkspace('mentor')}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold border border-fuchsia-400/40 bg-fuchsia-500/10 text-fuchsia-100 hover:bg-fuchsia-500/20 cursor-pointer inline-flex items-center gap-1"
          >
            <Bot className="w-3.5 h-3.5" /> AI Mentor
          </button>
        </div>
      </div>
    </article>
  );
}

function StatCard({ label, value, accent }: { label: string; value: string; accent: string }) {
  return (
    <div className="rounded-2xl border border-violet-400/25 bg-[#110A2B]/85 p-4">
      <p className={`font-headline text-2xl font-extrabold ${accent}`}>{value}</p>
      <p className="text-[11px] text-slate-400 mt-0.5">{label}</p>
    </div>
  );
}
