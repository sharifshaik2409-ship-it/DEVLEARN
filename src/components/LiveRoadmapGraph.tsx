import React, { useMemo } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { CheckCircle2, Circle, Disc, ExternalLink, Sparkles, Trophy } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { CareerRole, ProgressStatus, RoadmapSkill } from '../types';

interface GraphNodePos {
  skill: RoadmapSkill;
  x: number;
  y: number;
  col: 0 | 1 | 2;
  index: number;
  color: string;
  glow: string;
}

interface GraphEdge {
  id: string;
  d: string;
  color: string;
  completed: boolean;
  duration: string;
  delay: string;
}

const DARK_STAGE_COLORS: Record<'Beginner' | 'Intermediate' | 'Advanced', { stroke: string; glow: string; label: string }> = {
  Beginner: {
    stroke: '#34D399',
    glow: 'rgba(52, 211, 153, 0.55)',
    label: 'STAGE 1 · BEGINNER (0–3 MO)',
  },
  Intermediate: {
    stroke: '#38BDF8',
    glow: 'rgba(56, 189, 248, 0.55)',
    label: 'STAGE 2 · INTERMEDIATE (3–6 MO)',
  },
  Advanced: {
    stroke: '#A78BFA',
    glow: 'rgba(167, 139, 250, 0.6)',
    label: 'STAGE 3 · ADVANCED (6–12 MO)',
  },
};

const LIGHT_STAGE_COLORS: Record<'Beginner' | 'Intermediate' | 'Advanced', { stroke: string; glow: string; label: string }> = {
  Beginner: {
    stroke: '#059669',
    glow: 'rgba(5, 150, 105, 0.25)',
    label: 'STAGE 1 · BEGINNER (0–3 MO)',
  },
  Intermediate: {
    stroke: '#2563EB',
    glow: 'rgba(37, 99, 235, 0.25)',
    label: 'STAGE 2 · INTERMEDIATE (3–6 MO)',
  },
  Advanced: {
    stroke: '#4F46E5',
    glow: 'rgba(79, 70, 229, 0.28)',
    label: 'STAGE 3 · ADVANCED (6–12 MO)',
  },
};

const NODE_W = 216;
const NODE_H = 64;
const COL_X = [42, 352, 662];
const START_Y = 92;
const ROW_GAP = 88;

/**
 * Interactive animated roadmap graph supporting Dark & Light modes, progressive
 * SVG path drawing, moving flow highlights, subtle 3D elevation, and a clean
 * vertical timeline layout on mobile screens.
 */
export function LiveRoadmapGraph({
  career,
  activeSkillId,
  progressMap,
  onSelectSkill,
}: {
  career: CareerRole;
  activeSkillId: string;
  progressMap: Record<string, { status: ProgressStatus }>;
  onSelectSkill: (skillId: string) => void;
}) {
  const { theme } = useApp();
  const reducedMotion = useReducedMotion();
  const isDark = theme === 'dark';
  const stagePalette = isDark ? DARK_STAGE_COLORS : LIGHT_STAGE_COLORS;

  const { nodes, edges, height, orderedSkills } = useMemo(() => {
    const beg = career.roadmap.filter((s) => s.level === 'Beginner');
    const mid = career.roadmap.filter((s) => s.level === 'Intermediate');
    const adv = career.roadmap.filter((s) => s.level === 'Advanced');
    const cols: Array<[0 | 1 | 2, RoadmapSkill[]]> = [
      [0, beg],
      [1, mid],
      [2, adv],
    ];

    const positioned: GraphNodePos[] = [];
    let rows = 1;
    let runningIdx = 0;
    for (const [colIdx, list] of cols) {
      rows = Math.max(rows, list.length);
      list.forEach((skill, rowIdx) => {
        const meta = stagePalette[skill.level];
        positioned.push({
          skill,
          x: COL_X[colIdx],
          y: START_Y + rowIdx * ROW_GAP,
          col: colIdx,
          index: runningIdx++,
          color: meta.stroke,
          glow: meta.glow,
        });
      });
    }

    const builtEdges: GraphEdge[] = [];
    const byCol = (c: 0 | 1 | 2) => positioned.filter((n) => n.col === c);
    const col0 = byCol(0);
    const col1 = byCol(1);
    const col2 = byCol(2);

    [col0, col1, col2].forEach((group, gIdx) => {
      for (let i = 0; i < group.length - 1; i++) {
        const a = group[i];
        const b = group[i + 1];
        const cx = a.x + NODE_W / 2;
        const done = progressMap[a.skill.id]?.status === 'completed';
        builtEdges.push({
          id: `v-${gIdx}-${i}`,
          d: `M ${cx} ${a.y + NODE_H} L ${cx} ${b.y}`,
          color: done ? (isDark ? '#34D399' : '#059669') : a.color,
          completed: done,
          duration: `${2.2 + (i % 3) * 0.45}s`,
          delay: `${(i * 0.32).toFixed(2)}s`,
        });
      }
    });

    const connectStages = (from: GraphNodePos[], to: GraphNodePos[], prefix: string) => {
      from.forEach((a, idx) => {
        const targetIdx = Math.min(
          to.length - 1,
          Math.round((idx / Math.max(1, from.length - 1)) * Math.max(0, to.length - 1))
        );
        const b = to[targetIdx];
        if (!b) return;
        const x1 = a.x + NODE_W;
        const y1 = a.y + NODE_H / 2;
        const x2 = b.x;
        const y2 = b.y + NODE_H / 2;
        const mx = (x1 + x2) / 2;
        const done = progressMap[a.skill.id]?.status === 'completed';
        builtEdges.push({
          id: `h-${prefix}-${idx}`,
          d: `M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`,
          color: done ? (isDark ? '#34D399' : '#059669') : b.color,
          completed: done,
          duration: `${2.7 + (idx % 3) * 0.5}s`,
          delay: `${(idx * 0.38).toFixed(2)}s`,
        });
      });
    };

    if (col0.length && col1.length) connectStages(col0, col1, '01');
    if (col1.length && col2.length) connectStages(col1, col2, '12');

    const svgHeight = START_Y + rows * ROW_GAP + 44;
    return {
      nodes: positioned,
      edges: builtEdges,
      height: Math.max(380, svgHeight),
      orderedSkills: [...beg, ...mid, ...adv],
    };
  }, [career, stagePalette, progressMap, isDark]);

  const width = 920;
  const completedCount = career.roadmap.filter((s) => progressMap[s.id]?.status === 'completed').length;
  const allComplete = career.roadmap.length > 0 && completedCount === career.roadmap.length;

  return (
    <div
      className={`rounded-2xl border p-4 sm:p-5 overflow-hidden transition-colors ${
        isDark
          ? 'border-violet-400/30 bg-[#080B1C] shadow-[0_0_40px_-14px_rgba(124,58,237,0.5)] cosmic-grid'
          : 'border-slate-200 bg-white shadow-[0_18px_45px_-28px_rgba(15,23,42,0.22)]'
      }`}
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className={`h-4 w-4 ${isDark ? 'text-cyan-300' : 'text-indigo-600'}`} />
          <span
            className={`font-mono text-xs font-semibold uppercase tracking-wider ${
              isDark ? 'text-cyan-200' : 'text-slate-700'
            }`}
          >
            Interactive Learning Journey · {career.roadmap.length} Milestones
          </span>
        </div>
        <a
          href={career.roadmapShUrl || 'https://roadmap.sh/'}
          target="_blank"
          rel="noopener noreferrer"
          className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors ${
            isDark
              ? 'border-white/15 bg-white/5 text-slate-200 hover:border-cyan-400/50 hover:text-cyan-200'
              : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-indigo-400 hover:text-indigo-700'
          }`}
        >
          Source: roadmap.sh <ExternalLink className="h-3 w-3" />
        </a>
      </div>

      {/* Desktop & Tablet Animated SVG Winding Skill Graph */}
      <div className="hidden md:block overflow-x-auto pb-2">
        <svg
          key={`${career.id}-${isDark ? 'd' : 'l'}`}
          viewBox={`0 0 ${width} ${height}`}
          className="w-full min-w-[700px] h-auto select-none"
          role="img"
          aria-label={`Interactive animated roadmap graph for ${career.title}`}
        >
          <defs>
            <filter id="nx-node-glow" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="4.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <filter id="nx-dot-glow" x="-120%" y="-120%" width="340%" height="340%">
              <feGaussianBlur stdDeviation="3" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <pattern id="nx-light-dots" width="24" height="24" patternUnits="userSpaceOnUse">
              <circle cx="2" cy="2" r="1" fill="#CBD5E1" opacity="0.6" />
            </pattern>
          </defs>

          {!isDark && <rect width={width} height={height} fill="url(#nx-light-dots)" rx={16} />}

          {/* Column Stage Headers */}
          {(['Beginner', 'Intermediate', 'Advanced'] as const).map((lvl, idx) => {
            const meta = stagePalette[lvl];
            return (
              <g key={lvl} transform={`translate(${COL_X[idx]}, 24)`}>
                <rect
                  x={0}
                  y={0}
                  width={NODE_W}
                  height={34}
                  rx={10}
                  fill={isDark ? 'rgba(18, 22, 48, 0.94)' : '#F8FAFC'}
                  stroke={meta.stroke}
                  strokeOpacity={isDark ? 0.55 : 0.45}
                  strokeWidth={1.3}
                />
                <text
                  x={NODE_W / 2}
                  y={21}
                  textAnchor="middle"
                  fill={meta.stroke}
                  fontSize="10.2"
                  fontWeight="700"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {meta.label}
                </text>
              </g>
            );
          })}

          {/* Progressive Draw Edges + Live Moving Flow Particles */}
          {edges.map((edge, idx) => (
            <g key={edge.id}>
              <motion.path
                d={edge.d}
                fill="none"
                stroke={edge.color}
                strokeOpacity={edge.completed ? 0.65 : isDark ? 0.25 : 0.22}
                strokeWidth={edge.completed ? 3 : 2.2}
                initial={reducedMotion ? false : { pathLength: 0, opacity: 0.2 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={{ duration: 0.75, delay: Math.min(idx * 0.04, 0.55), ease: 'easeOut' }}
              />
              <path
                d={edge.d}
                fill="none"
                stroke={edge.color}
                strokeOpacity={edge.completed ? 0.9 : isDark ? 0.72 : 0.55}
                strokeWidth={1.7}
                strokeDasharray="6 8"
                className={reducedMotion ? '' : 'animate-flow-dash'}
              />
              {!reducedMotion && (
                <>
                  <circle
                    r={isDark ? 4 : 3.6}
                    fill={isDark ? '#FFFFFF' : edge.color}
                    filter={isDark ? 'url(#nx-dot-glow)' : undefined}
                  >
                    <animateMotion
                      path={edge.d}
                      dur={edge.duration}
                      begin={edge.delay}
                      repeatCount="indefinite"
                      rotate="auto"
                    />
                  </circle>
                  <circle r={6.5} fill={edge.color} opacity={isDark ? 0.35 : 0.2}>
                    <animateMotion
                      path={edge.d}
                      dur={edge.duration}
                      begin={edge.delay}
                      repeatCount="indefinite"
                    />
                  </circle>
                </>
              )}
            </g>
          ))}

          {/* Interactive Skill Nodes with Subtle 3D Hover Depth */}
          {nodes.map((node) => {
            const status = progressMap[node.skill.id]?.status || 'not_started';
            const isActive = node.skill.id === activeSkillId;
            const isDone = status === 'completed';
            const isLearning = status === 'in_progress';
            const strokeColor = isDone
              ? isDark
                ? '#34D399'
                : '#059669'
              : isActive
              ? isDark
                ? '#C4B5FD'
                : '#4F46E5'
              : node.color;
            const fillColor = isDark
              ? isActive
                ? '#1F2150'
                : isDone
                ? '#0F2B2A'
                : '#111633'
              : isActive
              ? '#EEF2FF'
              : isDone
              ? '#ECFDF5'
              : '#FFFFFF';

            return (
              <g
                key={node.skill.id}
                transform={`translate(${node.x}, ${node.y})`}
                onClick={() => onSelectSkill(node.skill.id)}
                className="cursor-pointer outline-none transition-transform duration-200 hover:-translate-y-0.5"
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectSkill(node.skill.id);
                  }
                }}
              >
                {/* Grounded 3D elevation shadow */}
                <rect
                  x={2}
                  y={4}
                  width={NODE_W}
                  height={NODE_H}
                  rx={12}
                  fill={isDark ? '#000000' : '#0F172A'}
                  opacity={isDark ? 0.35 : isActive ? 0.14 : 0.06}
                />
                {isActive && (
                  <rect
                    x={-4}
                    y={-4}
                    width={NODE_W + 8}
                    height={NODE_H + 8}
                    rx={16}
                    fill="none"
                    stroke={strokeColor}
                    strokeOpacity={isDark ? 0.55 : 0.35}
                    strokeWidth={2}
                    filter={isDark ? 'url(#nx-node-glow)' : undefined}
                  />
                )}
                <rect
                  x={0}
                  y={0}
                  width={NODE_W}
                  height={NODE_H}
                  rx={12}
                  fill={fillColor}
                  stroke={strokeColor}
                  strokeOpacity={isActive ? 1 : isDone ? 0.9 : isDark ? 0.45 : 0.38}
                  strokeWidth={isActive ? 2.2 : 1.4}
                />
                <rect
                  x={0}
                  y={11}
                  width={4.5}
                  height={NODE_H - 22}
                  rx={2.5}
                  fill={strokeColor}
                />
                <foreignObject x={12} y={8} width={NODE_W - 44} height={NODE_H - 16}>
                  <div className="flex h-full flex-col justify-center">
                    <p
                      className={`truncate text-[11.5px] font-bold leading-tight ${
                        isDark ? 'text-white' : 'text-slate-900'
                      }`}
                    >
                      {node.skill.title}
                    </p>
                    <p
                      className={`mt-1 truncate font-mono text-[9.5px] ${
                        isDone
                          ? isDark
                            ? 'text-emerald-300'
                            : 'text-emerald-700'
                          : isLearning
                          ? isDark
                            ? 'text-violet-300'
                            : 'text-indigo-600'
                          : isDark
                          ? 'text-slate-300'
                          : 'text-slate-500'
                      }`}
                    >
                      {node.skill.estimatedHours} · {isDone ? 'Completed' : isLearning ? 'In Progress' : 'Explore'}
                    </p>
                  </div>
                </foreignObject>
                <foreignObject x={NODE_W - 30} y={NODE_H / 2 - 10} width={22} height={22}>
                  <div className="flex items-center justify-center">
                    {isDone ? (
                      <CheckCircle2 className={`h-4 w-4 ${isDark ? 'text-emerald-400' : 'text-emerald-600'}`} />
                    ) : isActive || isLearning ? (
                      <Disc className={`h-4 w-4 ${isDark ? 'text-violet-300' : 'text-indigo-600'}`} />
                    ) : (
                      <Circle className={`h-4 w-4 ${isDark ? 'text-slate-500' : 'text-slate-400'}`} />
                    )}
                  </div>
                </foreignObject>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Mobile Vertical Learning Timeline */}
      <div className="md:hidden relative pl-6 space-y-3 my-1">
        <div
          className={`absolute left-[11px] top-3 bottom-3 w-0.5 ${
            isDark ? 'bg-violet-400/25' : 'bg-slate-200'
          }`}
        />
        {orderedSkills.map((skill, idx) => {
          const status = progressMap[skill.id]?.status || 'not_started';
          const isActive = skill.id === activeSkillId;
          const isDone = status === 'completed';
          const meta = stagePalette[skill.level];
          return (
            <motion.button
              key={skill.id}
              type="button"
              onClick={() => onSelectSkill(skill.id)}
              initial={reducedMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, delay: Math.min(idx * 0.03, 0.3) }}
              className={`relative w-full text-left rounded-xl border px-3.5 py-3 transition-all cursor-pointer ${
                isActive
                  ? isDark
                    ? 'border-violet-400 bg-[#1B1D46] shadow-[0_0_20px_-6px_rgba(167,139,250,0.65)]'
                    : 'border-indigo-500 bg-indigo-50 shadow-sm'
                  : isDone
                  ? isDark
                    ? 'border-emerald-400/45 bg-[#0F2625]'
                    : 'border-emerald-300 bg-emerald-50/70'
                  : isDark
                  ? 'border-white/10 bg-[#111633]'
                  : 'border-slate-200 bg-slate-50/60'
              }`}
            >
              <span
                className="absolute -left-[21px] top-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full border-2 flex items-center justify-center"
                style={{
                  borderColor: isDone ? (isDark ? '#34D399' : '#059669') : meta.stroke,
                  backgroundColor: isDone ? (isDark ? '#34D399' : '#059669') : isDark ? '#080B1C' : '#FFFFFF',
                }}
              />
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className={`text-[10px] font-mono uppercase font-semibold ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                    Step {idx + 1} · {skill.level}
                  </p>
                  <p className={`text-sm font-bold truncate ${isDark ? 'text-white' : 'text-slate-900'}`}>
                    {skill.title}
                  </p>
                  <p className={`text-[11px] font-mono mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                    {skill.estimatedHours} · {isDone ? 'Completed' : status === 'in_progress' ? 'In Progress' : 'Not started'}
                  </p>
                </div>
                {isDone ? (
                  <CheckCircle2 className={`w-4 h-4 shrink-0 ${isDark ? 'text-emerald-400' : 'text-emerald-600'}`} />
                ) : isActive ? (
                  <Disc className={`w-4 h-4 shrink-0 ${isDark ? 'text-violet-300' : 'text-indigo-600'}`} />
                ) : (
                  <Circle className={`w-4 h-4 shrink-0 ${isDark ? 'text-slate-500' : 'text-slate-400'}`} />
                )}
              </div>
            </motion.button>
          );
        })}
      </div>

      {allComplete && (
        <motion.div
          initial={reducedMotion ? false : { opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          className={`mt-3 rounded-xl border px-4 py-3 flex items-center gap-3 ${
            isDark
              ? 'border-emerald-400/40 bg-emerald-500/10 text-emerald-200'
              : 'border-emerald-300 bg-emerald-50 text-emerald-800'
          }`}
        >
          <Trophy className="w-5 h-5 shrink-0" />
          <p className="text-xs font-semibold">
            All {career.roadmap.length} milestones completed for {career.title}! Ready to prove your mastery in the Assessment Center.
          </p>
        </motion.div>
      )}

      <div
        className={`mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] ${
          isDark ? 'text-slate-400' : 'text-slate-500'
        }`}
      >
        <span>Click any milestone to open lessons, docs, practice tasks &amp; videos.</span>
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1">
            <span className={`h-2 w-2 rounded-full ${isDark ? 'bg-emerald-400' : 'bg-emerald-600'}`} /> Completed
          </span>
          <span className="inline-flex items-center gap-1">
            <span className={`h-2 w-2 rounded-full ${isDark ? 'bg-violet-400' : 'bg-indigo-600'}`} /> Active
          </span>
          <span className="inline-flex items-center gap-1">
            <span className={`h-2 w-2 rounded-full ${isDark ? 'bg-white' : 'bg-blue-600'}`} /> Learning Flow
          </span>
        </div>
      </div>
    </div>
  );
}
