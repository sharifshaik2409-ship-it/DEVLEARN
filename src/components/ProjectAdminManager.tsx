import React, { useState } from 'react';
import { Lock, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import type {
  AcceleratorProject,
  AcceleratorRoleDef,
  ProjectDifficulty,
  ToolPricing,
} from '../types/projectAccelerator';
import { PROJECT_LEVEL_ORDER } from '../types/projectAccelerator';

export function ProjectAdminManager({
  categories,
  industries,
  roles,
  customRoles,
  customProjects,
  getAdminToken,
  onCatalogChanged,
}: {
  categories: string[];
  industries: string[];
  roles: AcceleratorRoleDef[];
  customRoles: AcceleratorRoleDef[];
  customProjects: AcceleratorProject[];
  getAdminToken: () => Promise<string | null>;
  onCatalogChanged: () => Promise<void>;
}) {
  const [statusMsg, setStatusMsg] = useState<{ text: string; type: 'ok' | 'err' } | null>(null);
  const [busy, setBusy] = useState(false);

  // Domain / Industry quick forms
  const [newDomain, setNewDomain] = useState('');
  const [newIndustry, setNewIndustry] = useState('');

  // Custom role form
  const [roleName, setRoleName] = useState('');
  const [roleCategory, setRoleCategory] = useState(categories[0] || 'Software Development');
  const [roleSummary, setRoleSummary] = useState('');
  const [roleLangs, setRoleLangs] = useState('Python, SQL');
  const [roleIndustries, setRoleIndustries] = useState('Education, E-commerce');
  const [toolName, setToolName] = useState('');
  const [toolUrl, setToolUrl] = useState('https://');
  const [toolPricing, setToolPricing] = useState<ToolPricing>('Free');
  const [toolPurpose, setToolPurpose] = useState('');

  // Custom project form
  const [projRole, setProjRole] = useState(roles[0]?.slug || 'software-engineer');
  const [projLevel, setProjLevel] = useState<ProjectDifficulty>('Beginner');
  const [projTitle, setProjTitle] = useState('');
  const [projProblem, setProjProblem] = useState('');
  const [projUseCase, setProjUseCase] = useState('');
  const [projUsers, setProjUsers] = useState('');
  const [projSkills, setProjSkills] = useState('');
  const [projApis, setProjApis] = useState('Local JSON/CSV sample');
  const [projOutput, setProjOutput] = useState('');
  const [projInterview, setProjInterview] = useState('');

  const callAdmin = async (url: string, method: string, body?: unknown) => {
    setBusy(true);
    setStatusMsg(null);
    try {
      const token = await getAdminToken();
      if (!token) {
        setStatusMsg({
          text: 'Sign in as Administrator (via /admin or the bootstrap Gmail account) to manage catalog entries.',
          type: 'err',
        });
        return false;
      }
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: body ? JSON.stringify(body) : undefined,
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setStatusMsg({ text: data.error || 'Admin request failed.', type: 'err' });
        return false;
      }
      await onCatalogChanged();
      setStatusMsg({ text: 'Catalog updated and saved on the server.', type: 'ok' });
      return true;
    } catch {
      setStatusMsg({ text: 'Network error while updating catalog.', type: 'err' });
      return false;
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-violet-400/35 bg-[#110A2B]/90 p-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="w-10 h-10 rounded-xl bg-violet-600/30 border border-violet-400/40 inline-flex items-center justify-center text-violet-200">
            <ShieldCheck className="w-5 h-5" />
          </span>
          <div>
            <h3 className="font-headline text-base font-bold text-white">Admin Project Manager</h3>
            <p className="text-xs text-slate-300">
              Add new domains, industries, career roles, and projects live without editing source code.
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-3 py-1.5 rounded-lg border border-amber-400/40 bg-amber-500/10 text-amber-200">
          <Lock className="w-3.5 h-3.5" /> Protected admin actions
        </span>
      </div>

      {statusMsg && (
        <div
          className={`rounded-xl px-4 py-3 text-xs font-semibold border ${
            statusMsg.type === 'ok'
              ? 'border-emerald-400/45 bg-emerald-500/15 text-emerald-100'
              : 'border-rose-400/45 bg-rose-500/15 text-rose-100'
          }`}
        >
          {statusMsg.text}
        </div>
      )}

      {/* Quick Domain & Industry add */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!newDomain.trim()) return;
            const ok = await callAdmin('/api/admin/projects/domain', 'POST', { name: newDomain.trim() });
            if (ok) setNewDomain('');
          }}
          className="rounded-2xl border border-violet-400/25 bg-[#100926] p-4 space-y-3"
        >
          <p className="text-xs font-bold text-white">Add New Domain Category</p>
          <div className="flex gap-2">
            <input
              type="text"
              value={newDomain}
              onChange={(e) => setNewDomain(e.target.value)}
              placeholder="e.g., Quantum & Simulation"
              className="flex-1 rounded-lg border border-violet-400/30 bg-[#0A061C] px-3 py-2 text-xs text-white"
            />
            <button
              type="submit"
              disabled={busy}
              className="px-3.5 py-2 rounded-lg text-xs font-semibold text-white explore-cta cursor-pointer disabled:opacity-50"
            >
              <Plus className="w-3.5 h-3.5 inline mr-1" /> Add
            </button>
          </div>
          <p className="text-[11px] text-slate-400">Active domains: {categories.length}</p>
        </form>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!newIndustry.trim()) return;
            const ok = await callAdmin('/api/admin/projects/industry', 'POST', { name: newIndustry.trim() });
            if (ok) setNewIndustry('');
          }}
          className="rounded-2xl border border-violet-400/25 bg-[#100926] p-4 space-y-3"
        >
          <p className="text-xs font-bold text-white">Add New Industry</p>
          <div className="flex gap-2">
            <input
              type="text"
              value={newIndustry}
              onChange={(e) => setNewIndustry(e.target.value)}
              placeholder="e.g., Space Logistics"
              className="flex-1 rounded-lg border border-violet-400/30 bg-[#0A061C] px-3 py-2 text-xs text-white"
            />
            <button
              type="submit"
              disabled={busy}
              className="px-3.5 py-2 rounded-lg text-xs font-semibold text-white explore-cta cursor-pointer disabled:opacity-50"
            >
              <Plus className="w-3.5 h-3.5 inline mr-1" /> Add
            </button>
          </div>
          <p className="text-[11px] text-slate-400">Active industries: {industries.length}</p>
        </form>
      </div>

      {/* Add Custom Career Role */}
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const ok = await callAdmin('/api/admin/projects/role', 'POST', {
            name: roleName.trim(),
            category: roleCategory,
            summary: roleSummary.trim(),
            languages: roleLangs.split(',').map((s) => s.trim()).filter(Boolean),
            industries: roleIndustries.split(',').map((s) => s.trim()).filter(Boolean),
            tools: [
              {
                name: toolName.trim() || 'VS Code',
                category: 'Core Tool',
                pricing: toolPricing,
                officialUrl: toolUrl.trim().startsWith('http') ? toolUrl.trim() : 'https://code.visualstudio.com/docs',
                purpose: toolPurpose.trim() || 'Primary engineering workspace',
              },
            ],
          });
          if (ok) {
            setRoleName('');
            setRoleSummary('');
            setToolName('');
            setToolPurpose('');
          }
        }}
        className="rounded-2xl border border-violet-400/25 bg-[#100926] p-5 space-y-4"
      >
        <h4 className="font-headline text-sm font-bold text-white">Add Custom Career Role</h4>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          <input
            required
            value={roleName}
            onChange={(e) => setRoleName(e.target.value)}
            placeholder="Role Name (e.g., Robotics Perception Engineer)"
            className="rounded-lg border border-violet-400/30 bg-[#0A061C] px-3 py-2 text-xs text-white"
          />
          <select
            value={roleCategory}
            onChange={(e) => setRoleCategory(e.target.value)}
            className="rounded-lg border border-violet-400/30 bg-[#0A061C] px-3 py-2 text-xs text-white"
          >
            {categories.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <input
            required
            value={roleLangs}
            onChange={(e) => setRoleLangs(e.target.value)}
            placeholder="Languages (comma-separated)"
            className="rounded-lg border border-violet-400/30 bg-[#0A061C] px-3 py-2 text-xs text-white"
          />
          <input
            required
            value={roleIndustries}
            onChange={(e) => setRoleIndustries(e.target.value)}
            placeholder="Industries (comma-separated)"
            className="rounded-lg border border-violet-400/30 bg-[#0A061C] px-3 py-2 text-xs text-white"
          />
          <input
            required
            value={toolName}
            onChange={(e) => setToolName(e.target.value)}
            placeholder="Primary Tool Name"
            className="rounded-lg border border-violet-400/30 bg-[#0A061C] px-3 py-2 text-xs text-white"
          />
          <select
            value={toolPricing}
            onChange={(e) => setToolPricing(e.target.value as ToolPricing)}
            className="rounded-lg border border-violet-400/30 bg-[#0A061C] px-3 py-2 text-xs text-white"
          >
            <option value="Free">Free</option>
            <option value="Freemium">Freemium</option>
            <option value="Paid">Paid</option>
          </select>
          <input
            value={toolUrl}
            onChange={(e) => setToolUrl(e.target.value)}
            placeholder="Official Tool Docs URL (https://...)"
            className="rounded-lg border border-violet-400/30 bg-[#0A061C] px-3 py-2 text-xs text-white"
          />
          <input
            value={toolPurpose}
            onChange={(e) => setToolPurpose(e.target.value)}
            placeholder="Tool purpose"
            className="rounded-lg border border-violet-400/30 bg-[#0A061C] px-3 py-2 text-xs text-white md:col-span-2"
          />
        </div>
        <textarea
          required
          rows={2}
          value={roleSummary}
          onChange={(e) => setRoleSummary(e.target.value)}
          placeholder="Concise summary of what this role builds in industry..."
          className="w-full rounded-lg border border-violet-400/30 bg-[#0A061C] px-3 py-2 text-xs text-white"
        />
        <button
          type="submit"
          disabled={busy}
          className="px-4 py-2 rounded-xl text-xs font-semibold text-white explore-cta cursor-pointer disabled:opacity-50"
        >
          Create Career Role
        </button>
      </form>

      {/* Add Custom Project */}
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const ok = await callAdmin('/api/admin/projects/project', 'POST', {
            roleSlug: projRole,
            level: projLevel,
            title: projTitle.trim(),
            problemStatement: projProblem.trim(),
            realWorldUseCase: projUseCase.trim(),
            targetUsers: projUsers.trim(),
            requiredSkills: projSkills.split(',').map((s) => s.trim()).filter(Boolean),
            apisAndDatasets: projApis.split(',').map((s) => s.trim()).filter(Boolean),
            expectedOutput: projOutput.trim(),
            industries: industries.slice(0, 2),
            interviewRelevance: projInterview.trim(),
          });
          if (ok) {
            setProjTitle('');
            setProjProblem('');
            setProjUseCase('');
            setProjUsers('');
            setProjSkills('');
            setProjOutput('');
            setProjInterview('');
          }
        }}
        className="rounded-2xl border border-violet-400/25 bg-[#100926] p-5 space-y-4"
      >
        <h4 className="font-headline text-sm font-bold text-white">Add Custom Project to Role</h4>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <select
            value={projRole}
            onChange={(e) => setProjRole(e.target.value)}
            className="rounded-lg border border-violet-400/30 bg-[#0A061C] px-3 py-2 text-xs text-white"
          >
            {roles.map((r) => (
              <option key={r.slug} value={r.slug}>{r.name}</option>
            ))}
          </select>
          <select
            value={projLevel}
            onChange={(e) => setProjLevel(e.target.value as ProjectDifficulty)}
            className="rounded-lg border border-violet-400/30 bg-[#0A061C] px-3 py-2 text-xs text-white"
          >
            {PROJECT_LEVEL_ORDER.map((lv) => (
              <option key={lv} value={lv}>{lv}</option>
            ))}
          </select>
          <input
            required
            value={projTitle}
            onChange={(e) => setProjTitle(e.target.value)}
            placeholder="Unique project title"
            className="rounded-lg border border-violet-400/30 bg-[#0A061C] px-3 py-2 text-xs text-white"
          />
          <input
            required
            value={projUsers}
            onChange={(e) => setProjUsers(e.target.value)}
            placeholder="Target users"
            className="rounded-lg border border-violet-400/30 bg-[#0A061C] px-3 py-2 text-xs text-white"
          />
          <input
            required
            value={projSkills}
            onChange={(e) => setProjSkills(e.target.value)}
            placeholder="Required skills (comma-separated)"
            className="rounded-lg border border-violet-400/30 bg-[#0A061C] px-3 py-2 text-xs text-white"
          />
          <input
            required
            value={projApis}
            onChange={(e) => setProjApis(e.target.value)}
            placeholder="APIs / Datasets (comma-separated)"
            className="rounded-lg border border-violet-400/30 bg-[#0A061C] px-3 py-2 text-xs text-white"
          />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <textarea
            required
            rows={2}
            value={projProblem}
            onChange={(e) => setProjProblem(e.target.value)}
            placeholder="Problem statement..."
            className="rounded-lg border border-violet-400/30 bg-[#0A061C] px-3 py-2 text-xs text-white"
          />
          <textarea
            required
            rows={2}
            value={projUseCase}
            onChange={(e) => setProjUseCase(e.target.value)}
            placeholder="Real-world use case..."
            className="rounded-lg border border-violet-400/30 bg-[#0A061C] px-3 py-2 text-xs text-white"
          />
          <input
            required
            value={projOutput}
            onChange={(e) => setProjOutput(e.target.value)}
            placeholder="Expected final output"
            className="rounded-lg border border-violet-400/30 bg-[#0A061C] px-3 py-2 text-xs text-white"
          />
          <input
            required
            value={projInterview}
            onChange={(e) => setProjInterview(e.target.value)}
            placeholder="Interview / viva relevance"
            className="rounded-lg border border-violet-400/30 bg-[#0A061C] px-3 py-2 text-xs text-white"
          />
        </div>
        <button
          type="submit"
          disabled={busy}
          className="px-4 py-2 rounded-xl text-xs font-semibold text-white explore-cta cursor-pointer disabled:opacity-50"
        >
          Publish Project
        </button>
      </form>

      {/* Existing Custom Entries */}
      {(customRoles.length > 0 || customProjects.length > 0) && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="rounded-2xl border border-white/10 bg-[#0E0824] p-4 space-y-2">
            <p className="text-xs font-bold text-white">Custom Roles ({customRoles.length})</p>
            {customRoles.map((r) => (
              <div key={r.slug} className="flex items-center justify-between gap-2 text-xs border border-white/10 rounded-lg px-3 py-2">
                <div>
                  <span className="font-semibold text-white">{r.name}</span>
                  <span className="text-slate-400 ml-2">{r.category}</span>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void callAdmin(`/api/admin/projects/role/${encodeURIComponent(r.slug)}`, 'DELETE')}
                  className="text-rose-300 hover:text-rose-200 cursor-pointer"
                  aria-label={`Delete ${r.name}`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
          <div className="rounded-2xl border border-white/10 bg-[#0E0824] p-4 space-y-2">
            <p className="text-xs font-bold text-white">Custom Projects ({customProjects.length})</p>
            {customProjects.map((p) => (
              <div key={p.id} className="flex items-center justify-between gap-2 text-xs border border-white/10 rounded-lg px-3 py-2">
                <div className="min-w-0">
                  <span className="font-semibold text-white truncate block">{p.title}</span>
                  <span className="text-slate-400">{p.roleName} · {p.level}</span>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void callAdmin(`/api/admin/projects/project/${encodeURIComponent(p.id)}`, 'DELETE')}
                  className="text-rose-300 hover:text-rose-200 cursor-pointer shrink-0"
                  aria-label={`Delete ${p.title}`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
