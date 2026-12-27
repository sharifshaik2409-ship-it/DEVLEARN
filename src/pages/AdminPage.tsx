import React, { useEffect, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { ShieldCheck, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { db, sanitizeDocId } from '../lib/firebase';
import type { VideoLanguage } from '../types';

interface AdminMetrics {
  youtubeConfigured: boolean;
  geminiConfigured: boolean;
  youtubeUnitsUsed: number;
  youtubeDailyLimit: number;
  cacheEntries: number;
  aiRequestsToday: number;
  date: string;
}

interface ContactMsg {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: 'open' | 'resolved';
}

export function AdminPage() {
  const { user, isAdmin, careers, curatedVideos, refreshPublicCatalog, getIdToken, showToast } = useApp();
  const [metrics, setMetrics] = useState<AdminMetrics | null>(null);
  const [messages, setMessages] = useState<ContactMsg[]>([]);

  // New Custom Career Role form
  const [roleTitle, setRoleTitle] = useState('');
  const [roleCategory, setRoleCategory] = useState('Software Development');
  const [roleTagline, setRoleTagline] = useState('');
  const [roleOverview, setRoleOverview] = useState('');
  const [roleTools, setRoleTools] = useState('');
  const [roleRefUrl, setRoleRefUrl] = useState('https://roadmap.sh/');

  // Curated Video form
  const [vidUrl, setVidUrl] = useState('');
  const [vidTitle, setVidTitle] = useState('');
  const [vidChannel, setVidChannel] = useState('');
  const [vidCareerId, setVidCareerId] = useState('ai-engineer');
  const [vidSkillId, setVidSkillId] = useState('ai-python');
  const [vidLang, setVidLang] = useState<VideoLanguage>('English');
  const [vidLevel, setVidLevel] = useState<'Beginner' | 'Intermediate' | 'Advanced'>('Beginner');

  useEffect(() => {
    if (!isAdmin) return;
    (async () => {
      const token = await getIdToken();
      if (token) {
        fetch('/api/admin/metrics', { headers: { Authorization: `Bearer ${token}` } })
          .then((r) => (r.ok ? r.json() : null))
          .then((d) => d && setMetrics(d))
          .catch(() => null);
      }
      try {
        const snap = await getDocs(query(collection(db, 'contact_messages'), limit(30)));
        setMessages(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ContactMsg, 'id'>) })));
      } catch {
        // ignore if empty
      }
    })();
  }, [isAdmin, getIdToken]);

  if (!user || !isAdmin) {
    return (
      <div className="max-w-lg mx-auto py-16 text-center">
        <ShieldCheck className="w-8 h-8 text-slate-400 mx-auto mb-3" />
        <h1 className="font-display text-2xl font-semibold mb-2">Admin access restricted</h1>
        <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
          This console is protected by both server-side ID token verification and Firestore security rules.
        </p>
      </div>
    );
  }

  const handleAddCareer = async (e: React.FormEvent) => {
    e.preventDefault();
    const id = sanitizeDocId(roleTitle);
    try {
      await setDoc(doc(db, 'career_roles', id), {
        id,
        title: roleTitle.trim().slice(0, 120),
        category: roleCategory,
        tagline: roleTagline.trim().slice(0, 240),
        overview: roleOverview.trim().slice(0, 1200),
        estimatedDuration: '6–9 months',
        roadmapRefUrl: roleRefUrl.trim().slice(0, 300),
        languages: [],
        tools: roleTools.split(',').map((t) => t.trim()).filter(Boolean).slice(0, 20),
        createdBy: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setRoleTitle('');
      setRoleTagline('');
      setRoleOverview('');
      setRoleTools('');
      await refreshPublicCatalog();
      showToast('Added custom career role to Firestore.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to add role.', 'error');
    }
  };

  const handleAddCuratedVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    const match = vidUrl.match(/(?:v=|youtu\.be\/)([a-zA-Z0-9_-]{6,})/);
    const videoId = match?.[1] || sanitizeDocId(vidTitle).slice(0, 20);
    try {
      await setDoc(doc(db, 'curated_videos', videoId), {
        videoId,
        title: vidTitle.trim().slice(0, 300),
        channelTitle: vidChannel.trim().slice(0, 160),
        videoUrl: vidUrl.trim().slice(0, 400),
        thumbnailUrl: match?.[1] ? `https://i.ytimg.com/vi/${match[1]}/hqdefault.jpg` : '',
        careerId: sanitizeDocId(vidCareerId),
        skillId: sanitizeDocId(vidSkillId),
        language: vidLang,
        level: vidLevel,
        status: 'approved',
        verifiedBy: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setVidUrl('');
      setVidTitle('');
      setVidChannel('');
      await refreshPublicCatalog();
      showToast('Approved curated YouTube tutorial.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to add video.', 'error');
    }
  };

  const toggleMsgStatus = async (m: ContactMsg) => {
    const next = m.status === 'open' ? 'resolved' : 'open';
    await updateDoc(doc(db, 'contact_messages', m.id), { status: next });
    setMessages((prev) => prev.map((x) => (x.id === m.id ? { ...x, status: next } : x)));
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight">Admin Console</h1>
        <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
          Manage custom career roles, curated YouTube videos, API quotas, and contact messages.
        </p>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant">
          <p className="text-xs text-slate-500">Career Roles</p>
          <p className="font-mono text-xl font-semibold tabular-nums mt-1">{careers.length}</p>
        </div>
        <div className="p-4 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant">
          <p className="text-xs text-slate-500">YouTube Quota Today</p>
          <p className="font-mono text-xl font-semibold tabular-nums mt-1">
            {metrics ? `${metrics.youtubeUnitsUsed} / ${metrics.youtubeDailyLimit}` : '—'}
          </p>
        </div>
        <div className="p-4 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant">
          <p className="text-xs text-slate-500">AI Requests Today</p>
          <p className="font-mono text-xl font-semibold tabular-nums mt-1">{metrics?.aiRequestsToday ?? '—'}</p>
        </div>
        <div className="p-4 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant">
          <p className="text-xs text-slate-500">Integrations</p>
          <p className="text-xs font-medium mt-2">
            Gemini: {metrics?.geminiConfigured ? 'Configured' : 'Missing'} · YT: {metrics?.youtubeConfigured ? 'Configured' : 'Missing'}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Add Career Role */}
        <form onSubmit={handleAddCareer} className="p-5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant space-y-3">
          <h2 className="font-display font-semibold text-base">Add Career Role (No Code Edit)</h2>
          <input required value={roleTitle} onChange={(e) => setRoleTitle(e.target.value)} placeholder="Role Title (e.g., Robotics Software Engineer)" className="w-full px-3 py-2 text-sm border border-light-outline-variant dark:border-dark-outline-variant rounded-lg bg-[#FAFAFA] dark:bg-[#0D1320]" />
          <input required value={roleCategory} onChange={(e) => setRoleCategory(e.target.value)} placeholder="Category" className="w-full px-3 py-2 text-sm border border-light-outline-variant dark:border-dark-outline-variant rounded-lg bg-[#FAFAFA] dark:bg-[#0D1320]" />
          <input required value={roleTagline} onChange={(e) => setRoleTagline(e.target.value)} placeholder="Short tagline" className="w-full px-3 py-2 text-sm border border-light-outline-variant dark:border-dark-outline-variant rounded-lg bg-[#FAFAFA] dark:bg-[#0D1320]" />
          <textarea required rows={3} value={roleOverview} onChange={(e) => setRoleOverview(e.target.value)} placeholder="Career overview" className="w-full px-3 py-2 text-sm border border-light-outline-variant dark:border-dark-outline-variant rounded-lg bg-[#FAFAFA] dark:bg-[#0D1320]" />
          <input value={roleTools} onChange={(e) => setRoleTools(e.target.value)} placeholder="Comma-separated tools" className="w-full px-3 py-2 text-sm border border-light-outline-variant dark:border-dark-outline-variant rounded-lg bg-[#FAFAFA] dark:bg-[#0D1320]" />
          <input value={roleRefUrl} onChange={(e) => setRoleRefUrl(e.target.value)} placeholder="Reference URL" className="w-full px-3 py-2 text-sm border border-light-outline-variant dark:border-dark-outline-variant rounded-lg bg-[#FAFAFA] dark:bg-[#0D1320]" />
          <button type="submit" className="px-4 py-2 text-xs font-medium bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container hover:opacity-90 rounded-lg cursor-pointer">
            Publish Career Role
          </button>
        </form>

        {/* Approve Curated Video */}
        <form onSubmit={handleAddCuratedVideo} className="p-5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant space-y-3">
          <h2 className="font-display font-semibold text-base">Approve Verified YouTube Tutorial</h2>
          <input required value={vidUrl} onChange={(e) => setVidUrl(e.target.value)} placeholder="Real YouTube Watch URL" className="w-full px-3 py-2 text-sm border border-light-outline-variant dark:border-dark-outline-variant rounded-lg bg-[#FAFAFA] dark:bg-[#0D1320]" />
          <input required value={vidTitle} onChange={(e) => setVidTitle(e.target.value)} placeholder="Video Title" className="w-full px-3 py-2 text-sm border border-light-outline-variant dark:border-dark-outline-variant rounded-lg bg-[#FAFAFA] dark:bg-[#0D1320]" />
          <input required value={vidChannel} onChange={(e) => setVidChannel(e.target.value)} placeholder="Channel Title" className="w-full px-3 py-2 text-sm border border-light-outline-variant dark:border-dark-outline-variant rounded-lg bg-[#FAFAFA] dark:bg-[#0D1320]" />
          <div className="grid grid-cols-2 gap-2">
            <input required value={vidCareerId} onChange={(e) => setVidCareerId(e.target.value)} placeholder="Career ID (e.g. ai-engineer)" className="px-3 py-2 text-sm border border-light-outline-variant dark:border-dark-outline-variant rounded-lg bg-[#FAFAFA] dark:bg-[#0D1320]" />
            <input required value={vidSkillId} onChange={(e) => setVidSkillId(e.target.value)} placeholder="Skill ID (e.g. ai-python)" className="px-3 py-2 text-sm border border-light-outline-variant dark:border-dark-outline-variant rounded-lg bg-[#FAFAFA] dark:bg-[#0D1320]" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <select value={vidLang} onChange={(e) => setVidLang(e.target.value as VideoLanguage)} className="px-3 py-2 text-sm border border-light-outline-variant dark:border-dark-outline-variant rounded-lg bg-[#FAFAFA] dark:bg-[#0D1320]">
              <option value="English">English</option>
              <option value="Hindi">Hindi</option>
              <option value="Telugu">Telugu</option>
            </select>
            <select value={vidLevel} onChange={(e) => setVidLevel(e.target.value as 'Beginner' | 'Intermediate' | 'Advanced')} className="px-3 py-2 text-sm border border-light-outline-variant dark:border-dark-outline-variant rounded-lg bg-[#FAFAFA] dark:bg-[#0D1320]">
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>
          </div>
          <button type="submit" className="px-4 py-2 text-xs font-medium bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container rounded-lg cursor-pointer">
            Approve & Map Video
          </button>
          {curatedVideos.length > 0 && (
            <div className="pt-3 border-t border-light-outline-variant dark:border-dark-outline-variant space-y-1.5 text-xs">
              {curatedVideos.map((v) => (
                <div key={v.videoId} className="flex items-center justify-between gap-2">
                  <span className="truncate">{v.title} ({v.language})</span>
                  <button
                    type="button"
                    onClick={async () => {
                      await deleteDoc(doc(db, 'curated_videos', v.videoId));
                      await refreshPublicCatalog();
                    }}
                    className="text-slate-400 hover:text-rose-600 cursor-pointer"
                    aria-label="Delete curated video"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </form>
      </div>

      {/* Contact Messages */}
      <div className="p-5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant">
        <h2 className="font-display font-semibold text-base mb-4">Contact Messages ({messages.length})</h2>
        {messages.length === 0 ? (
          <p className="text-sm text-slate-500">No messages submitted yet.</p>
        ) : (
          <div className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
            {messages.map((m) => (
              <div key={m.id} className="py-3 flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-medium">{m.subject}</p>
                  <p className="text-xs text-slate-500 mb-1">{m.name} · {m.email} · {m.status}</p>
                  <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">{m.message}</p>
                </div>
                <button
                  type="button"
                  onClick={() => toggleMsgStatus(m)}
                  className="text-xs font-medium text-blue-600 hover:underline shrink-0 cursor-pointer"
                >
                  Mark {m.status === 'open' ? 'resolved' : 'open'}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
