import React, { useMemo } from 'react';
import { CheckCircle2, Circle, Disc, ExternalLink, Sparkles } from 'lucide-react';
import type { CareerRole, ProgressStatus, RoadmapSkill } from '../types';

interface GraphNodePos {
  skill: RoadmapSkill;
  x: number;
  y: number;
  col: 0 | 1 | 2;
  color: string;
  glow: string;
}

interface GraphEdge {
  id: string;
  d: string;
  color: string;
  duration: string;
  delay: string;
}

const STAGE_COLORS: Record<'Beginner' | 'Intermediate' | 'Advanced', { stroke: string; glow: string; label: string; badge: string }> = {
  Beginner: {
    stroke: '#34D399',
    glow: 'rgba(52, 211, 153, 0.55)',
    label: 'STAGE 1 · BEGINNER (0–3 MO)',
    badge: 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200',
  },
  Intermediate: {
    stroke: '#38BDF8',
    glow: 'rgba(56, 189, 248, 0.55)',
    label: 'STAGE 2 · INTERMEDIATE (3–6 MO)',
    badge: 'border-sky-400/50 bg-sky-500/15 text-sky-200',
  },
  Advanced: {
    stroke: '#A78BFA',
    glow: 'rgba(167, 139, 250, 0.6)',
    label: 'STAGE 3 · ADVANCED (6–12 MO)',
    badge: 'border-violet-400/50 bg-violet-500/15 text-violet-200',
  },
};

const NODE_W = 216;
const NODE_H = 60;
const COL_X = [42, 352, 662];
const START_Y = 92;
const ROW_GAP = 86;

/**
 * Interactive roadmap.sh-style live node-edge graph with continuous glowing
 * SVG motion dots traveling along Bezier connections from one skill to the next.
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
  const { nodes, edges, height, maxRows } = useMemo(() => {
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
    for (const [colIdx, list] of cols) {
      rows = Math.max(rows, list.length);
      list.forEach((skill, rowIdx) => {
        const meta = STAGE_COLORS[skill.level];
        positioned.push({
          skill,
          x: COL_X[colIdx],
          y: START_Y + rowIdx * ROW_GAP,
          col: colIdx,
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

    // Vertical spine inside each column with traveling dots
    [col0, col1, col2].forEach((group, gIdx) => {
      for (let i = 0; i < group.length - 1; i++) {
        const a = group[i];
        const b = group[i + 1];
        const cx = a.x + NODE_W / 2;
        builtEdges.push({
          id: `v-${gIdx}-${i}`,
          d: `M ${cx} ${a.y + NODE_H} L ${cx} ${b.y}`,
          color: a.color,
          duration: `${2.1 + (i % 3) * 0.45}s`,
          delay: `${(i * 0.35).toFixed(2)}s`,
        });
      }
    });

    // Cross-stage Bezier bridges from Beginner -> Intermediate -> Advanced
    const connectStages = (from: GraphNodePos[], to: GraphNodePos[], prefix: string) => {
      from.forEach((a, idx) => {
        const targetIdx = Math.min(to.length - 1, Math.round((idx / Math.max(1, from.length - 1)) * Math.max(0, to.length - 1)));
        const b = to[targetIdx];
        if (!b) return;
        const x1 = a.x + NODE_W;
        const y1 = a.y + NODE_H / 2;
        const x2 = b.x;
        const y2 = b.y + NODE_H / 2;
        const mx = (x1 + x2) / 2;
        builtEdges.push({
          id: `h-${prefix}-${idx}`,
          d: `M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`,
          color: b.color,
          duration: `${2.6 + (idx % 3) * 0.5}s`,
          delay: `${(idx * 0.42).toFixed(2)}s`,
        });
      });
    };

    if (col0.length && col1.length) connectStages(col0, col1, '01');
    if (col1.length && col2.length) connectStages(col1, col2, '12');

    // Final Career Ready node anchored smoothly at bottom-right if room
    const svgHeight = START_Y + rows * ROW_GAP + 52;
    return { nodes: positioned, edges: builtEdges, height: Math.max(380, svgHeight), maxRows: rows };
  }, [career]);

  const width = 920;

  return (
    <div className="rounded-2xl border border-violet-400/30 bg-[#080B1C] p-4 sm:p-5 shadow-[0_0_40px_-14px_rgba(124,58,237,0.5)] cosmic-grid overflow-hidden">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-cyan-300" />
          <span className="font-mono text-xs font-semibold uppercase tracking-wider text-cyan-200">
            Live Motion Skill Graph · {maxRows * 3 >= career.roadmap.length ? career.roadmap.length : career.roadmap.length} Nodes
          </span>
        </div>
        <a
          href={career.roadmapShUrl || 'https://roadmap.sh/'}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] font-medium text-slate-200 hover:border-cyan-400/50 hover:text-cyan-200"
        >
          Source: roadmap.sh <ExternalLink className="h-3 w-3" />
        </a>
      </div>

      <div className="overflow-x-auto pb-2">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full min-w-[760px] h-auto select-none"
          role="img"
          aria-label={`Interactive animated roadmap graph for ${career.title}`}
        >
          <defs>
            <filter id="dl-node-glow" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="4" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <filter id="dl-dot-glow" x="-120%" y="-120%" width="340%" height="340%">
              <feGaussianBlur stdDeviation="3.2" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Column Stage Headers */}
          {(['Beginner', 'Intermediate', 'Advanced'] as const).map((lvl, idx) => {
            const meta = STAGE_COLORS[lvl];
            return (
              <g key={lvl} transform={`translate(${COL_X[idx]}, 24)`}>
                <rect
                  x={0}
                  y={0}
                  width={NODE_W}
                  height={34}
                  rx={10}
                  fill="rgba(18, 22, 48, 0.92)"
                  stroke={meta.stroke}
                  strokeOpacity={0.55}
                  strokeWidth={1.25}
                />
                <text
                  x={NODE_W / 2}
                  y={21}
                  textAnchor="middle"
                  fill={meta.stroke}
                  fontSize="10.5"
                  fontWeight="700"
                  fontFamily="Fragment Mono, monospace"
                >
                  {meta.label}
                </text>
              </g>
            );
          })}

          {/* Animated Dashed Paths + Live Glowing Dots Moving From Node to Node */}
          {edges.map((edge) => (
            <g key={edge.id}>
              <path
                d={edge.d}
                fill="none"
                stroke={edge.color}
                strokeOpacity={0.28}
                strokeWidth={2.5}
              />
              <path
                d={edge.d}
                fill="none"
                stroke={edge.color}
                strokeOpacity={0.75}
                strokeWidth={1.8}
                strokeDasharray="6 8"
                className="animate-flow-dash"
              />
              {/* Live Moving Motion Dot */}
              <circle r={4.2} fill="#FFFFFF" filter="url(#dl-dot-glow)">
                <animateMotion
                  path={edge.d}
                  dur={edge.duration}
                  begin={edge.delay}
                  repeatCount="indefinite"
                  rotate="auto"
                />
              </circle>
              <circle r={6.5} fill={edge.color} opacity={0.35}>
                <animateMotion
                  path={edge.d}
                  dur={edge.duration}
                  begin={edge.delay}
                  repeatCount="indefinite"
                />
              </circle>
            </g>
          ))}

          {/* Interactive Skill Nodes */}
          {nodes.map((node) => {
            const status = progressMap[node.skill.id]?.status || 'not_started';
            const isActive = node.skill.id === activeSkillId;
            const strokeColor = status === 'completed' ? '#34D399' : isActive ? '#C4B5FD' : node.color;
            const fillColor = isActive
              ? '#1F2150'
              : status === 'completed'
              ? '#0F2B2A'
              : '#111633';

            return (
              <g
                key={node.skill.id}
                transform={`translate(${node.x}, ${node.y})`}
                onClick={() => onSelectSkill(node.skill.id)}
                className="cursor-pointer group"
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectSkill(node.skill.id);
                  }
                }}
              >
                {isActive && (
                  <rect
                    x={-4}
                    y={-4}
                    width={NODE_W + 8}
                    height={NODE_H + 8}
                    rx={16}
                    fill="none"
                    stroke={strokeColor}
                    strokeOpacity={0.5}
                    strokeWidth={2}
                    filter="url(#dl-node-glow)"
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
                  strokeOpacity={isActive ? 1 : status === 'completed' ? 0.9 : 0.45}
                  strokeWidth={isActive ? 2.2 : 1.4}
                />
                {/* Left Accent Bar */}
                <rect
                  x={0}
                  y={10}
                  width={4}
                  height={NODE_H - 20}
                  rx={2}
                  fill={strokeColor}
                />
                <foreignObject x={12} y={8} width={NODE_W - 44} height={NODE_H - 16}>
                  <div className="flex h-full flex-col justify-center">
                    <p className="truncate text-[11.5px] font-bold leading-tight text-white">
                      {node.skill.title}
                    </p>
                    <p className="mt-0.5 truncate font-mono text-[9.5px] text-slate-300">
                      {node.skill.estimatedHours} · {status === 'completed' ? 'Done' : status === 'in_progress' ? 'Learning' : 'Explore'}
                    </p>
                  </div>
                </foreignObject>
                {/* Status Indicator */}
                <foreignObject x={NODE_W - 30} y={NODE_H / 2 - 9} width={20} height={20}>
                  <div className="flex items-center justify-center">
                    {status === 'completed' ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                    ) : isActive || status === 'in_progress' ? (
                      <Disc className="h-4 w-4 text-violet-300" />
                    ) : (
                      <Circle className="h-4 w-4 text-slate-500" />
                    )}
                  </div>
                </foreignObject>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
        <span>Click any glowing node to view lessons, docs &amp; full-length tutorials in English, Hindi, or Telugu.</span>
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-emerald-400" /> Completed</span>
          <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-violet-400" /> Selected</span>
          <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-white" /> Live Flow</span>
        </div>
      </div>
    </div>
  );
}
