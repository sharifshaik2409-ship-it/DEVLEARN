import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Background,
  Controls,
  Handle,
  MiniMap,
  Position,
  ReactFlow,
  useEdgesState,
  useNodesState,
  type Edge,
  type Node,
  type NodeProps,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { AlertTriangle, CheckCircle2, Circle, Compass, RotateCcw, Save } from 'lucide-react';
import type {
  AcceleratorProject,
  FlowchartNodeStatus,
  ProjectStageKey,
} from '../types/projectAccelerator';

interface FlowNodeDef {
  id: string;
  label: string;
  sublabel: string;
  x: number;
  y: number;
  stageKey?: ProjectStageKey;
  kind?: 'start' | 'end' | 'branch' | 'normal';
  description: string;
}

const FLOW_NODES_DEF: FlowNodeDef[] = [
  { id: 'start', label: 'Start', sublabel: 'Begin journey', x: 60, y: 20, kind: 'start', description: 'Enter the DEVLEARN 5X Project Accelerator workflow.' },
  { id: 'select_role', label: 'Select Career Role', sublabel: 'Target role', x: 300, y: 20, description: 'Choose your desired career role from 33+ domains.' },
  { id: 'analyze_skills', label: 'Analyze Skills', sublabel: 'Gap detection', x: 540, y: 20, stageKey: 'learn', description: 'Compare completed DEVLEARN skills against required project skills.' },
  { id: 'recommend_5', label: 'Recommend 5 Projects', sublabel: '5 tiers matched', x: 780, y: 20, description: 'System generates exactly 5 unique projects across Beginner to Placement Pro.' },
  { id: 'choose_project', label: 'Choose Project', sublabel: 'Active workspace', x: 780, y: 150, stageKey: 'understand', description: 'Pick one project that matches your goal and time budget.' },
  { id: 'check_prereqs', label: 'Check Prerequisites', sublabel: 'Readiness gate', x: 540, y: 150, stageKey: 'learn', description: 'Verify whether you already know the required tools and core fundamentals.' },
  { id: 'missing_skills', label: 'Learn Missing Skills', sublabel: 'Courses branch', x: 540, y: 295, stageKey: 'learn', kind: 'branch', description: 'If readiness is incomplete, take the linked DEVLEARN courses before coding.' },
  { id: 'understand', label: 'Understand Problem', sublabel: 'Stage 1', x: 300, y: 150, stageKey: 'understand', description: 'Define problem statement, users, scope, and measurable success metric.' },
  { id: 'select_tools', label: 'Select Tools & Stack', sublabel: 'Stage 2–3', x: 60, y: 150, stageKey: 'plan', description: 'Lock in free/student-friendly tools, datasets, and APIs.' },
  { id: 'design_arch', label: 'Design Architecture', sublabel: 'Stage 3', x: 60, y: 295, stageKey: 'plan', description: 'Sketch system flow, schema, folder structure, and edge-case boundaries.' },
  { id: 'build_modules', label: 'Build Modules', sublabel: 'Stage 4', x: 300, y: 295, stageKey: 'build', description: 'Implement core modules step by step with clean versioned commits.' },
  { id: 'integrate_apis', label: 'Integrate APIs / Data', sublabel: 'Stage 4', x: 300, y: 440, stageKey: 'build', description: 'Connect datasets, APIs, database layer, or UI states cleanly.' },
  { id: 'test_project', label: 'Test Project', sublabel: 'Stage 5', x: 60, y: 440, stageKey: 'test', description: 'Run functional, boundary, performance, and safety checks.' },
  { id: 'fix_errors', label: 'Fix Errors & Refine', sublabel: 'Stage 5', x: 60, y: 580, stageKey: 'test', description: 'Reproduce bugs, fix root causes, and re-run verification checks.' },
  { id: 'deploy_project', label: 'Deploy Project', sublabel: 'Stage 6', x: 300, y: 580, stageKey: 'deploy', description: 'Configure env secrets safely and deploy live or prepare reproducible run guide.' },
  { id: 'upload_github', label: 'Upload to GitHub', sublabel: 'Stage 6', x: 540, y: 580, stageKey: 'deploy', description: 'Push clean repo with .env.example, screenshots, and clear commit history.' },
  { id: 'prepare_docs', label: 'Docs & Viva Prep', sublabel: 'Stage 7', x: 780, y: 580, stageKey: 'present', description: 'Generate README, resume bullet, screenshots, and practice viva answers.' },
  { id: 'project_review', label: 'Project Review', sublabel: 'Portfolio check', x: 780, y: 440, stageKey: 'present', description: 'Audit final deliverable against GitHub checklist and demo readiness.' },
  { id: 'end', label: 'Portfolio Ready', sublabel: 'Completed', x: 540, y: 440, kind: 'end', description: 'Project is documented, verified, and ready for GitHub and interviews.' },
];

const FLOW_EDGES: Array<{ id: string; source: string; target: string; label?: string; dashed?: boolean; color?: string }> = [
  { id: 'e1', source: 'start', target: 'select_role' },
  { id: 'e2', source: 'select_role', target: 'analyze_skills' },
  { id: 'e3', source: 'analyze_skills', target: 'recommend_5' },
  { id: 'e4', source: 'recommend_5', target: 'choose_project' },
  { id: 'e5', source: 'choose_project', target: 'check_prereqs' },
  { id: 'e6', source: 'check_prereqs', target: 'missing_skills', label: 'Missing skills', dashed: true, color: '#fb923c' },
  { id: 'e7', source: 'missing_skills', target: 'understand', label: 'Skills ready', dashed: true, color: '#34d399' },
  { id: 'e8', source: 'check_prereqs', target: 'understand', label: 'Ready' },
  { id: 'e9', source: 'understand', target: 'select_tools' },
  { id: 'e10', source: 'select_tools', target: 'design_arch' },
  { id: 'e11', source: 'design_arch', target: 'build_modules' },
  { id: 'e12', source: 'build_modules', target: 'integrate_apis' },
  { id: 'e13', source: 'integrate_apis', target: 'test_project' },
  { id: 'e14', source: 'test_project', target: 'fix_errors', label: 'Issues found', dashed: true, color: '#fb923c' },
  { id: 'e15', source: 'fix_errors', target: 'deploy_project' },
  { id: 'e16', source: 'test_project', target: 'deploy_project', label: 'Pass' },
  { id: 'e17', source: 'deploy_project', target: 'upload_github' },
  { id: 'e18', source: 'upload_github', target: 'prepare_docs' },
  { id: 'e19', source: 'prepare_docs', target: 'project_review' },
  { id: 'e20', source: 'project_review', target: 'end' },
];

interface CustomNodeData extends Record<string, unknown> {
  label: string;
  sublabel: string;
  status: FlowchartNodeStatus;
  selected?: boolean;
  isBranch?: boolean;
}

const STATUS_STYLES: Record<FlowchartNodeStatus, string> = {
  completed: 'border-emerald-400/80 bg-emerald-950/90 text-emerald-100 shadow-[0_0_20px_-6px_rgba(16,185,129,0.75)]',
  current: 'border-violet-400 bg-violet-950/95 text-white shadow-[0_0_24px_-4px_rgba(168,85,247,0.9)]',
  blocked: 'border-orange-400/85 bg-orange-950/90 text-orange-100 shadow-[0_0_20px_-6px_rgba(251,146,60,0.8)]',
  pending: 'border-slate-500/55 bg-[#120D28]/95 text-slate-200',
};

function AcceleratorNode({ data }: NodeProps<Node<CustomNodeData>>) {
  const Icon =
    data.status === 'completed'
      ? CheckCircle2
      : data.status === 'blocked'
      ? AlertTriangle
      : data.status === 'current'
      ? Compass
      : Circle;

  return (
    <div
      className={`min-w-[172px] rounded-xl border-2 px-3 py-2.5 transition-all ${STATUS_STYLES[data.status]} ${
        data.selected ? 'ring-2 ring-fuchsia-300/90 scale-[1.03]' : ''
      }`}
    >
      <Handle type="target" position={Position.Top} className="!w-2 !h-2 !bg-violet-300 !border-0" />
      <Handle type="target" position={Position.Left} className="!w-2 !h-2 !bg-violet-300 !border-0" />
      <div className="flex items-start gap-2">
        <Icon className="w-4 h-4 shrink-0 mt-0.5 opacity-90" />
        <div className="min-w-0">
          <div className="text-xs font-bold leading-tight truncate">{data.label}</div>
          <div className="text-[10px] opacity-75 mt-0.5 truncate">{data.sublabel}</div>
        </div>
      </div>
      <Handle type="source" position={Position.Bottom} className="!w-2 !h-2 !bg-cyan-300 !border-0" />
      <Handle type="source" position={Position.Right} className="!w-2 !h-2 !bg-cyan-300 !border-0" />
    </div>
  );
}

const nodeTypes = { accelerator: AcceleratorNode };

export function ProjectFlowchart({
  project,
  nodeStates,
  nodeNotes,
  missingSkills,
  onSaveProgress,
  onReset,
  onJumpStage,
}: {
  project: AcceleratorProject;
  nodeStates: Record<string, FlowchartNodeStatus>;
  nodeNotes: Record<string, string>;
  missingSkills: string[];
  onSaveProgress: (nextStates: Record<string, FlowchartNodeStatus>, nextNotes: Record<string, string>) => Promise<void>;
  onReset: () => Promise<void>;
  onJumpStage?: (stageKey: ProjectStageKey) => void;
}) {
  const activeNodeDefs = useMemo<FlowNodeDef[]>(
    () => (project.customFlowchart?.nodes?.length ? project.customFlowchart.nodes : FLOW_NODES_DEF),
    [project.customFlowchart]
  );
  const activeEdgesDef = useMemo(
    () => (project.customFlowchart?.edges?.length ? project.customFlowchart.edges : FLOW_EDGES),
    [project.customFlowchart]
  );

  const effectiveStates = useMemo(() => {
    const out: Record<string, FlowchartNodeStatus> = {};
    const firstId = activeNodeDefs[0]?.id;
    const secondId = activeNodeDefs[1]?.id;
    for (const def of activeNodeDefs) {
      if (nodeStates[def.id]) {
        out[def.id] = nodeStates[def.id];
      } else if (
        def.id === 'start' ||
        def.id === 'select_role' ||
        def.id === 'analyze_skills' ||
        def.id === 'recommend_5' ||
        def.id === 'choose_project' ||
        (project.customFlowchart && def.id === firstId)
      ) {
        out[def.id] = 'completed';
      } else if (def.id === 'missing_skills' && missingSkills.length > 0) {
        out[def.id] = 'blocked';
      } else if (def.id === 'check_prereqs' || (project.customFlowchart && def.id === secondId)) {
        out[def.id] = 'current';
      } else {
        out[def.id] = 'pending';
      }
    }
    return out;
  }, [activeNodeDefs, nodeStates, missingSkills.length, project.customFlowchart]);

  const defaultSelected = project.customFlowchart ? activeNodeDefs[0]?.id || 'problem' : 'understand';
  const [selectedId, setSelectedId] = useState<string>(defaultSelected);
  const [draftNote, setDraftNote] = useState<string>(nodeNotes[defaultSelected] || '');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setSelectedId(defaultSelected);
  }, [project.id, defaultSelected]);

  useEffect(() => {
    setDraftNote(nodeNotes[selectedId] || '');
  }, [selectedId, nodeNotes]);

  const initialNodes = useMemo<Node<CustomNodeData>[]>(
    () =>
      activeNodeDefs.map((def) => ({
        id: def.id,
        type: 'accelerator',
        position: { x: def.x, y: def.y },
        data: {
          label: def.label,
          sublabel: def.sublabel,
          status: effectiveStates[def.id] || 'pending',
          selected: def.id === selectedId,
          isBranch: def.kind === 'branch',
        },
      })),
    [activeNodeDefs, effectiveStates, selectedId]
  );

  const initialEdges = useMemo<Edge[]>(
    () =>
      activeEdgesDef.map((e) => ({
        id: e.id,
        source: e.source,
        target: e.target,
        label: e.label,
        animated: effectiveStates[e.source] === 'current' || e.id === 'e6' || e.id === 'fe2',
        style: {
          stroke: e.color || (effectiveStates[e.source] === 'completed' ? '#34d399' : '#7c3aed'),
          strokeWidth: 2,
          strokeDasharray: e.dashed ? '6 4' : undefined,
        },
        labelStyle: { fill: '#e2e8f0', fontSize: 10, fontWeight: 600 },
        labelBgStyle: { fill: '#120A2E', fillOpacity: 0.9 },
      })),
    [activeEdgesDef, effectiveStates]
  );

  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  useEffect(() => {
    setNodes(initialNodes);
    setEdges(initialEdges);
  }, [initialNodes, initialEdges, setNodes, setEdges]);

  const selectedDef = activeNodeDefs.find((n) => n.id === selectedId) || activeNodeDefs[0];
  const selectedStatus = effectiveStates[selectedDef.id] || 'pending';

  const completedCount = useMemo(
    () => activeNodeDefs.filter((d) => effectiveStates[d.id] === 'completed').length,
    [activeNodeDefs, effectiveStates]
  );
  const progressPct = Math.round((completedCount / Math.max(1, activeNodeDefs.length)) * 100);

  const handleSetStatus = useCallback(
    async (status: FlowchartNodeStatus) => {
      setSaving(true);
      try {
        const nextStates = { ...effectiveStates, [selectedDef.id]: status };
        await onSaveProgress(nextStates, { ...nodeNotes, [selectedDef.id]: draftNote });
      } finally {
        setSaving(false);
      }
    },
    [draftNote, effectiveStates, nodeNotes, onSaveProgress, selectedDef.id]
  );

  const handleSaveNote = useCallback(async () => {
    setSaving(true);
    try {
      await onSaveProgress(effectiveStates, { ...nodeNotes, [selectedDef.id]: draftNote });
    } finally {
      setSaving(false);
    }
  }, [draftNote, effectiveStates, nodeNotes, onSaveProgress, selectedDef.id]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="inline-flex items-center gap-1.5 text-emerald-300 font-semibold">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" /> Completed
          </span>
          <span className="inline-flex items-center gap-1.5 text-violet-300 font-semibold">
            <span className="w-2.5 h-2.5 rounded-full bg-violet-400" /> Current
          </span>
          <span className="inline-flex items-center gap-1.5 text-orange-300 font-semibold">
            <span className="w-2.5 h-2.5 rounded-full bg-orange-400" /> Missing / Blocked
          </span>
          <span className="inline-flex items-center gap-1.5 text-slate-300 font-semibold">
            <span className="w-2.5 h-2.5 rounded-full bg-slate-500" /> Pending
          </span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs font-bold text-white">
            Flow Progress: <span className="text-emerald-300">{progressPct}%</span> ({completedCount}/{activeNodeDefs.length})
          </span>
          <button
            type="button"
            onClick={() => void onReset()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-violet-400/35 bg-white/[0.05] text-slate-100 hover:border-rose-400/60 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset Flow
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-8 h-[540px] rounded-2xl border border-violet-400/30 bg-[#08041A] overflow-hidden">
          <ReactFlow
            nodes={nodes}
            edges={edges}
            nodeTypes={nodeTypes}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onNodeClick={(_evt, node) => setSelectedId(node.id)}
            fitView
            fitViewOptions={{ padding: 0.16 }}
            minZoom={0.45}
            maxZoom={1.6}
            proOptions={{ hideAttribution: true }}
          >
            <Background color="#312066" gap={22} size={1} />
            <Controls className="!bg-[#140D33] !border-violet-400/35 !rounded-xl [&>button]:!bg-[#140D33] [&>button]:!border-violet-400/25 [&>button]:!fill-white" />
            <MiniMap
              nodeColor={(n) => {
                const st = (n.data as CustomNodeData)?.status;
                if (st === 'completed') return '#34d399';
                if (st === 'current') return '#a78bfa';
                if (st === 'blocked') return '#fb923c';
                return '#475569';
              }}
              maskColor="rgba(8, 4, 26, 0.72)"
              className="!bg-[#120A2E] !border !border-violet-400/30 !rounded-xl"
            />
          </ReactFlow>
        </div>

        {/* Selected Node Details & Notes Panel */}
        <div className="xl:col-span-4 rounded-2xl border border-violet-400/30 bg-[#110A2B]/90 p-5 flex flex-col gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-fuchsia-300">
              Selected Step · {project.roleName}
            </p>
            <h4 className="font-headline text-lg font-bold text-white mt-1">{selectedDef.label}</h4>
            <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">{selectedDef.description}</p>
          </div>

          {selectedDef.id === 'missing_skills' && missingSkills.length > 0 && (
            <div className="rounded-xl border border-orange-400/40 bg-orange-500/10 p-3">
              <p className="text-[11px] font-bold text-orange-200 mb-1">Missing Skills Detected</p>
              <div className="flex flex-wrap gap-1.5">
                {missingSkills.map((sk) => (
                  <span key={sk} className="text-[11px] px-2 py-0.5 rounded-md bg-orange-500/20 text-orange-100 border border-orange-400/30">
                    {sk}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-200">Update Step Status</label>
            <div className="grid grid-cols-2 gap-2">
              {(['completed', 'current', 'blocked', 'pending'] as FlowchartNodeStatus[]).map((st) => (
                <button
                  key={st}
                  type="button"
                  disabled={saving}
                  onClick={() => void handleSetStatus(st)}
                  className={`px-3 py-2 rounded-xl text-xs font-semibold capitalize border transition-all cursor-pointer ${
                    selectedStatus === st
                      ? st === 'completed'
                        ? 'bg-emerald-500/25 border-emerald-400 text-emerald-100'
                        : st === 'current'
                        ? 'bg-violet-500/30 border-violet-300 text-white'
                        : st === 'blocked'
                        ? 'bg-orange-500/25 border-orange-400 text-orange-100'
                        : 'bg-slate-600/35 border-slate-400 text-white'
                      : 'bg-white/[0.04] border-white/10 text-slate-300 hover:border-violet-400/50'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2 flex-1 flex flex-col">
            <label className="text-xs font-semibold text-slate-200">Personal Checkpoint Notes</label>
            <textarea
              rows={5}
              value={draftNote}
              onChange={(e) => setDraftNote(e.target.value)}
              placeholder="Write decisions, blockers, links, or learnings for this node..."
              className="w-full rounded-xl border border-violet-400/30 bg-[#0A061C] px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-fuchsia-400 resize-none"
            />
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSaveNote()}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-white explore-cta cursor-pointer disabled:opacity-60"
            >
              <Save className="w-3.5 h-3.5" />
              {saving ? 'Saving...' : 'Save Node Notes'}
            </button>
          </div>

          {selectedDef.stageKey && onJumpStage && (
            <button
              type="button"
              onClick={() => onJumpStage(selectedDef.stageKey!)}
              className="w-full px-3.5 py-2 rounded-xl text-xs font-semibold border border-cyan-400/40 bg-cyan-500/10 text-cyan-200 hover:bg-cyan-500/20 cursor-pointer"
            >
              Open Matching Guide Stage ({selectedDef.stageKey.toUpperCase()})
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
