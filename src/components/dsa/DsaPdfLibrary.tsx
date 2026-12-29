import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Layers,
  Loader2,
  Maximize2,
  Minimize2,
  Search,
  Sparkles,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';

interface DsaPdfDoc {
  id: string;
  filename: string;
  title: string;
  subtitle: string;
  topics: string[];
  questionCount: number;
  kind: 'master' | 'category' | 'handbook';
  cached: boolean;
  sizeBytes: number | null;
  pages: number | null;
  previewUrl: string;
  downloadUrl: string;
  questionsUrl: string;
}

interface CatalogResponse {
  totalQuestions: number;
  totalTopics: number;
  totalPdfs: number;
  difficultyTotals: { Easy: number; Medium: number; Hard: number };
  topics: Array<{ topic: string; count: number }>;
  docs: DsaPdfDoc[];
}

interface DsaQuestionItem {
  id: string;
  number: number;
  title: string;
  description: string;
  topic: string;
  subtopic: string;
  pattern: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  timeComplexity: string;
  spaceComplexity: string;
  practiceUrl?: string;
}

interface HandbookPattern {
  number: number;
  name: string;
  trigger: string;
  complexity: string;
  keyIdea: string;
  classicProblems: string;
}

function formatBytes(bytes: number | null): string {
  if (!bytes) return 'On-demand PDF';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function DsaPdfLibrary() {
  const [catalog, setCatalog] = useState<CatalogResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [topicFilter, setTopicFilter] = useState('All');
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  // Preview Modal State
  const [previewDoc, setPreviewDoc] = useState<DsaPdfDoc | null>(null);
  const [previewMode, setPreviewMode] = useState<'pdf' | 'reader'>('pdf');
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [zoomPct, setZoomPct] = useState(100);

  // Reader data for mobile / interactive filter inside modal
  const [readerQuestions, setReaderQuestions] = useState<DsaQuestionItem[]>([]);
  const [readerPatterns, setReaderPatterns] = useState<HandbookPattern[]>([]);
  const [readerSearch, setReaderSearch] = useState('');
  const [readerDifficulty, setReaderDifficulty] = useState<'All' | 'Easy' | 'Medium' | 'Hard'>('All');

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch('/api/dsa/pdfs');
        if (!res.ok) throw new Error('Could not load DSA PDF library.');
        const data = (await res.json()) as CatalogResponse;
        if (active) setCatalog(data);
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Network error loading PDF catalog.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    return () => {
      if (blobUrl) URL.revokeObjectURL(blobUrl);
    };
  }, [blobUrl]);

  const openPreview = async (doc: DsaPdfDoc) => {
    if (blobUrl) {
      URL.revokeObjectURL(blobUrl);
      setBlobUrl(null);
    }
    setPreviewDoc(doc);
    setPreviewLoading(true);
    setPreviewError(null);
    setReaderSearch('');
    setReaderDifficulty('All');
    setZoomPct(100);
    // Default to interactive reader on narrow mobile viewports where inline PDF iframes may not scroll
    const isLikelyMobile = typeof window !== 'undefined' && window.innerWidth < 768;
    setPreviewMode(isLikelyMobile ? 'reader' : 'pdf');

    try {
      const [pdfRes, qRes] = await Promise.all([
        fetch(doc.previewUrl),
        fetch(doc.questionsUrl),
      ]);

      if (qRes.ok) {
        const qData = (await qRes.json()) as {
          kind: string;
          questions?: DsaQuestionItem[];
          patterns?: HandbookPattern[];
        };
        setReaderQuestions(qData.questions || []);
        setReaderPatterns(qData.patterns || []);
      }

      if (pdfRes.ok) {
        const blob = await pdfRes.blob();
        const url = URL.createObjectURL(blob);
        setBlobUrl(url);
      } else {
        setPreviewError('Inline PDF failed to render; use Reader View or Download PDF.');
        setPreviewMode('reader');
      }
    } catch {
      setPreviewError('Could not load inline PDF. Switch to Reader View or Download PDF.');
      setPreviewMode('reader');
    } finally {
      setPreviewLoading(false);
    }
  };

  const closePreview = () => {
    if (blobUrl) URL.revokeObjectURL(blobUrl);
    setBlobUrl(null);
    setPreviewDoc(null);
    setFullscreen(false);
  };

  const handleDownload = async (doc: DsaPdfDoc) => {
    setDownloadingId(doc.id);
    try {
      const res = await fetch(doc.downloadUrl);
      if (!res.ok) throw new Error('Download failed.');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = doc.filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
    } catch {
      setError(`Could not download ${doc.filename}. Please retry.`);
    } finally {
      setDownloadingId(null);
    }
  };

  const masterDoc = useMemo(() => catalog?.docs.find((d) => d.kind === 'master') || null, [catalog]);
  const otherDocs = useMemo(() => {
    const list = (catalog?.docs || []).filter((d) => d.kind !== 'master');
    const q = search.trim().toLowerCase();
    return list.filter((d) => {
      const matchesTopic = topicFilter === 'All' || d.topics.includes(topicFilter);
      const matchesQuery =
        !q ||
        d.title.toLowerCase().includes(q) ||
        d.subtitle.toLowerCase().includes(q) ||
        d.topics.some((t) => t.toLowerCase().includes(q));
      return matchesTopic && matchesQuery;
    });
  }, [catalog, search, topicFilter]);

  const filteredReaderQuestions = useMemo(() => {
    const q = readerSearch.trim().toLowerCase();
    return readerQuestions.filter((item) => {
      const matchDiff = readerDifficulty === 'All' || item.difficulty === readerDifficulty;
      const matchQ =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.topic.toLowerCase().includes(q) ||
        item.pattern.toLowerCase().includes(q);
      return matchDiff && matchQ;
    });
  }, [readerQuestions, readerSearch, readerDifficulty]);

  const filteredReaderPatterns = useMemo(() => {
    const q = readerSearch.trim().toLowerCase();
    if (!q) return readerPatterns;
    return readerPatterns.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.trigger.toLowerCase().includes(q) ||
        p.classicProblems.toLowerCase().includes(q)
    );
  }, [readerPatterns, readerSearch]);

  if (loading) {
    return (
      <div className="rounded-2xl border border-violet-400/25 bg-[#100926]/90 p-10 text-center space-y-2">
        <Loader2 className="w-6 h-6 text-cyan-300 animate-spin mx-auto" />
        <p className="text-xs text-slate-300">Loading 600-Question DSA PDF Library...</p>
      </div>
    );
  }

  if (error && !catalog) {
    return (
      <div className="rounded-2xl border border-rose-400/40 bg-rose-950/25 p-6 text-xs text-rose-100">
        {error}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <div className="rounded-2xl border border-cyan-400/35 bg-gradient-to-r from-[#0C1D3B] via-[#120A33] to-[#260D46] p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-[10px] font-bold uppercase tracking-widest text-cyan-300 inline-flex items-center gap-1.5">
            <BookOpen className="w-3.5 h-3.5" /> DSA Question Bank · {catalog?.totalQuestions ?? 600} Interview Questions · {catalog?.totalTopics ?? 22} Topics · {catalog?.totalPdfs ?? 12} PDFs
          </p>
          <h2 className="font-headline text-xl sm:text-2xl font-extrabold text-white">
            Downloadable 600-Question DSA PDF Library
          </h2>
          <p className="text-xs text-slate-200">
            Real multi-page PDFs with Table of Contents, difficulty tags, optimal Big-O complexities, and clickable practice links. Preview in-site on desktop or switch to Reader View on mobile.
          </p>
        </div>
        {catalog && (
          <div className="flex gap-2 text-[11px] font-bold">
            <span className="px-2.5 py-1.5 rounded-lg border border-emerald-400/40 bg-emerald-500/15 text-emerald-200">
              Easy: {catalog.difficultyTotals.Easy}
            </span>
            <span className="px-2.5 py-1.5 rounded-lg border border-amber-400/40 bg-amber-500/15 text-amber-200">
              Med: {catalog.difficultyTotals.Medium}
            </span>
            <span className="px-2.5 py-1.5 rounded-lg border border-rose-400/40 bg-rose-500/15 text-rose-200">
              Hard: {catalog.difficultyTotals.Hard}
            </span>
          </div>
        )}
      </div>

      {/* Featured Master 600 Card */}
      {masterDoc && (
        <div className="rounded-2xl border border-violet-400/50 bg-[#140B36] p-5 flex flex-wrap items-center justify-between gap-4 shadow-lg shadow-violet-950/40">
          <div className="space-y-1.5 max-w-2xl">
            <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-fuchsia-500/20 border border-fuchsia-400/40 text-fuchsia-200">
              <Sparkles className="w-3 h-3" /> Master PDF #1 · Complete Collection
            </span>
            <h3 className="font-headline text-lg font-extrabold text-white">{masterDoc.title}</h3>
            <p className="text-xs text-slate-300">
              {masterDoc.subtitle} · {masterDoc.questionCount} questions · {formatBytes(masterDoc.sizeBytes)}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void openPreview(masterDoc)}
              className="px-4 py-2.5 rounded-xl text-xs font-bold bg-cyan-400 text-slate-950 hover:bg-cyan-300 cursor-pointer inline-flex items-center gap-1.5"
            >
              <Eye className="w-4 h-4" /> Preview Master 600
            </button>
            <button
              type="button"
              disabled={downloadingId === masterDoc.id}
              onClick={() => void handleDownload(masterDoc)}
              className="px-4 py-2.5 rounded-xl text-xs font-bold border border-violet-400/50 bg-violet-600 hover:bg-violet-500 text-white cursor-pointer inline-flex items-center gap-1.5 disabled:opacity-60"
            >
              {downloadingId === masterDoc.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
              Download PDF
            </button>
          </div>
        </div>
      )}

      {/* Search & Filter */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search PDFs or topics (e.g. Graphs, DP, Trees, Patterns)..."
            className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-violet-400/25 bg-[#08041A] text-xs text-white placeholder:text-slate-500"
          />
        </div>
        <select
          value={topicFilter}
          onChange={(e) => setTopicFilter(e.target.value)}
          className="px-3 py-2.5 rounded-xl border border-violet-400/25 bg-[#08041A] text-xs text-white"
        >
          <option value="All">All 22 Topics</option>
          {(catalog?.topics || []).map((t) => (
            <option key={t.topic} value={t.topic}>
              {t.topic} ({t.count})
            </option>
          ))}
        </select>
      </div>

      {/* 11 Category PDFs + Patterns Handbook */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {otherDocs.map((doc) => (
          <article
            key={doc.id}
            className="rounded-2xl border border-violet-400/25 bg-[#100926]/95 p-4 flex flex-col justify-between gap-3 hover:border-cyan-400/50 transition-colors"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase text-cyan-300">
                  {doc.kind === 'handbook' ? <Layers className="w-3.5 h-3.5 text-amber-300" /> : <FileText className="w-3.5 h-3.5" />}
                  {doc.kind === 'handbook' ? 'Patterns Handbook' : 'Category PDF'}
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/10 text-slate-200">
                  {doc.kind === 'handbook' ? `${doc.questionCount} patterns` : `${doc.questionCount} Qs`}
                </span>
              </div>
              <h3 className="font-headline text-sm font-bold text-white leading-snug">{doc.title}</h3>
              <p className="text-[11px] text-slate-300">{doc.subtitle}</p>
            </div>

            <div className="flex items-center gap-2 pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={() => void openPreview(doc)}
                className="flex-1 px-3 py-2 rounded-xl text-xs font-bold bg-cyan-500/20 border border-cyan-400/40 text-cyan-100 hover:bg-cyan-500/30 cursor-pointer inline-flex items-center justify-center gap-1.5"
              >
                <Eye className="w-3.5 h-3.5" /> Preview
              </button>
              <button
                type="button"
                disabled={downloadingId === doc.id}
                onClick={() => void handleDownload(doc)}
                className="flex-1 px-3 py-2 rounded-xl text-xs font-bold bg-violet-600/30 border border-violet-400/45 text-white hover:bg-violet-600/50 cursor-pointer inline-flex items-center justify-center gap-1.5 disabled:opacity-60"
              >
                {downloadingId === doc.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
                Download
              </button>
            </div>
          </article>
        ))}
      </div>

      {/* In-Site Preview Modal */}
      {previewDoc && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4">
          <div
            className={`rounded-2xl border border-violet-400/40 bg-[#0D0722] flex flex-col overflow-hidden shadow-2xl ${
              fullscreen ? 'w-full h-full' : 'w-full max-w-5xl h-[88vh]'
            }`}
          >
            {/* Modal Toolbar */}
            <div className="px-4 py-3 border-b border-white/10 flex flex-wrap items-center justify-between gap-2 bg-[#140B36]">
              <div className="min-w-0">
                <p className="text-xs font-bold text-white truncate">{previewDoc.title}</p>
                <p className="text-[10px] text-slate-300 truncate">{previewDoc.filename}</p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setPreviewMode('pdf')}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer ${
                    previewMode === 'pdf' ? 'bg-cyan-400 text-slate-950' : 'bg-white/10 text-slate-200'
                  }`}
                >
                  PDF View
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewMode('reader')}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer ${
                    previewMode === 'reader' ? 'bg-cyan-400 text-slate-950' : 'bg-white/10 text-slate-200'
                  }`}
                >
                  Reader View
                </button>
                {previewMode === 'pdf' && (
                  <>
                    <button
                      type="button"
                      aria-label="Zoom out"
                      onClick={() => setZoomPct((z) => Math.max(70, z - 15))}
                      className="p-1.5 rounded-lg bg-white/10 text-slate-200 cursor-pointer"
                    >
                      <ZoomOut className="w-3.5 h-3.5" />
                    </button>
                    <span className="text-[10px] font-bold text-slate-300 w-9 text-center">{zoomPct}%</span>
                    <button
                      type="button"
                      aria-label="Zoom in"
                      onClick={() => setZoomPct((z) => Math.min(160, z + 15))}
                      className="p-1.5 rounded-lg bg-white/10 text-slate-200 cursor-pointer"
                    >
                      <ZoomIn className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => void handleDownload(previewDoc)}
                  className="px-3 py-1.5 rounded-lg text-[11px] font-bold bg-violet-600 text-white cursor-pointer inline-flex items-center gap-1"
                >
                  <Download className="w-3.5 h-3.5" /> Save PDF
                </button>
                <button
                  type="button"
                  aria-label="Toggle fullscreen"
                  onClick={() => setFullscreen((f) => !f)}
                  className="p-1.5 rounded-lg bg-white/10 text-slate-200 cursor-pointer"
                >
                  {fullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                </button>
                <button
                  type="button"
                  aria-label="Close preview"
                  onClick={closePreview}
                  className="p-1.5 rounded-lg bg-rose-500/20 text-rose-200 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-auto bg-[#070416]">
              {previewLoading && (
                <div className="h-full flex flex-col items-center justify-center gap-2 text-slate-300">
                  <Loader2 className="w-6 h-6 text-cyan-300 animate-spin" />
                  <p className="text-xs">Generating real PDF document...</p>
                </div>
              )}

              {!previewLoading && previewMode === 'pdf' && blobUrl && (
                <div className="w-full h-full overflow-auto">
                  <iframe
                    src={`${blobUrl}#zoom=${zoomPct}`}
                    title={previewDoc.title}
                    className="w-full h-full border-0 bg-white"
                    style={zoomPct !== 100 ? { width: `${zoomPct}%`, minWidth: '100%', height: `${zoomPct}%`, minHeight: '100%' } : undefined}
                  />
                </div>
              )}

              {!previewLoading && previewMode === 'pdf' && !blobUrl && (
                <div className="p-6 text-center text-xs text-amber-200 space-y-2">
                  <p>{previewError || 'Inline PDF preview unavailable on this browser.'}</p>
                  <button
                    type="button"
                    onClick={() => setPreviewMode('reader')}
                    className="px-4 py-2 rounded-xl bg-cyan-400 text-slate-950 font-bold cursor-pointer"
                  >
                    Open Interactive Reader View
                  </button>
                </div>
              )}

              {!previewLoading && previewMode === 'reader' && (
                <div className="p-4 space-y-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative flex-1 min-w-[200px]">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={readerSearch}
                        onChange={(e) => setReaderSearch(e.target.value)}
                        placeholder={previewDoc.kind === 'handbook' ? 'Filter patterns...' : 'Filter questions inside this PDF...'}
                        className="w-full pl-8 pr-3 py-2 rounded-lg border border-white/15 bg-[#100926] text-xs text-white"
                      />
                    </div>
                    {previewDoc.kind !== 'handbook' && (
                      <select
                        value={readerDifficulty}
                        onChange={(e) => setReaderDifficulty(e.target.value as 'All' | 'Easy' | 'Medium' | 'Hard')}
                        className="px-3 py-2 rounded-lg border border-white/15 bg-[#100926] text-xs text-white"
                      >
                        <option value="All">All Difficulties</option>
                        <option value="Easy">Easy</option>
                        <option value="Medium">Medium</option>
                        <option value="Hard">Hard</option>
                      </select>
                    )}
                  </div>

                  {previewDoc.kind === 'handbook' ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {filteredReaderPatterns.map((p) => (
                        <div key={p.number} className="rounded-xl border border-violet-400/25 bg-[#110A2B] p-3.5 space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-xs font-bold text-cyan-200">{p.number}. {p.name}</p>
                            <span className="text-[10px] font-bold text-amber-300">{p.complexity}</span>
                          </div>
                          <p className="text-[11px] text-slate-200"><strong>Trigger:</strong> {p.trigger}</p>
                          <p className="text-[11px] text-slate-300"><strong>Idea:</strong> {p.keyIdea}</p>
                          <p className="text-[10px] text-emerald-300"><strong>Classics:</strong> {p.classicProblems}</p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <p className="text-[11px] text-slate-400">Showing {filteredReaderQuestions.length} of {readerQuestions.length} questions</p>
                      {filteredReaderQuestions.map((q) => (
                        <div key={q.id} className="rounded-xl border border-white/10 bg-[#100926] p-3 flex flex-wrap items-start justify-between gap-2">
                          <div className="space-y-0.5 max-w-2xl">
                            <p className="text-xs font-bold text-white">
                              #{q.number} {q.title}{' '}
                              <span className="text-[10px] font-semibold text-slate-400">· {q.topic}</span>
                            </p>
                            <p className="text-[11px] text-slate-300">{q.description}</p>
                            <p className="text-[10px] text-cyan-300">
                              Pattern: {q.pattern} · Time: {q.timeComplexity} · Space: {q.spaceComplexity}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                                q.difficulty === 'Easy'
                                  ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
                                  : q.difficulty === 'Medium'
                                  ? 'border-amber-400/40 bg-amber-500/15 text-amber-200'
                                  : 'border-rose-400/40 bg-rose-500/15 text-rose-200'
                              }`}
                            >
                              {q.difficulty}
                            </span>
                            {q.practiceUrl && (
                              <a
                                href={q.practiceUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="px-2 py-1 rounded-lg bg-white/10 text-[10px] font-bold text-cyan-200 hover:bg-white/20 inline-flex items-center gap-1"
                              >
                                Practice <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
