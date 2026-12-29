import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';

export type VisualizerId =
  | 'sorting'
  | 'binary_search'
  | 'window_pointers'
  | 'linked_list'
  | 'stack_queue'
  | 'bst_heap'
  | 'graph'
  | 'dp_trie';

const VISUALIZER_TABS: Array<{ id: VisualizerId; label: string; badge: string }> = [
  { id: 'sorting', label: 'Sorting', badge: '5 Algos' },
  { id: 'binary_search', label: 'Binary Search', badge: 'O(log n)' },
  { id: 'window_pointers', label: 'Window / Kadane', badge: 'O(n)' },
  { id: 'linked_list', label: 'Linked List', badge: 'Reverse' },
  { id: 'stack_queue', label: 'Stack / Queue / Mono', badge: 'LIFO/FIFO' },
  { id: 'bst_heap', label: 'BST & Min-Heap', badge: 'Trees' },
  { id: 'graph', label: 'Graph BFS/DFS/Dijkstra', badge: 'SVG' },
  { id: 'dp_trie', label: 'DP Grid & Trie', badge: '2D / Prefix' },
];

export function DsaVisualizersLab({ initialViz }: { initialViz?: VisualizerId }) {
  const [active, setActive] = useState<VisualizerId>(initialViz || 'sorting');

  useEffect(() => {
    if (initialViz) setActive(initialViz);
  }, [initialViz]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {VISUALIZER_TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActive(t.id)}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold border cursor-pointer transition-all inline-flex items-center gap-1.5 ${
              active === t.id
                ? 'bg-cyan-400 text-slate-950 border-cyan-300 shadow-sm'
                : 'bg-[#100926] border-violet-400/25 text-slate-200 hover:border-cyan-400/50'
            }`}
          >
            <span>{t.label}</span>
            <span
              className={`text-[9px] px-1.5 py-0.5 rounded font-bold ${
                active === t.id ? 'bg-slate-950/20 text-slate-950' : 'bg-white/10 text-cyan-200'
              }`}
            >
              {t.badge}
            </span>
          </button>
        ))}
      </div>

      <div className="rounded-2xl border border-violet-400/30 bg-[#0D0722]/95 p-5">
        {active === 'sorting' && <SortingVisualizer />}
        {active === 'binary_search' && <BinarySearchVisualizer />}
        {active === 'window_pointers' && <WindowKadaneVisualizer />}
        {active === 'linked_list' && <LinkedListVisualizer />}
        {active === 'stack_queue' && <StackQueueVisualizer />}
        {active === 'bst_heap' && <BstHeapVisualizer />}
        {active === 'graph' && <GraphVisualizer />}
        {active === 'dp_trie' && <DpTrieVisualizer />}
      </div>
    </div>
  );
}

function PlaybackBar({
  step,
  total,
  playing,
  speedMs,
  onToggle,
  onBack,
  onNext,
  onReset,
  onSpeed,
  note,
}: {
  step: number;
  total: number;
  playing: boolean;
  speedMs: number;
  onToggle: () => void;
  onBack: () => void;
  onNext: () => void;
  onReset: () => void;
  onSpeed: (ms: number) => void;
  note: string;
}) {
  return (
    <div className="space-y-2.5 pt-3 border-t border-white/10">
      <div className="rounded-xl bg-black/40 border border-cyan-400/25 px-3.5 py-2 text-xs text-cyan-100 min-h-[38px] flex items-center justify-between gap-3">
        <span>{note}</span>
        <span className="text-[10px] font-mono text-slate-400 shrink-0">
          Step {Math.min(step + 1, total)} / {total}
        </span>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onReset}
            className="p-2 rounded-lg bg-white/5 border border-white/15 text-slate-200 hover:bg-white/10 cursor-pointer"
            title="Reset"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onBack}
            disabled={step <= 0}
            className="p-2 rounded-lg bg-white/5 border border-white/15 text-slate-200 disabled:opacity-35 cursor-pointer"
            title="Step back"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onToggle}
            className="px-4 py-2 rounded-lg bg-cyan-400 text-slate-950 font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
          >
            {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            {playing ? 'Pause' : step >= total - 1 ? 'Replay' : 'Play'}
          </button>
          <button
            type="button"
            onClick={onNext}
            disabled={step >= total - 1}
            className="p-2 rounded-lg bg-white/5 border border-white/15 text-slate-200 disabled:opacity-35 cursor-pointer"
            title="Step forward"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
        <label className="flex items-center gap-2 text-[11px] text-slate-300">
          <span>Speed</span>
          <input
            type="range"
            min={80}
            max={900}
            step={40}
            value={980 - speedMs}
            onChange={(e) => onSpeed(980 - Number(e.target.value))}
            className="w-24 accent-cyan-400"
          />
        </label>
      </div>
    </div>
  );
}

function useStepPlayer(total: number, defaultSpeed = 420) {
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speedMs, setSpeedMs] = useState(defaultSpeed);

  useEffect(() => {
    setStep(0);
    setPlaying(false);
  }, [total]);

  useEffect(() => {
    if (!playing) return;
    if (step >= total - 1) {
      setPlaying(false);
      return;
    }
    const t = window.setTimeout(() => setStep((s) => Math.min(total - 1, s + 1)), speedMs);
    return () => window.clearTimeout(t);
  }, [playing, step, total, speedMs]);

  const toggle = () => {
    if (step >= total - 1) {
      setStep(0);
      setPlaying(true);
    } else {
      setPlaying((p) => !p);
    }
  };

  return {
    step,
    playing,
    speedMs,
    setSpeedMs,
    toggle,
    back: () => {
      setPlaying(false);
      setStep((s) => Math.max(0, s - 1));
    },
    next: () => {
      setPlaying(false);
      setStep((s) => Math.min(total - 1, s + 1));
    },
    reset: () => {
      setPlaying(false);
      setStep(0);
    },
  };
}

// 1. SORTING VISUALIZER
interface SortFrame {
  arr: number[];
  compare: number[];
  swap: number[];
  sorted: number[];
  note: string;
}

function buildSortFrames(input: number[], algo: 'bubble' | 'selection' | 'insertion' | 'merge' | 'quick'): SortFrame[] {
  const a = input.slice();
  const n = a.length;
  const frames: SortFrame[] = [{ arr: a.slice(), compare: [], swap: [], sorted: [], note: `Initial array (${n} items)` }];
  const done = new Set<number>();

  if (algo === 'bubble') {
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n - 1 - i; j++) {
        frames.push({ arr: a.slice(), compare: [j, j + 1], swap: [], sorted: [...done], note: `Compare a[${j}]=${a[j]} and a[${j + 1}]=${a[j + 1]}` });
        if (a[j] > a[j + 1]) {
          [a[j], a[j + 1]] = [a[j + 1], a[j]];
          frames.push({ arr: a.slice(), compare: [], swap: [j, j + 1], sorted: [...done], note: `Swap ${a[j + 1]} ↔ ${a[j]}` });
        }
      }
      done.add(n - 1 - i);
    }
  } else if (algo === 'selection') {
    for (let i = 0; i < n; i++) {
      let minIdx = i;
      for (let j = i + 1; j < n; j++) {
        frames.push({ arr: a.slice(), compare: [minIdx, j], swap: [], sorted: [...done], note: `Check if a[${j}]=${a[j]} < current min a[${minIdx}]=${a[minIdx]}` });
        if (a[j] < a[minIdx]) minIdx = j;
      }
      if (minIdx !== i) {
        [a[i], a[minIdx]] = [a[minIdx], a[i]];
        frames.push({ arr: a.slice(), compare: [], swap: [i, minIdx], sorted: [...done], note: `Place minimum ${a[i]} at index ${i}` });
      }
      done.add(i);
    }
  } else if (algo === 'insertion') {
    done.add(0);
    for (let i = 1; i < n; i++) {
      let j = i;
      while (j > 0 && a[j - 1] > a[j]) {
        frames.push({ arr: a.slice(), compare: [j - 1, j], swap: [], sorted: [], note: `Shift ${a[j]} left past ${a[j - 1]}` });
        [a[j - 1], a[j]] = [a[j], a[j - 1]];
        frames.push({ arr: a.slice(), compare: [], swap: [j - 1, j], sorted: [], note: `Swapped index ${j - 1} and ${j}` });
        j--;
      }
      frames.push({ arr: a.slice(), compare: [], swap: [], sorted: Array.from({ length: i + 1 }, (_, k) => k), note: `Prefix [0..${i}] is now sorted` });
    }
  } else if (algo === 'merge') {
    const ms = (l: number, r: number) => {
      if (l >= r) return;
      const m = (l + r) >> 1;
      ms(l, m);
      ms(m + 1, r);
      const tmp: number[] = [];
      let i = l, j = m + 1;
      while (i <= m && j <= r) {
        frames.push({ arr: a.slice(), compare: [i, j], swap: [], sorted: [], note: `Merge [${l}..${m}] & [${m + 1}..${r}]: compare ${a[i]} vs ${a[j]}` });
        if (a[i] <= a[j]) tmp.push(a[i++]); else tmp.push(a[j++]);
      }
      while (i <= m) tmp.push(a[i++]);
      while (j <= r) tmp.push(a[j++]);
      for (let k = 0; k < tmp.length; k++) a[l + k] = tmp[k];
      frames.push({ arr: a.slice(), compare: [], swap: Array.from({ length: r - l + 1 }, (_, k) => l + k), sorted: [], note: `Merged segment [${l}..${r}]` });
    };
    ms(0, n - 1);
  } else {
    const qs = (l: number, r: number) => {
      if (l >= r) { if (l === r) done.add(l); return; }
      const pivot = a[r];
      let i = l;
      for (let j = l; j < r; j++) {
        frames.push({ arr: a.slice(), compare: [j, r], swap: [], sorted: [...done], note: `Pivot ${pivot}: compare a[${j}]=${a[j]}` });
        if (a[j] <= pivot) {
          [a[i], a[j]] = [a[j], a[i]];
          if (i !== j) frames.push({ arr: a.slice(), compare: [], swap: [i, j], sorted: [...done], note: `Move ${a[i]} ≤ pivot to index ${i}` });
          i++;
        }
      }
      [a[i], a[r]] = [a[r], a[i]];
      done.add(i);
      frames.push({ arr: a.slice(), compare: [], swap: [i, r], sorted: [...done], note: `Pivot ${pivot} locked at index ${i}` });
      qs(l, i - 1);
      qs(i + 1, r);
    };
    qs(0, n - 1);
  }

  frames.push({ arr: a.slice(), compare: [], swap: [], sorted: a.map((_, i) => i), note: 'Sorted complete!' });
  return frames;
}

function SortingVisualizer() {
  const [algo, setAlgo] = useState<'bubble' | 'selection' | 'insertion' | 'merge' | 'quick'>('quick');
  const [raw, setRaw] = useState('38, 27, 43, 12, 9, 82, 19, 55, 31');
  const arr = useMemo(
    () =>
      raw
        .split(',')
        .map((s) => Number(s.trim()))
        .filter((n) => Number.isFinite(n) && n > 0 && n < 200)
        .slice(0, 14),
    [raw]
  );
  const safeArr = arr.length >= 2 ? arr : [38, 27, 43, 12, 9, 82];
  const frames = useMemo(() => buildSortFrames(safeArr, algo), [safeArr, algo]);
  const player = useStepPlayer(frames.length, 320);
  const frame = frames[Math.min(player.step, frames.length - 1)];
  const maxVal = Math.max(...frame.arr, 1);

  const meta: Record<typeof algo, string> = {
    bubble: 'Best O(n) · Avg/Worst O(n²) · Space O(1) · Stable',
    selection: 'Best/Avg/Worst O(n²) · Space O(1) · Unstable',
    insertion: 'Best O(n) · Avg/Worst O(n²) · Space O(1) · Stable',
    merge: 'Best/Avg/Worst O(n log n) · Space O(n) · Stable',
    quick: 'Best/Avg O(n log n) · Worst O(n²) · Space O(log n) · Unstable',
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-headline text-base font-bold text-white">Sorting Algorithm Visualizer</h3>
          <p className="text-[11px] text-cyan-200">{meta[algo]}</p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(['bubble', 'selection', 'insertion', 'merge', 'quick'] as const).map((a) => (
            <button
              key={a}
              type="button"
              onClick={() => setAlgo(a)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold capitalize border cursor-pointer ${
                algo === a ? 'bg-white text-slate-950 border-white' : 'bg-white/5 border-white/15 text-slate-200'
              }`}
            >
              {a}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="text-slate-400">Custom values:</span>
        <input
          value={raw}
          onChange={(e) => setRaw(e.target.value)}
          className="flex-1 min-w-[200px] px-3 py-1.5 rounded-lg bg-black/50 border border-white/15 text-white font-mono text-xs"
        />
        <button
          type="button"
          onClick={() => setRaw(Array.from({ length: 9 }, () => Math.floor(Math.random() * 90) + 10).join(', '))}
          className="px-3 py-1.5 rounded-lg bg-violet-600/80 hover:bg-violet-500 text-white font-bold text-[11px] cursor-pointer"
        >
          Randomize
        </button>
      </div>

      <div className="h-56 rounded-xl bg-black/40 border border-white/10 px-4 pt-6 pb-3 flex items-end justify-center gap-2">
        {frame.arr.map((v, i) => {
          const isSwap = frame.swap.includes(i);
          const isCmp = frame.compare.includes(i);
          const isDone = frame.sorted.includes(i);
          const bg = isSwap
            ? 'bg-fuchsia-500'
            : isCmp
            ? 'bg-amber-400'
            : isDone
            ? 'bg-emerald-400'
            : 'bg-cyan-500/80';
          return (
            <div key={i} className="flex-1 max-w-[54px] flex flex-col items-center gap-1">
              <span className="text-[11px] font-mono font-bold text-white">{v}</span>
              <div
                style={{ height: `${Math.max(14, (v / maxVal) * 160)}px` }}
                className={`w-full rounded-t-lg transition-all duration-200 ${bg}`}
              />
              <span className="text-[9px] text-slate-500 font-mono">{i}</span>
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap gap-3 text-[10px] text-slate-400">
        <span className="inline-flex items-center gap-1"><i className="w-2.5 h-2.5 rounded bg-cyan-500/80 inline-block" /> Unsorted</span>
        <span className="inline-flex items-center gap-1"><i className="w-2.5 h-2.5 rounded bg-amber-400 inline-block" /> Comparing</span>
        <span className="inline-flex items-center gap-1"><i className="w-2.5 h-2.5 rounded bg-fuchsia-500 inline-block" /> Swapping / Merging</span>
        <span className="inline-flex items-center gap-1"><i className="w-2.5 h-2.5 rounded bg-emerald-400 inline-block" /> Sorted</span>
      </div>

      <PlaybackBar
        step={player.step}
        total={frames.length}
        playing={player.playing}
        speedMs={player.speedMs}
        onToggle={player.toggle}
        onBack={player.back}
        onNext={player.next}
        onReset={player.reset}
        onSpeed={player.setSpeedMs}
        note={frame.note}
      />
    </div>
  );
}

// 2. BINARY SEARCH VISUALIZER
function BinarySearchVisualizer() {
  const [raw, setRaw] = useState('2, 5, 9, 14, 18, 23, 31, 42, 56, 68, 79');
  const [target, setTarget] = useState(42);
  const arr = useMemo(
    () =>
      raw
        .split(',')
        .map((s) => Number(s.trim()))
        .filter((n) => Number.isFinite(n))
        .sort((a, b) => a - b)
        .slice(0, 14),
    [raw]
  );
  const safe = arr.length >= 2 ? arr : [2, 5, 9, 14, 18, 23];

  const frames = useMemo(() => {
    const out: Array<{ l: number; r: number; m: number; found: number; note: string }> = [];
    let l = 0, r = safe.length - 1;
    out.push({ l, r, m: -1, found: -1, note: `Start search for target ${target} in sorted range [0..${r}].` });
    while (l <= r) {
      const m = (l + r) >> 1;
      if (safe[m] === target) {
        out.push({ l, r, m, found: m, note: `Found ${target} at index ${m}!` });
        return out;
      }
      if (safe[m] < target) {
        out.push({ l, r, m, found: -1, note: `arr[${m}]=${safe[m]} < ${target} → discard left half, move lo = ${m + 1}` });
        l = m + 1;
      } else {
        out.push({ l, r, m, found: -1, note: `arr[${m}]=${safe[m]} > ${target} → discard right half, move hi = ${m - 1}` });
        r = m - 1;
      }
    }
    out.push({ l, r, m: -1, found: -1, note: `Target ${target} not found (lo > hi). Return -1.` });
    return out;
  }, [safe, target]);

  const player = useStepPlayer(frames.length, 600);
  const f = frames[Math.min(player.step, frames.length - 1)];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-headline text-base font-bold text-white">Binary Search Visualizer</h3>
          <p className="text-[11px] text-cyan-200">Halves the search space every step · Time O(log n) · Space O(1)</p>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <span className="text-slate-400">Target:</span>
          <input
            type="number"
            value={target}
            onChange={(e) => setTarget(Number(e.target.value))}
            className="w-20 px-2.5 py-1 rounded-lg bg-black/50 border border-white/15 text-white font-mono"
          />
        </div>
      </div>

      <input
        value={raw}
        onChange={(e) => setRaw(e.target.value)}
        className="w-full px-3 py-1.5 rounded-lg bg-black/50 border border-white/15 text-white font-mono text-xs"
      />

      <div className="flex flex-wrap items-center justify-center gap-2 py-8 rounded-xl bg-black/40 border border-white/10 px-4">
        {safe.map((v, i) => {
          const eliminated = i < f.l || i > f.r;
          const isMid = i === f.m;
          const isFound = i === f.found;
          return (
            <div key={i} className="flex flex-col items-center gap-1">
              <span className="text-[10px] font-bold h-4 text-amber-300">
                {isFound ? 'FOUND' : isMid ? 'MID' : i === f.l ? 'LO' : i === f.r ? 'HI' : ''}
              </span>
              <div
                className={`w-12 h-12 rounded-xl border-2 flex items-center justify-center font-mono font-bold text-sm transition-all ${
                  isFound
                    ? 'bg-emerald-500 text-slate-950 border-emerald-300 scale-110'
                    : isMid
                    ? 'bg-amber-400 text-slate-950 border-amber-200 scale-105'
                    : eliminated
                    ? 'bg-white/[0.03] border-white/10 text-slate-600 opacity-40'
                    : 'bg-cyan-500/20 border-cyan-400/60 text-white'
                }`}
              >
                {v}
              </div>
              <span className="text-[10px] font-mono text-slate-500">[{i}]</span>
            </div>
          );
        })}
      </div>

      <PlaybackBar
        step={player.step}
        total={frames.length}
        playing={player.playing}
        speedMs={player.speedMs}
        onToggle={player.toggle}
        onBack={player.back}
        onNext={player.next}
        onReset={player.reset}
        onSpeed={player.setSpeedMs}
        note={f.note}
      />
    </div>
  );
}

// 3. TWO POINTERS / SLIDING WINDOW / KADANE VISUALIZER
function WindowKadaneVisualizer() {
  const [mode, setMode] = useState<'kadane' | 'window' | 'twoptr'>('kadane');
  const data = useMemo(
    () => (mode === 'kadane' ? [-2, 1, -3, 4, -1, 2, 1, -5, 4] : mode === 'window' ? [2, 1, 5, 1, 3, 2, 6, 1] : [1, 3, 4, 6, 8, 10, 13]),
    [mode]
  );

  const frames = useMemo(() => {
    const out: Array<{ l: number; r: number; note: string; metric: string }> = [];
    if (mode === 'kadane') {
      let cur = data[0], best = data[0], start = 0, bl = 0, br = 0;
      out.push({ l: 0, r: 0, metric: `cur=${cur} | best=${best}`, note: `Start at index 0 with ${data[0]}.` });
      for (let i = 1; i < data.length; i++) {
        if (cur + data[i] < data[i]) {
          cur = data[i];
          start = i;
          out.push({ l: start, r: i, metric: `cur=${cur} | best=${best}`, note: `Previous sum negative → reset window at index ${i} (${data[i]}).` });
        } else {
          cur += data[i];
          out.push({ l: start, r: i, metric: `cur=${cur} | best=${best}`, note: `Extend subarray to index ${i}, cur=${cur}.` });
        }
        if (cur > best) {
          best = cur;
          bl = start;
          br = i;
          out.push({ l: bl, r: br, metric: `cur=${cur} | best=${best}`, note: `New maximum subarray [${bl}..${br}] = ${best}!` });
        }
      }
      out.push({ l: bl, r: br, metric: `FINAL BEST = ${best}`, note: `Done! Maximum subarray is [${bl}..${br}] summing to ${best}.` });
    } else if (mode === 'window') {
      const k = 3;
      let sum = 0, best = 0, bl = 0;
      for (let i = 0; i < data.length; i++) {
        sum += data[i];
        if (i >= k) sum -= data[i - k];
        if (i >= k - 1) {
          const l = i - k + 1;
          if (sum > best) { best = sum; bl = l; }
          out.push({ l, r: i, metric: `windowSum=${sum} | maxSum=${best}`, note: `Window [${l}..${i}] (k=3) sum = ${sum}. Best = ${best}.` });
        }
      }
      out.push({ l: bl, r: bl + k - 1, metric: `BEST = ${best}`, note: `Max sum window of size 3 is [${bl}..${bl + 2}] = ${best}.` });
    } else {
      const target = 14;
      let l = 0, r = data.length - 1;
      while (l < r) {
        const s = data[l] + data[r];
        if (s === target) {
          out.push({ l, r, metric: `${data[l]} + ${data[r]} = ${s} == ${target}`, note: `Match found! Indices (${l}, ${r}).` });
          break;
        }
        out.push({
          l,
          r,
          metric: `${data[l]} + ${data[r]} = ${s} vs target ${target}`,
          note: s < target ? `${s} < ${target} → move left pointer right (l++)` : `${s} > ${target} → move right pointer left (r--)`,
        });
        if (s < target) l++; else r--;
      }
    }
    return out;
  }, [mode, data]);

  const player = useStepPlayer(frames.length, 650);
  const f = frames[Math.min(player.step, frames.length - 1)];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-headline text-base font-bold text-white">Linear O(n) Pointer & Window Lab</h3>
          <p className="text-[11px] text-cyan-200">{f.metric}</p>
        </div>
        <div className="flex gap-1.5">
          {([
            ['kadane', "Kadane's Max Sum"],
            ['window', 'Sliding Window (k=3)'],
            ['twoptr', 'Two Pointers (Sum=14)'],
          ] as const).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setMode(id)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                mode === id ? 'bg-white text-slate-950 border-white' : 'bg-white/5 border-white/15 text-slate-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2 py-8 rounded-xl bg-black/40 border border-white/10 px-4">
        {data.map((v, i) => {
          const inWin = mode !== 'twoptr' ? i >= f.l && i <= f.r : i === f.l || i === f.r;
          return (
            <div key={i} className="flex flex-col items-center gap-1">
              <span className="text-[10px] font-bold h-4 text-fuchsia-300">
                {i === f.l && i === f.r ? 'L/R' : i === f.l ? 'L' : i === f.r ? 'R' : ''}
              </span>
              <div
                className={`w-12 h-12 rounded-xl border-2 flex items-center justify-center font-mono font-bold text-sm transition-all ${
                  inWin
                    ? 'bg-fuchsia-500/30 border-fuchsia-400 text-white scale-105'
                    : 'bg-white/[0.04] border-white/15 text-slate-400'
                }`}
              >
                {v}
              </div>
              <span className="text-[10px] font-mono text-slate-500">[{i}]</span>
            </div>
          );
        })}
      </div>

      <PlaybackBar
        step={player.step}
        total={frames.length}
        playing={player.playing}
        speedMs={player.speedMs}
        onToggle={player.toggle}
        onBack={player.back}
        onNext={player.next}
        onReset={player.reset}
        onSpeed={player.setSpeedMs}
        note={f.note}
      />
    </div>
  );
}

// 4. LINKED LIST VISUALIZER
function LinkedListVisualizer() {
  const [nodes, setNodes] = useState<number[]>([10, 20, 30, 40, 50]);
  const [val, setVal] = useState('60');
  const [revIdx, setRevIdx] = useState<number | null>(null);
  const [note, setNote] = useState('Singly Linked List · Head → Tail');

  const addHead = () => {
    const n = Number(val);
    if (!Number.isFinite(n)) return;
    setNodes((p) => [n, ...p].slice(0, 9));
    setRevIdx(null);
    setNote(`Inserted ${n} at head in O(1).`);
  };
  const addTail = () => {
    const n = Number(val);
    if (!Number.isFinite(n)) return;
    setNodes((p) => [...p, n].slice(0, 9));
    setRevIdx(null);
    setNote(`Appended ${n} at tail in O(n) without tail pointer.`);
  };
  const reverse = () => {
    setNodes((p) => [...p].reverse());
    setRevIdx(0);
    setNote('Reversed all next pointers in-place in O(n) time, O(1) space!');
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-headline text-base font-bold text-white">Singly Linked List Playground</h3>
          <p className="text-[11px] text-cyan-200">{note}</p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <input
            value={val}
            onChange={(e) => setVal(e.target.value)}
            className="w-16 px-2 py-1 rounded-lg bg-black/50 border border-white/15 text-white font-mono text-xs"
          />
          <button type="button" onClick={addHead} className="px-2.5 py-1 rounded-lg bg-cyan-500 text-slate-950 font-bold text-xs cursor-pointer">
            + Head
          </button>
          <button type="button" onClick={addTail} className="px-2.5 py-1 rounded-lg bg-violet-500 text-white font-bold text-xs cursor-pointer">
            + Tail
          </button>
          <button type="button" onClick={reverse} className="px-2.5 py-1 rounded-lg bg-amber-400 text-slate-950 font-bold text-xs cursor-pointer">
            Reverse List
          </button>
          <button
            type="button"
            onClick={() => { setNodes((p) => p.slice(1)); setNote('Removed head node in O(1).'); }}
            className="px-2.5 py-1 rounded-lg bg-rose-500/25 border border-rose-400/50 text-rose-100 font-bold text-xs cursor-pointer"
          >
            Del Head
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-1 py-10 px-4 rounded-xl bg-black/40 border border-white/10">
        {nodes.length === 0 ? (
          <span className="text-slate-400 text-sm font-mono">HEAD → NULL</span>
        ) : (
          nodes.map((v, i) => (
            <React.Fragment key={`${v}-${i}`}>
              <div className="flex flex-col items-center">
                <span className="text-[9px] font-bold text-cyan-300 h-3.5">{i === 0 ? 'HEAD' : i === nodes.length - 1 ? 'TAIL' : ''}</span>
                <div
                  className={`flex rounded-xl overflow-hidden border-2 ${
                    revIdx === i ? 'border-amber-400' : 'border-cyan-400/60'
                  }`}
                >
                  <div className="px-3.5 py-2.5 bg-cyan-500/20 font-mono font-bold text-sm text-white">{v}</div>
                  <div className="px-2 py-2.5 bg-white/10 text-[10px] font-mono text-slate-300 flex items-center">•</div>
                </div>
              </div>
              <span className="text-cyan-300 font-bold px-1 mt-3">→</span>
            </React.Fragment>
          ))
        )}
        {nodes.length > 0 && <span className="text-xs font-mono text-slate-400 mt-3">NULL</span>}
      </div>
    </div>
  );
}

// 5. STACK / QUEUE / MONOTONIC STACK
function StackQueueVisualizer() {
  const [mode, setMode] = useState<'stack' | 'queue' | 'mono'>('stack');
  const [items, setItems] = useState<number[]>([12, 24, 36]);
  const [input, setInput] = useState('48');
  const [msg, setMsg] = useState('Push or Pop to see LIFO / FIFO order.');

  const monoTemps = [73, 74, 75, 71, 69, 72, 76, 73];
  const monoNext = useMemo(() => {
    const res = new Array(monoTemps.length).fill(0), st: number[] = [];
    for (let i = 0; i < monoTemps.length; i++) {
      while (st.length && monoTemps[i] > monoTemps[st[st.length - 1]]) {
        const j = st.pop()!;
        res[j] = i - j;
      }
      st.push(i);
    }
    return res;
  }, []);

  const push = () => {
    const n = Number(input);
    if (!Number.isFinite(n)) return;
    setItems((p) => [...p, n].slice(-8));
    setMsg(`Added ${n} (${mode === 'stack' ? 'TOP' : 'REAR'}) in O(1).`);
  };
  const pop = () => {
    if (!items.length) return setMsg('Structure is empty!');
    if (mode === 'stack') {
      const removed = items[items.length - 1];
      setItems((p) => p.slice(0, -1));
      setMsg(`Popped ${removed} from TOP (LIFO) in O(1).`);
    } else {
      const removed = items[0];
      setItems((p) => p.slice(1));
      setMsg(`Dequeued ${removed} from FRONT (FIFO) in O(1).`);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-headline text-base font-bold text-white">Stack, Queue & Monotonic Stack</h3>
          <p className="text-[11px] text-cyan-200">{mode === 'mono' ? 'Daily Temperatures solved in O(n) via monotonic decreasing stack' : msg}</p>
        </div>
        <div className="flex gap-1.5">
          {(['stack', 'queue', 'mono'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold uppercase border cursor-pointer ${
                mode === m ? 'bg-white text-slate-950 border-white' : 'bg-white/5 border-white/15 text-slate-200'
              }`}
            >
              {m === 'mono' ? 'Monotonic' : m}
            </button>
          ))}
        </div>
      </div>

      {mode === 'mono' ? (
        <div className="rounded-xl bg-black/40 border border-white/10 p-5 space-y-3">
          <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
            {monoTemps.map((t, i) => (
              <div key={i} className="rounded-xl border border-cyan-400/35 bg-cyan-500/10 p-2.5 text-center space-y-1">
                <p className="text-[10px] text-slate-400">Day {i}</p>
                <p className="font-mono font-bold text-white text-sm">{t}°</p>
                <p className="text-[10px] font-bold text-amber-300">
                  {monoNext[i] > 0 ? `+${monoNext[i]}d` : '—'}
                </p>
              </div>
            ))}
          </div>
          <p className="text-xs text-slate-300">
            Result waits array: <code className="text-emerald-300 font-mono">[{monoNext.join(', ')}]</code>
          </p>
        </div>
      ) : (
        <>
          <div className="flex items-center gap-2">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              className="w-20 px-2.5 py-1.5 rounded-lg bg-black/50 border border-white/15 text-white font-mono text-xs"
            />
            <button type="button" onClick={push} className="px-3 py-1.5 rounded-lg bg-cyan-400 text-slate-950 font-bold text-xs inline-flex items-center gap-1 cursor-pointer">
              <Plus className="w-3.5 h-3.5" /> {mode === 'stack' ? 'Push' : 'Enqueue'}
            </button>
            <button type="button" onClick={pop} className="px-3 py-1.5 rounded-lg bg-fuchsia-500 text-white font-bold text-xs inline-flex items-center gap-1 cursor-pointer">
              <Trash2 className="w-3.5 h-3.5" /> {mode === 'stack' ? 'Pop' : 'Dequeue'}
            </button>
          </div>
          <div className="min-h-[170px] rounded-xl bg-black/40 border border-white/10 p-5 flex items-center justify-center">
            {mode === 'stack' ? (
              <div className="w-40 flex flex-col-reverse gap-1.5 border-x-2 border-b-2 border-cyan-400/60 p-2 rounded-b-xl min-h-[120px]">
                {items.map((v, i) => (
                  <div
                    key={i}
                    className={`py-1.5 rounded-lg text-center font-mono font-bold text-xs ${
                      i === items.length - 1 ? 'bg-amber-400 text-slate-950' : 'bg-cyan-500/25 text-white border border-cyan-400/40'
                    }`}
                  >
                    {v} {i === items.length - 1 ? '← TOP' : ''}
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-2 border-y-2 border-cyan-400/60 px-4 py-3">
                <span className="text-[10px] font-bold text-amber-300">FRONT →</span>
                {items.map((v, i) => (
                  <div
                    key={i}
                    className={`w-12 h-12 rounded-xl flex items-center justify-center font-mono font-bold text-sm border ${
                      i === 0 ? 'bg-amber-400 text-slate-950 border-amber-200' : 'bg-cyan-500/25 text-white border-cyan-400/40'
                    }`}
                  >
                    {v}
                  </div>
                ))}
                <span className="text-[10px] font-bold text-cyan-300">← REAR</span>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

// 6. BST & MIN-HEAP VISUALIZER
interface BstNode { v: number; left: BstNode | null; right: BstNode | null; }
function insertBst(root: BstNode | null, v: number): BstNode {
  if (!root) return { v, left: null, right: null };
  if (v < root.v) return { ...root, left: insertBst(root.left, v) };
  if (v > root.v) return { ...root, right: insertBst(root.right, v) };
  return root;
}
function traverseBst(root: BstNode | null, order: 'in' | 'pre' | 'post' | 'bfs'): number[] {
  if (!root) return [];
  if (order === 'bfs') {
    const q: BstNode[] = [root], out: number[] = [];
    while (q.length) {
      const n = q.shift()!;
      out.push(n.v);
      if (n.left) q.push(n.left);
      if (n.right) q.push(n.right);
    }
    return out;
  }
  const out: number[] = [];
  const go = (n: BstNode | null) => {
    if (!n) return;
    if (order === 'pre') out.push(n.v);
    go(n.left);
    if (order === 'in') out.push(n.v);
    go(n.right);
    if (order === 'post') out.push(n.v);
  };
  go(root);
  return out;
}

function BstHeapVisualizer() {
  const [values, setValues] = useState<number[]>([50, 30, 70, 20, 40, 60, 80]);
  const [newVal, setNewVal] = useState('35');
  const [order, setOrder] = useState<'in' | 'pre' | 'post' | 'bfs'>('in');

  const root = useMemo(() => values.reduce<BstNode | null>((acc, v) => insertBst(acc, v), null), [values]);
  const seq = useMemo(() => traverseBst(root, order), [root, order]);
  const minHeap = useMemo(() => [...values].sort((a, b) => a - b), [values]);

  const coords: Array<{ v: number; x: number; y: number; px?: number; py?: number }> = [];
  const layout = (n: BstNode | null, x: number, y: number, dx: number, px?: number, py?: number) => {
    if (!n) return;
    coords.push({ v: n.v, x, y, px, py });
    layout(n.left, x - dx, y + 54, Math.max(28, dx / 1.9), x, y);
    layout(n.right, x + dx, y + 54, Math.max(28, dx / 1.9), x, y);
  };
  layout(root, 280, 28, 120);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-headline text-base font-bold text-white">BST SVG & Min-Heap View</h3>
          <p className="text-[11px] text-cyan-200">Inorder traversal of a BST is always strictly sorted.</p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <input value={newVal} onChange={(e) => setNewVal(e.target.value)} className="w-16 px-2 py-1 rounded-lg bg-black/50 border border-white/15 text-white font-mono text-xs" />
          <button
            type="button"
            onClick={() => {
              const n = Number(newVal);
              if (Number.isFinite(n) && !values.includes(n) && values.length < 13) setValues((p) => [...p, n]);
            }}
            className="px-2.5 py-1 rounded-lg bg-cyan-400 text-slate-950 font-bold text-xs cursor-pointer"
          >
            Insert
          </button>
          <button
            type="button"
            onClick={() => setValues([50, 30, 70, 20, 40, 60, 80])}
            className="px-2.5 py-1 rounded-lg bg-white/10 text-slate-200 font-bold text-xs cursor-pointer"
          >
            Reset
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-8 rounded-xl bg-black/40 border border-white/10 p-2 overflow-x-auto">
          <svg viewBox="0 0 560 220" className="w-full min-w-[420px] h-52">
            {coords.map((c, i) =>
              c.px !== undefined ? (
                <line key={`e-${i}`} x1={c.px} y1={c.py} x2={c.x} y2={c.y} stroke="#475569" strokeWidth={2} />
              ) : null
            )}
            {coords.map((c) => (
              <g key={c.v}>
                <circle cx={c.x} cy={c.y} r={17} fill="#0F172A" stroke="#22D3EE" strokeWidth={2} />
                <text x={c.x} y={c.y + 4} textAnchor="middle" fill="#F8FAFC" fontSize={12} fontWeight="bold" fontFamily="monospace">
                  {c.v}
                </text>
              </g>
            ))}
          </svg>
        </div>

        <div className="lg:col-span-4 space-y-3">
          <div className="rounded-xl bg-black/40 border border-white/10 p-3 space-y-2">
            <div className="flex gap-1">
              {(['in', 'pre', 'post', 'bfs'] as const).map((o) => (
                <button
                  key={o}
                  type="button"
                  onClick={() => setOrder(o)}
                  className={`flex-1 py-1 rounded text-[10px] font-bold uppercase cursor-pointer ${
                    order === o ? 'bg-cyan-400 text-slate-950' : 'bg-white/5 text-slate-300'
                  }`}
                >
                  {o}
                </button>
              ))}
            </div>
            <p className="text-[11px] font-mono text-emerald-300 break-words">[{seq.join(' → ')}]</p>
          </div>
          <div className="rounded-xl bg-black/40 border border-white/10 p-3 space-y-1.5">
            <p className="text-[10px] font-bold uppercase text-fuchsia-300">Min-Heap Priority Order (extract-min)</p>
            <p className="text-[11px] font-mono text-white">[{minHeap.join(', ')}]</p>
            <p className="text-[10px] text-slate-400">Top min = {minHeap[0]} (O(1) peek, O(log n) pop)</p>
          </div>
        </div>
      </div>
    </div>
  );
}

// 7. GRAPH VISUALIZER (BFS / DFS / DIJKSTRA)
const GRAPH_NODES = [
  { id: 'A', x: 70, y: 100 },
  { id: 'B', x: 195, y: 40 },
  { id: 'C', x: 195, y: 165 },
  { id: 'D', x: 340, y: 40 },
  { id: 'E', x: 340, y: 165 },
  { id: 'F', x: 470, y: 100 },
];
const GRAPH_EDGES: Array<[string, string, number]> = [
  ['A', 'B', 4],
  ['A', 'C', 2],
  ['B', 'C', 1],
  ['B', 'D', 5],
  ['C', 'E', 8],
  ['C', 'D', 3],
  ['D', 'F', 2],
  ['E', 'F', 1],
  ['D', 'E', 1],
];

function GraphVisualizer() {
  const [algo, setAlgo] = useState<'bfs' | 'dfs' | 'dijkstra'>('dijkstra');

  const adj = useMemo(() => {
    const m: Record<string, Array<{ to: string; w: number }>> = {};
    GRAPH_NODES.forEach((n) => (m[n.id] = []));
    GRAPH_EDGES.forEach(([u, v, w]) => {
      m[u].push({ to: v, w });
      m[v].push({ to: u, w });
    });
    return m;
  }, []);

  const frames = useMemo(() => {
    const out: Array<{ visited: string[]; active: string; dist: Record<string, number>; note: string }> = [];
    const dist: Record<string, number> = { A: 0, B: Infinity, C: Infinity, D: Infinity, E: Infinity, F: Infinity };
    if (algo === 'bfs') {
      const q = ['A'], seen = new Set(['A']);
      while (q.length) {
        const u = q.shift()!;
        out.push({ visited: [...seen], active: u, dist: { ...dist }, note: `BFS pop ${u}. Queue: [${q.join(', ')}]` });
        for (const e of adj[u]) {
          if (!seen.has(e.to)) {
            seen.add(e.to);
            dist[e.to] = dist[u] + 1;
            q.push(e.to);
          }
        }
      }
    } else if (algo === 'dfs') {
      const seen: string[] = [];
      const dfs = (u: string) => {
        seen.push(u);
        out.push({ visited: [...seen], active: u, dist: { ...dist }, note: `DFS visit ${u} (call stack depth explores branch deeply).` });
        for (const e of adj[u]) if (!seen.includes(e.to)) dfs(e.to);
      };
      dfs('A');
    } else {
      const visited = new Set<string>();
      const pq: Array<{ u: string; d: number }> = [{ u: 'A', d: 0 }];
      while (pq.length) {
        pq.sort((a, b) => a.d - b.d);
        const cur = pq.shift()!;
        if (visited.has(cur.u)) continue;
        visited.add(cur.u);
        out.push({
          visited: [...visited],
          active: cur.u,
          dist: { ...dist },
          note: `Dijkstra settles ${cur.u} with shortest distance ${cur.d}.`,
        });
        for (const e of adj[cur.u]) {
          if (cur.d + e.w < dist[e.to]) {
            dist[e.to] = cur.d + e.w;
            pq.push({ u: e.to, d: dist[e.to] });
          }
        }
      }
    }
    return out;
  }, [algo, adj]);

  const player = useStepPlayer(frames.length, 680);
  const f = frames[Math.min(player.step, frames.length - 1)];
  const pos = Object.fromEntries(GRAPH_NODES.map((n) => [n.id, n]));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-headline text-base font-bold text-white">Interactive Weighted Graph Lab (Start: A)</h3>
          <p className="text-[11px] text-cyan-200">
            {algo === 'dijkstra' ? 'O((V+E) log V) Shortest Path' : 'O(V+E) Traversal'}
          </p>
        </div>
        <div className="flex gap-1.5">
          {(['bfs', 'dfs', 'dijkstra'] as const).map((a) => (
            <button
              key={a}
              type="button"
              onClick={() => setAlgo(a)}
              className={`px-3 py-1 rounded-lg text-[11px] font-bold uppercase border cursor-pointer ${
                algo === a ? 'bg-white text-slate-950 border-white' : 'bg-white/5 border-white/15 text-slate-200'
              }`}
            >
              {a}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
        <div className="lg:col-span-8 rounded-xl bg-black/40 border border-white/10 p-2">
          <svg viewBox="0 0 540 205" className="w-full h-52">
            {GRAPH_EDGES.map(([u, v, w]) => (
              <g key={`${u}-${v}`}>
                <line x1={pos[u].x} y1={pos[u].y} x2={pos[v].x} y2={pos[v].y} stroke="#334155" strokeWidth={2.5} />
                <text
                  x={(pos[u].x + pos[v].x) / 2}
                  y={(pos[u].y + pos[v].y) / 2 - 5}
                  textAnchor="middle"
                  fill="#94A3B8"
                  fontSize={11}
                  fontWeight="bold"
                >
                  {algo === 'dijkstra' ? w : ''}
                </text>
              </g>
            ))}
            {GRAPH_NODES.map((n) => {
              const isAct = f.active === n.id;
              const isVis = f.visited.includes(n.id);
              return (
                <g key={n.id}>
                  <circle
                    cx={n.x}
                    cy={n.y}
                    r={22}
                    fill={isAct ? '#F59E0B' : isVis ? '#10B981' : '#0F172A'}
                    stroke={isAct ? '#FEF08A' : isVis ? '#6EE7B7' : '#22D3EE'}
                    strokeWidth={2.5}
                  />
                  <text x={n.x} y={n.y + 5} textAnchor="middle" fill={isAct || isVis ? '#020617' : '#FFFFFF'} fontWeight="bold" fontSize={14}>
                    {n.id}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        <div className="lg:col-span-4 rounded-xl bg-black/40 border border-white/10 p-3 space-y-1.5">
          <p className="text-[10px] font-bold uppercase text-cyan-300">
            {algo === 'dijkstra' ? 'Shortest Distance from A' : 'Hop Count / Visit Order'}
          </p>
          {GRAPH_NODES.map((n) => (
            <div key={n.id} className="flex items-center justify-between text-xs border-b border-white/5 pb-1">
              <span className="font-mono font-bold text-white">Node {n.id}</span>
              <span className="font-mono text-emerald-300">
                {f.dist[n.id] === Infinity ? '∞' : f.dist[n.id]}
              </span>
            </div>
          ))}
          <p className="text-[10px] text-slate-400 pt-1">Visited: {f.visited.join(' → ')}</p>
        </div>
      </div>

      <PlaybackBar
        step={player.step}
        total={frames.length}
        playing={player.playing}
        speedMs={player.speedMs}
        onToggle={player.toggle}
        onBack={player.back}
        onNext={player.next}
        onReset={player.reset}
        onSpeed={player.setSpeedMs}
        note={f.note}
      />
    </div>
  );
}

// 8. DP TABLE & TRIE VISUALIZER
function DpTrieVisualizer() {
  const [sub, setSub] = useState<'lcs' | 'trie'>('lcs');
  const [s1, setS1] = useState('ABCBD');
  const [s2, setS2] = useState('BDCB');
  const [words, setWords] = useState<string[]>(['cat', 'car', 'card', 'dog', 'dove']);
  const [newWord, setNewWord] = useState('cart');
  const [query, setQuery] = useState('car');

  const dp = useMemo(() => {
    const a = s1.toUpperCase().slice(0, 7);
    const b = s2.toUpperCase().slice(0, 7);
    const mat: number[][] = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
    for (let i = 1; i <= a.length; i++) {
      for (let j = 1; j <= b.length; j++) {
        mat[i][j] = a[i - 1] === b[j - 1] ? 1 + mat[i - 1][j - 1] : Math.max(mat[i - 1][j], mat[i][j - 1]);
      }
    }
    return { a, b, mat };
  }, [s1, s2]);

  const prefixMatches = useMemo(() => words.filter((w) => w.startsWith(query.toLowerCase().trim())), [words, query]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-headline text-base font-bold text-white">2D DP Table (LCS) & Trie Prefix Engine</h3>
          <p className="text-[11px] text-cyan-200">
            {sub === 'lcs' ? 'dp[i][j] = match ? 1 + diag : max(up, left)' : 'Autocomplete prefix lookup in O(L) time'}
          </p>
        </div>
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => setSub('lcs')}
            className={`px-3 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
              sub === 'lcs' ? 'bg-white text-slate-950 border-white' : 'bg-white/5 border-white/15 text-slate-200'
            }`}
          >
            LCS DP Grid
          </button>
          <button
            type="button"
            onClick={() => setSub('trie')}
            className={`px-3 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
              sub === 'trie' ? 'bg-white text-slate-950 border-white' : 'bg-white/5 border-white/15 text-slate-200'
            }`}
          >
            Trie Autocomplete
          </button>
        </div>
      </div>

      {sub === 'lcs' ? (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-3 text-xs">
            <label className="flex items-center gap-2 text-slate-300">
              String A
              <input value={s1} onChange={(e) => setS1(e.target.value)} className="w-28 px-2 py-1 rounded bg-black/50 border border-white/15 text-white font-mono uppercase" />
            </label>
            <label className="flex items-center gap-2 text-slate-300">
              String B
              <input value={s2} onChange={(e) => setS2(e.target.value)} className="w-28 px-2 py-1 rounded bg-black/50 border border-white/15 text-white font-mono uppercase" />
            </label>
            <span className="text-emerald-300 font-bold self-center">
              LCS Length = {dp.mat[dp.a.length][dp.b.length]}
            </span>
          </div>
          <div className="overflow-x-auto rounded-xl bg-black/40 border border-white/10 p-4">
            <table className="border-collapse mx-auto font-mono text-xs">
              <thead>
                <tr>
                  <th className="p-2 text-slate-500">∅</th>
                  <th className="p-2 text-slate-400">∅</th>
                  {dp.b.split('').map((c, j) => (
                    <th key={j} className="p-2 text-cyan-300">{c}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {dp.mat.map((row, i) => (
                  <tr key={i}>
                    <td className="p-2 font-bold text-fuchsia-300">{i === 0 ? '∅' : dp.a[i - 1]}</td>
                    {row.map((cell, j) => {
                      const matched = i > 0 && j > 0 && dp.a[i - 1] === dp.b[j - 1];
                      const isEnd = i === dp.a.length && j === dp.b.length;
                      return (
                        <td
                          key={j}
                          className={`w-10 h-10 text-center border border-white/10 ${
                            isEnd
                              ? 'bg-emerald-500 text-slate-950 font-extrabold'
                              : matched
                              ? 'bg-fuchsia-500/30 text-white font-bold'
                              : 'bg-white/[0.03] text-slate-200'
                          }`}
                        >
                          {cell}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="space-y-3 rounded-xl bg-black/40 border border-white/10 p-4">
          <div className="flex flex-wrap gap-2 text-xs">
            <input
              value={newWord}
              onChange={(e) => setNewWord(e.target.value)}
              placeholder="Insert word"
              className="px-3 py-1.5 rounded-lg bg-black/50 border border-white/15 text-white font-mono"
            />
            <button
              type="button"
              onClick={() => {
                const w = newWord.toLowerCase().replace(/[^a-z]/g, '');
                if (w && !words.includes(w)) setWords((p) => [...p, w]);
                setNewWord('');
              }}
              className="px-3 py-1.5 rounded-lg bg-cyan-400 text-slate-950 font-bold cursor-pointer"
            >
              Insert into Trie
            </button>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search prefix..."
              className="px-3 py-1.5 rounded-lg bg-black/50 border border-amber-400/40 text-amber-200 font-mono"
            />
          </div>
          <div className="space-y-1.5 text-xs">
            <p className="text-slate-400">Stored words ({words.length}):</p>
            <div className="flex flex-wrap gap-1.5">
              {words.map((w) => {
                const hit = prefixMatches.includes(w);
                return (
                  <span
                    key={w}
                    className={`px-2.5 py-1 rounded-lg font-mono border ${
                      hit
                        ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200 font-bold'
                        : 'bg-white/[0.04] border-white/10 text-slate-400'
                    }`}
                  >
                    {hit && query ? (
                      <>
                        <strong className="text-amber-300">{w.slice(0, query.length)}</strong>
                        {w.slice(query.length)}
                      </>
                    ) : (
                      w
                    )}
                  </span>
                );
              })}
            </div>
            <p className="text-[11px] text-emerald-300 pt-1">
              Prefix matches for "{query}": {prefixMatches.length}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
