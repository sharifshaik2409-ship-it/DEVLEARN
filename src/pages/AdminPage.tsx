import React, { useCallback, useEffect, useState } from 'react';
import { Award, CheckCircle2, Clock, Lock, LogOut, ShieldAlert, ShieldCheck, Sparkles, Users } from 'lucide-react';
import { useApp } from '../context/AppContext';

interface AdminOverview {
  metrics: { youtubeUnitsUsed: number; youtubeDailyLimit: number; cacheEntries: number; aiRequestsToday: number };
  learningSessions: Array<{ userId: string; userEmail: string; displayName: string; minutesSpent: number; lastRoute: string; skillsCompleted: number; updatedAt: string }>;
  suspensions: Array<{ id: string; userName: string; userEmail: string; courseName: string; round: number; reason: string; suspendedAt: string; suspensionUntil: string; isActive: boolean; liftedBy?: string }>;
  attempts: Array<{ id: string; userName: string; courseId: string; round: number; status: string; score?: number; totalQuestions: number; violationCount: number }>;
  certificates: Array<{ id: string; certificateNumber: string; certificateName: string; courseName: string; certificateType: string; completionDate: string; verificationStatus: 'valid' | 'revoked'; achievementLevel?: string; percentage?: number; issuingPlatform?: string }>;
  courses: Array<{ id: string; name: string; category: string; domainName: string; round1PassMarks: number; round2PassMarks: number; round3PassMarks: number }>;
  customQuestions: Array<{ id: string; courseId: string; round: number; topic: string; questionText: string; approvalStatus: string }>;
  adminActions: Array<{ id: string; adminId: string; actionType: string; targetId: string; reason: string; occurredAt: string }>;
  upiSubmissions?: Array<{
    id: string;
    userName: string;
    userEmail: string;
    referenceId: string;
    referenceType: 'utr_12' | 'txn_23';
    rounds?: Array<1 | 2 | 3>;
    days: number;
    amountInr: number;
    status: 'pending_review' | 'approved' | 'rejected_suspended';
    submittedAt: string;
  }>;
}

export function AdminPage() {
  const { isAdmin: fbAdmin, getIdToken, showToast } = useApp();
  // Session token stays strictly in React memory (never stored in localStorage!)
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminEmailDisplay, setAdminEmailDisplay] = useState('');
  const [setupRequired, setSetupRequired] = useState(false);

  // Login / First-run Setup form (NO credentials ever hardcoded or shown!)
  const [emailInput, setEmailInput] = useState('');
  const [passInput, setPassInput] = useState('');
  const [authError, setAuthError] = useState('');

  const [tab, setTab] = useState<'users' | 'upi' | 'suspensions' | 'exams' | 'certs' | 'audit'>('users');
  const [overview, setOverview] = useState<AdminOverview | null>(null);

  // Create Course & AI MCQ states
  const [newCourseName, setNewCourseName] = useState('');
  const [newCourseCat, setNewCourseCat] = useState<'domain' | 'language'>('domain');
  const [newCourseDomain, setNewCourseDomain] = useState('Software Development');
  const [aiCourseId, setAiCourseId] = useState('lang-python');
  const [aiRound, setAiRound] = useState<1 | 2 | 3>(1);
  const [generatingAi, setGeneratingAi] = useState(false);

  // Certificate Search, Filter & Threshold Config
  const [certQuery, setCertQuery] = useState('');
  const [certStatusFilter, setCertStatusFilter] = useState<'all' | 'valid' | 'revoked'>('all');
  const [certConfig, setCertConfig] = useState({
    passingPct: 60,
    excellentMin: 90,
    veryGoodMin: 80,
    goodMin: 70,
    authorizedSignature: 'Sharif Shaik',
    organizationName: 'NEXORA',
  });
  const [savingCertCfg, setSavingCertCfg] = useState(false);

  const authHeaders = useCallback(async () => {
    const h: Record<string, string> = { 'Content-Type': 'application/json' };
    if (adminToken) {
      h.Authorization = `Bearer ${adminToken}`;
    } else if (fbAdmin) {
      const t = await getIdToken();
      if (t) h.Authorization = `Bearer ${t}`;
    }
    return h;
  }, [adminToken, fbAdmin, getIdToken]);

  const loadOverview = useCallback(async () => {
    const h = await authHeaders();
    if (!h.Authorization) return;
    const res = await fetch('/api/admin/overview', { headers: h });
    if (res.ok) {
      setOverview(await res.json());
    }
    const cfgRes = await fetch('/api/admin/certificates/config', { headers: h });
    if (cfgRes.ok) {
      const cfgData = await cfgRes.json();
      if (cfgData.config) setCertConfig(cfgData.config);
    }
  }, [authHeaders]);

  useEffect(() => {
    fetch('/api/admin/auth-status')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) setSetupRequired(Boolean(d.setupRequired));
      })
      .catch(() => null);
  }, []);

  useEffect(() => {
    if (adminToken || fbAdmin) {
      void loadOverview();
    }
  }, [adminToken, fbAdmin, loadOverview]);

  const handleAdminSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    const endpoint = setupRequired ? '/api/admin/setup' : '/api/admin/login';
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: emailInput.trim(), password: passInput }),
    });
    const data = await res.json();
    if (!res.ok) {
      setAuthError(data.error || 'Authentication failed.');
      return;
    }
    setAdminToken(data.token);
    setAdminEmailDisplay(data.email);
    setSetupRequired(false);
    setPassInput('');
    showToast('Administrator access verified.', 'success');
  };

  if (!adminToken && !fbAdmin) {
    return (
      <div className="max-w-md mx-auto py-14 space-y-6">
        <div className="text-center space-y-2">
          <span className="w-12 h-12 rounded-2xl bg-violet-600/20 border border-violet-400/40 inline-flex items-center justify-center">
            <Lock className="w-6 h-6 text-violet-300" />
          </span>
          <h1 className="font-display text-2xl font-bold">
            {setupRequired ? 'Claim Administrator Access' : 'Administrator Sign In'}
          </h1>
          <p className="text-xs text-light-on-surface-variant dark:text-slate-400">
            {setupRequired
              ? 'First-run setup: choose your admin email and a strong password (or set ADMIN_DASHBOARD_EMAIL and ADMIN_DASHBOARD_PASSWORD in Settings > Secrets).'
              : 'Private server-verified access for managing users, assessments, suspensions, and certificates.'}
          </p>
        </div>

        <form onSubmit={handleAdminSubmit} className="p-6 rounded-2xl bg-light-surface-container-low dark:bg-[#110A2B] border border-white/10 space-y-4">
          <input
            type="email"
            required
            autoComplete="off"
            value={emailInput}
            onChange={(e) => setEmailInput(e.target.value)}
            placeholder="Admin email"
            className="w-full px-3.5 py-2.5 rounded-xl bg-light-surface-container dark:bg-[#1A1142] border border-white/15 text-sm focus:outline-none focus:border-violet-400"
          />
          <input
            type="password"
            required
            minLength={setupRequired ? 8 : 1}
            autoComplete="new-password"
            value={passInput}
            onChange={(e) => setPassInput(e.target.value)}
            placeholder={setupRequired ? 'Create password (8+ chars)' : 'Password'}
            className="w-full px-3.5 py-2.5 rounded-xl bg-light-surface-container dark:bg-[#1A1142] border border-white/15 text-sm focus:outline-none focus:border-violet-400"
          />
          {authError && <p className="text-xs text-rose-400">{authError}</p>}
          <button type="submit" className="w-full py-2.5 rounded-xl text-xs font-bold text-white explore-cta cursor-pointer">
            {setupRequired ? 'Complete Setup & Open Console' : 'Sign In'}
          </button>
        </form>
      </div>
    );
  }

  const removeSuspension = async (id: string) => {
    const h = await authHeaders();
    const res = await fetch(`/api/admin/suspensions/${id}/remove`, {
      method: 'POST',
      headers: h,
      body: JSON.stringify({ reason: 'Manually lifted via NEXORA Admin Dashboard' }),
    });
    if (res.ok) {
      showToast('Suspension removed.', 'success');
      await loadOverview();
    }
  };

  const addCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    const h = await authHeaders();
    const res = await fetch('/api/admin/courses', {
      method: 'POST',
      headers: h,
      body: JSON.stringify({
        name: newCourseName,
        category: newCourseCat,
        domainName: newCourseDomain,
        badge: newCourseName.slice(0, 2),
      }),
    });
    if (res.ok) {
      setNewCourseName('');
      showToast('Added course to Assessment Center.', 'success');
      await loadOverview();
    }
  };

  const generateAiMcqs = async () => {
    setGeneratingAi(true);
    try {
      const h = await authHeaders();
      const res = await fetch('/api/admin/ai/generate-questions', {
        method: 'POST',
        headers: h,
        body: JSON.stringify({ courseId: aiCourseId, round: aiRound, count: 3 }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to generate MCQs.');
      showToast(`Generated ${data.drafts?.length || 0} draft MCQ(s) awaiting approval.`, 'success');
      await loadOverview();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Generation error.', 'error');
    } finally {
      setGeneratingAi(false);
    }
  };

  const approveQuestion = async (id: string) => {
    const h = await authHeaders();
    const res = await fetch(`/api/admin/questions/${id}/approve`, { method: 'POST', headers: h });
    if (res.ok) {
      showToast('Approved question into live bank.', 'success');
      await loadOverview();
    }
  };

  const toggleCertRevoke = async (id: string) => {
    const h = await authHeaders();
    const res = await fetch(`/api/admin/certificates/${id}/revoke`, {
      method: 'POST',
      headers: h,
      body: JSON.stringify({ reason: 'Toggled via NEXORA Admin Dashboard' }),
    });
    if (res.ok) {
      showToast('Updated certificate verification status.', 'info');
      await loadOverview();
    }
  };

  const saveCertConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingCertCfg(true);
    try {
      const h = await authHeaders();
      const res = await fetch('/api/admin/certificates/config', {
        method: 'POST',
        headers: h,
        body: JSON.stringify(certConfig),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save settings');
      if (data.config) setCertConfig(data.config);
      showToast('Certificate thresholds saved!', 'success');
      await loadOverview();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save settings.', 'error');
    } finally {
      setSavingCertCfg(false);
    }
  };

  const reviewUpi = async (id: string, decision: 'approve' | 'reject_suspend') => {
    const h = await authHeaders();
    const res = await fetch(`/api/admin/upi/${id}/review`, {
      method: 'POST',
      headers: h,
      body: JSON.stringify({
        decision,
        note: decision === 'approve' ? 'Verified in PhonePe bank statement' : 'Payment not found in PhonePe statement',
      }),
    });
    if (res.ok) {
      showToast(
        decision === 'approve' ? 'UPI payment approved & Premium activated!' : 'Submission rejected & account suspended.',
        decision === 'approve' ? 'success' : 'error'
      );
      await loadOverview();
    }
  };

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-emerald-400" /> NEXORA Admin Dashboard
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Track learners, study times, skills, exam suspensions, AI draft MCQs, and issued certificates.
          </p>
        </div>
        <div className="flex items-center gap-3 text-xs">
          {adminEmailDisplay && <span className="text-slate-400">{adminEmailDisplay}</span>}
          {adminToken && (
            <button type="button" onClick={() => setAdminToken(null)} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-500/20 text-rose-300 cursor-pointer">
              <LogOut className="w-3.5 h-3.5" /> Lock Session
            </button>
          )}
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-4 rounded-xl bg-light-surface-container-low dark:bg-[#110A2B] border border-white/10">
          <p className="text-xs text-slate-400 flex items-center gap-1.5"><Users className="w-3.5 h-3.5 text-cyan-400" /> Tracked Learners</p>
          <p className="font-mono text-2xl font-bold mt-1">{overview?.learningSessions.length || 0}</p>
        </div>
        <div className="p-4 rounded-xl bg-light-surface-container-low dark:bg-[#110A2B] border border-white/10">
          <p className="text-xs text-slate-400 flex items-center gap-1.5"><ShieldAlert className="w-3.5 h-3.5 text-rose-400" /> Active Suspensions</p>
          <p className="font-mono text-2xl font-bold mt-1">{overview?.suspensions.filter((s) => s.isActive).length || 0}</p>
        </div>
        <div className="p-4 rounded-xl bg-light-surface-container-low dark:bg-[#110A2B] border border-white/10">
          <p className="text-xs text-slate-400 flex items-center gap-1.5"><Award className="w-3.5 h-3.5 text-amber-400" /> Certificates Issued</p>
          <p className="font-mono text-2xl font-bold mt-1">{overview?.certificates.length || 0}</p>
        </div>
        <div className="p-4 rounded-xl bg-light-surface-container-low dark:bg-[#110A2B] border border-white/10">
          <p className="text-xs text-slate-400 flex items-center gap-1.5"><Clock className="w-3.5 h-3.5 text-emerald-400" /> Total Study Mins</p>
          <p className="font-mono text-2xl font-bold mt-1">
            {overview?.learningSessions.reduce((s, u) => s + u.minutesSpent, 0) || 0}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {([
          ['users', 'Users & Learning Times'],
          ['upi', `UPI Payments (${overview?.upiSubmissions?.filter((u) => u.status === 'pending_review').length || 0})`],
          ['suspensions', 'Suspensions & Attempts'],
          ['exams', 'Courses & AI MCQs'],
          ['certs', 'Certificates'],
          ['audit', 'Audit Log'],
        ] as const).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold border cursor-pointer ${tab === key ? 'bg-violet-600 text-white border-violet-400' : 'bg-light-surface-container-low dark:bg-[#110A2B] border-white/10 text-slate-300'}`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'users' && (
        <div className="rounded-2xl border border-white/10 bg-light-surface-container-low dark:bg-[#110A2B] overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[600px]">
            <thead className="bg-white/[0.04] text-slate-400 uppercase text-[11px]">
              <tr><th className="p-3.5">Learner</th><th className="p-3.5">Email / ID</th><th className="p-3.5">Learning Time</th><th className="p-3.5">Skills Completed</th><th className="p-3.5">Last Route</th></tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {(overview?.learningSessions || []).map((s) => (
                <tr key={s.userId}>
                  <td className="p-3.5 font-semibold">{s.displayName}</td>
                  <td className="p-3.5 font-mono text-slate-400">{s.userEmail || s.userId}</td>
                  <td className="p-3.5 font-mono text-emerald-300">{s.minutesSpent} min</td>
                  <td className="p-3.5 font-mono">{s.skillsCompleted}</td>
                  <td className="p-3.5 font-mono text-slate-400">{s.lastRoute}</td>
                </tr>
              ))}
              {(!overview?.learningSessions || overview.learningSessions.length === 0) && (
                <tr><td colSpan={5} className="p-6 text-center text-slate-400">Learning sessions appear here automatically as students study.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'upi' && (
        <div className="space-y-3">
          {(overview?.upiSubmissions || []).map((u) => (
            <div key={u.id} className="p-4 rounded-2xl bg-light-surface-container-low dark:bg-[#110A2B] border border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="space-y-1">
                <p className="font-bold text-white">
                  {u.userName} ({u.userEmail || 'Guest'}) · <span className="text-amber-300">₹{u.amountInr} ({(u.rounds && u.rounds.length ? u.rounds.map((r) => `R${r}`).join('+') : 'R1')} · {u.days}d)</span>
                </p>
                <p className="font-mono text-cyan-300">
                  {u.referenceType === 'utr_12' ? '12-Digit UTR' : '23-Char Txn ID'}: {u.referenceId}
                </p>
                <p className="text-slate-400">
                  Submitted: {new Date(u.submittedAt).toLocaleString()} · Status:{' '}
                  <strong className={u.status === 'approved' ? 'text-emerald-400' : u.status === 'rejected_suspended' ? 'text-rose-400' : 'text-amber-300'}>
                    {u.status.replace('_', ' ').toUpperCase()}
                  </strong>
                </p>
              </div>
              {u.status === 'pending_review' && (
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => void reviewUpi(u.id, 'approve')}
                    className="px-3.5 py-2 rounded-xl bg-emerald-600 text-white font-bold cursor-pointer"
                  >
                    Approve &amp; Activate Premium
                  </button>
                  <button
                    type="button"
                    onClick={() => void reviewUpi(u.id, 'reject_suspend')}
                    className="px-3.5 py-2 rounded-xl bg-rose-600 text-white font-bold cursor-pointer"
                  >
                    Reject &amp; Suspend
                  </button>
                </div>
              )}
            </div>
          ))}
          {(!overview?.upiSubmissions || overview.upiSubmissions.length === 0) && (
            <p className="text-xs text-slate-400 p-6 rounded-2xl bg-light-surface-container-low dark:bg-[#110A2B] border border-white/10 text-center">
              No direct UPI payment references submitted yet.
            </p>
          )}
        </div>
      )}

      {tab === 'suspensions' && (
        <div className="space-y-4">
          {(overview?.suspensions || []).map((s) => (
            <div key={s.id} className="p-4 rounded-2xl bg-light-surface-container-low dark:bg-[#110A2B] border border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div>
                <p className="font-bold">{s.userName} · {s.courseName} (Round {s.round})</p>
                <p className="text-slate-400">{s.reason} · Until: {new Date(s.suspensionUntil).toLocaleString()}</p>
                <p className={s.isActive ? 'text-rose-400 font-semibold' : 'text-emerald-400'}>
                  {s.isActive ? 'ACTIVE SUSPENSION' : `Lifted${s.liftedBy ? ` by ${s.liftedBy}` : ''}`}
                </p>
              </div>
              {s.isActive && (
                <button type="button" onClick={() => void removeSuspension(s.id)} className="px-4 py-2 rounded-xl bg-emerald-600 text-white font-bold cursor-pointer">
                  REMOVE SUSPENSION
                </button>
              )}
            </div>
          ))}
          {(!overview?.suspensions || overview.suspensions.length === 0) && (
            <p className="text-xs text-slate-400 p-6 rounded-2xl bg-light-surface-container-low dark:bg-[#110A2B] border border-white/10 text-center">No suspensions recorded.</p>
          )}
        </div>
      )}

      {tab === 'exams' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 text-xs">
          <form onSubmit={addCourse} className="p-5 rounded-2xl bg-light-surface-container-low dark:bg-[#110A2B] border border-white/10 space-y-3">
            <h2 className="font-display text-base font-bold">Add Examination Course</h2>
            <input required value={newCourseName} onChange={(e) => setNewCourseName(e.target.value)} placeholder="Course name" className="w-full px-3 py-2 rounded-xl bg-black/25 border border-white/10" />
            <div className="grid grid-cols-2 gap-2">
              <select value={newCourseCat} onChange={(e) => setNewCourseCat(e.target.value as 'domain' | 'language')} className="px-3 py-2 rounded-xl bg-black/25 border border-white/10">
                <option value="domain">Domain</option><option value="language">Language</option>
              </select>
              <input value={newCourseDomain} onChange={(e) => setNewCourseDomain(e.target.value)} placeholder="Domain name" className="px-3 py-2 rounded-xl bg-black/25 border border-white/10" />
            </div>
            <button type="submit" className="px-4 py-2 rounded-xl font-bold text-white explore-cta cursor-pointer">Create Course</button>
          </form>

          <div className="p-5 rounded-2xl bg-light-surface-container-low dark:bg-[#110A2B] border border-white/10 space-y-3">
            <h2 className="font-display text-base font-bold flex items-center gap-1.5"><Sparkles className="w-4 h-4 text-amber-300" /> AI MCQ Draft Generator</h2>
            <div className="grid grid-cols-2 gap-2">
              <select value={aiCourseId} onChange={(e) => setAiCourseId(e.target.value)} className="px-3 py-2 rounded-xl bg-black/25 border border-white/10">
                {(overview?.courses || []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              <select value={aiRound} onChange={(e) => setAiRound(Number(e.target.value) as 1 | 2 | 3)} className="px-3 py-2 rounded-xl bg-black/25 border border-white/10">
                <option value={1}>Round 1 (Beginner)</option><option value={2}>Round 2 (Intermediate)</option><option value={3}>Round 3 (Advanced)</option>
              </select>
            </div>
            <button type="button" disabled={generatingAi} onClick={() => void generateAiMcqs()} className="px-4 py-2 rounded-xl font-bold bg-amber-400 text-slate-950 cursor-pointer">
              {generatingAi ? 'Generating Drafts...' : 'Generate 3 Draft MCQs'}
            </button>
            <div className="space-y-2 max-h-48 overflow-y-auto pt-2">
              {(overview?.customQuestions || []).map((q) => (
                <div key={q.id} className="p-2.5 rounded-lg bg-black/25 border border-white/10 flex items-center justify-between gap-2">
                  <span className="truncate">{q.topic}: {q.questionText}</span>
                  {q.approvalStatus === 'draft' ? (
                    <button type="button" onClick={() => void approveQuestion(q.id)} className="px-2 py-1 rounded bg-emerald-600 text-white shrink-0 cursor-pointer">Approve</button>
                  ) : (
                    <span className="text-emerald-400 inline-flex items-center gap-1 shrink-0"><CheckCircle2 className="w-3 h-3" /> Live</span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'certs' && (
        <div className="space-y-5">
          {/* Configurable Certificate Rules */}
          <form
            onSubmit={saveCertConfig}
            className="p-5 rounded-2xl bg-light-surface-container-low dark:bg-[#110A2B] border border-white/10 space-y-3 text-xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-sm font-bold flex items-center gap-2">
                <Award className="w-4 h-4 text-amber-400" /> Certificate Issuance Rules &amp; Thresholds
              </h3>
              <button
                type="submit"
                disabled={savingCertCfg}
                className="px-4 py-1.5 rounded-lg bg-indigo-600 text-white font-bold cursor-pointer disabled:opacity-60"
              >
                {savingCertCfg ? 'Saving...' : 'Save Settings'}
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
              <label className="block">
                <span className="text-[11px] text-slate-400 block mb-1">Passing %</span>
                <input
                  type="number"
                  min={30}
                  max={95}
                  value={certConfig.passingPct}
                  onChange={(e) => setCertConfig((p) => ({ ...p, passingPct: Number(e.target.value) }))}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-black/25 border border-white/15 font-mono"
                />
              </label>
              <label className="block">
                <span className="text-[11px] text-slate-400 block mb-1">Good Min %</span>
                <input
                  type="number"
                  min={45}
                  max={90}
                  value={certConfig.goodMin}
                  onChange={(e) => setCertConfig((p) => ({ ...p, goodMin: Number(e.target.value) }))}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-black/25 border border-white/15 font-mono"
                />
              </label>
              <label className="block">
                <span className="text-[11px] text-slate-400 block mb-1">Very Good %</span>
                <input
                  type="number"
                  min={60}
                  max={95}
                  value={certConfig.veryGoodMin}
                  onChange={(e) => setCertConfig((p) => ({ ...p, veryGoodMin: Number(e.target.value) }))}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-black/25 border border-white/15 font-mono"
                />
              </label>
              <label className="block">
                <span className="text-[11px] text-slate-400 block mb-1">Excellent %</span>
                <input
                  type="number"
                  min={75}
                  max={100}
                  value={certConfig.excellentMin}
                  onChange={(e) => setCertConfig((p) => ({ ...p, excellentMin: Number(e.target.value) }))}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-black/25 border border-white/15 font-mono"
                />
              </label>
              <label className="block">
                <span className="text-[11px] text-slate-400 block mb-1">Signatory</span>
                <input
                  type="text"
                  value={certConfig.authorizedSignature}
                  onChange={(e) => setCertConfig((p) => ({ ...p, authorizedSignature: e.target.value }))}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-black/25 border border-white/15"
                />
              </label>
              <label className="block">
                <span className="text-[11px] text-slate-400 block mb-1">Issuing Brand</span>
                <input
                  type="text"
                  value={certConfig.organizationName}
                  onChange={(e) => setCertConfig((p) => ({ ...p, organizationName: e.target.value }))}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-black/25 border border-white/15"
                />
              </label>
            </div>
          </form>

          {/* Search & Status Filter */}
          <div className="flex flex-wrap gap-2 items-center">
            <input
              type="text"
              value={certQuery}
              onChange={(e) => setCertQuery(e.target.value)}
              placeholder="Search by Certificate ID, student, or course..."
              className="flex-1 min-w-[220px] px-3.5 py-2 rounded-xl bg-light-surface-container-low dark:bg-[#110A2B] border border-white/15 text-xs"
            />
            {(['all', 'valid', 'revoked'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setCertStatusFilter(st)}
                className={`px-3 py-2 rounded-xl text-xs font-semibold capitalize cursor-pointer border ${
                  certStatusFilter === st
                    ? 'bg-indigo-600 border-indigo-500 text-white'
                    : 'bg-light-surface-container-low dark:bg-[#110A2B] border-white/10 text-slate-400'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          <div className="space-y-2">
            {(overview?.certificates || [])
              .filter((c) => {
                if (certStatusFilter !== 'all' && c.verificationStatus !== certStatusFilter) return false;
                const q = certQuery.trim().toLowerCase();
                if (!q) return true;
                return `${c.certificateNumber} ${c.certificateName} ${c.courseName}`.toLowerCase().includes(q);
              })
              .map((c) => (
                <div key={c.id} className="p-4 rounded-xl bg-light-surface-container-low dark:bg-[#110A2B] border border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div>
                    <p className="font-bold">
                      {c.certificateName} — {c.courseName} ({c.certificateType})
                      {c.achievementLevel && (
                        <span className="ml-2 px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300 text-[10px] font-mono">
                          {c.achievementLevel}
                        </span>
                      )}
                    </p>
                    <p className="font-mono text-slate-400">
                      {c.certificateNumber} · {c.completionDate} · {c.issuingPlatform || 'DEVLEARN'}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <a
                      href={`/api/certificates/${encodeURIComponent(c.certificateNumber)}/pdf`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 rounded-lg bg-white/10 text-slate-200 font-semibold hover:bg-white/20"
                    >
                      PDF
                    </a>
                    <button
                      type="button"
                      onClick={() => void toggleCertRevoke(c.id)}
                      className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer ${
                        c.verificationStatus === 'valid'
                          ? 'bg-orange-500/20 text-orange-300'
                          : 'bg-emerald-500/20 text-emerald-300'
                      }`}
                    >
                      {c.verificationStatus === 'valid' ? 'Revoke' : 'Restore'}
                    </button>
                  </div>
                </div>
              ))}
            {(!overview?.certificates || overview.certificates.length === 0) && (
              <p className="text-xs text-slate-400 p-6 text-center rounded-xl bg-light-surface-container-low dark:bg-[#110A2B] border border-white/10">
                No certificates issued yet.
              </p>
            )}
          </div>
        </div>
      )}

      {tab === 'audit' && (
        <div className="space-y-2 text-xs">
          {(overview?.adminActions || []).map((a) => (
            <div key={a.id} className="p-3 rounded-xl bg-light-surface-container-low dark:bg-[#110A2B] border border-white/10 flex flex-wrap justify-between gap-2">
              <span><strong className="text-violet-300">{a.actionType}</strong> · {a.targetId} — {a.reason}</span>
              <span className="font-mono text-slate-400">{a.adminId} · {new Date(a.occurredAt).toLocaleString()}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
