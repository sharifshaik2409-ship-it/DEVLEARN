import type { Express, Request, Response } from 'express';
import { PDFDocument, PDFName, PDFString, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import { DSA_22_TOPICS, DSA_600_BANK, DSA_PDF_CATALOG, type Dsa600Question, type DsaPdfDocMeta } from './dsa600Bank';

interface CachedPdf {
  buf: Buffer;
  pages: number;
  generatedAt: string;
}

interface PatternHandbookEntry {
  number: number;
  name: string;
  trigger: string;
  complexity: string;
  keyIdea: string;
  classicProblems: string;
}

const PATTERNS_HANDBOOK: PatternHandbookEntry[] = [
  { number: 1, name: 'Two Pointers (Opposite / Same Direction)', trigger: 'Sorted array pairs, triplets, palindromes, in-place partitioning', complexity: 'O(n) time | O(1) space', keyIdea: 'Move pointers monotonically to prune invalid pairs without nested loops.', classicProblems: 'Two Sum II, 3Sum, Container With Most Water, Trapping Rain Water' },
  { number: 2, name: 'Fast & Slow Pointers (Floyd Cycle)', trigger: 'Linked list cycles, middle node, duplicate detection', complexity: 'O(n) time | O(1) space', keyIdea: 'Advance fast by 2 and slow by 1; meeting proves a cycle.', classicProblems: 'Linked List Cycle I & II, Middle of List, Happy Number' },
  { number: 3, name: 'Sliding Window (Fixed Size)', trigger: 'Contiguous subarray/substring of exact length k', complexity: 'O(n) time | O(1)-O(k) space', keyIdea: 'Add incoming right element, remove outgoing left element in O(1).', classicProblems: 'Max Average Subarray, Permutation in String, Diet Plan Performance' },
  { number: 4, name: 'Sliding Window (Variable Size)', trigger: 'Longest/shortest contiguous window satisfying constraint', complexity: 'O(n) time | O(k) space', keyIdea: 'Expand right to satisfy constraint, shrink left while optimizing.', classicProblems: 'Minimum Window Substring, Longest Repeating Char Replacement, Fruit Into Baskets' },
  { number: 5, name: 'Prefix Sum & Difference Array', trigger: 'Repeated range sum queries or batch range updates', complexity: 'O(n) build | O(1) query', keyIdea: 'Store cumulative sums; sum(l..r) = pref[r+1] - pref[l].', classicProblems: 'Subarray Sum Equals K, Range Sum Query 2D, Corporate Flight Bookings' },
  { number: 6, name: 'Hash Map / Frequency Counting', trigger: 'O(1) complement lookup, grouping, anagrams', complexity: 'O(n) time | O(n) space', keyIdea: 'Trade linear memory for instant membership or count checks.', classicProblems: 'Two Sum, Group Anagrams, Longest Consecutive Sequence' },
  { number: 7, name: 'Monotonic Stack', trigger: 'Next greater/smaller element, span, histogram area', complexity: 'O(n) time | O(n) space', keyIdea: 'Keep stack strictly increasing or decreasing; pop resolves waiting indices.', classicProblems: 'Daily Temperatures, Largest Rectangle in Histogram, Asteroid Collision' },
  { number: 8, name: 'Monotonic Deque', trigger: 'Sliding window max/min or bounded-jump DP', complexity: 'O(n) time | O(k) space', keyIdea: 'Maintain candidates in sorted order and evict out-of-window fronts.', classicProblems: 'Sliding Window Maximum, Shortest Subarray Sum >= K, Jump Game VI' },
  { number: 9, name: 'Binary Search (Sorted & Bounds)', trigger: 'Sorted array lookup, lower/upper bound, rotated arrays', complexity: 'O(log n) time | O(1) space', keyIdea: 'Discard half of the search space using a monotonic predicate.', classicProblems: 'Search in Rotated Sorted Array, First & Last Position, Find Peak Element' },
  { number: 10, name: 'Binary Search on Answer', trigger: 'Minimize maximum / maximize minimum feasible value', complexity: 'O(n log M) time | O(1) space', keyIdea: 'Binary search over the answer domain with an O(n) greedy feasibility check.', classicProblems: 'Koko Eating Bananas, Ship Packages, Aggressive Cows, Split Array Largest Sum' },
  { number: 11, name: 'Cyclic Sort', trigger: 'Numbers in range [1..n] or [0..n], missing/duplicate', complexity: 'O(n) time | O(1) space', keyIdea: 'Place each value v directly at index v - 1 via in-place swaps.', classicProblems: 'Missing Number, First Missing Positive, Find All Disappeared' },
  { number: 12, name: 'Merge Intervals', trigger: 'Overlapping ranges, scheduling, calendar conflicts', complexity: 'O(n log n) time | O(n) space', keyIdea: 'Sort by start time, merge when next.start <= current.end.', classicProblems: 'Merge Intervals, Insert Interval, Non-overlapping Intervals' },
  { number: 13, name: 'In-Place Linked List Reversal', trigger: 'Reverse whole list, sublist, or k-groups without extra memory', complexity: 'O(n) time | O(1) space', keyIdea: 'Track prev, curr, next pointers while rewiring links sequentially.', classicProblems: 'Reverse Linked List I & II, Reverse Nodes in k-Group, Reorder List' },
  { number: 14, name: 'Kadane\'s Algorithm', trigger: 'Maximum/minimum contiguous subarray sum or product', complexity: 'O(n) time | O(1) space', keyIdea: 'Extend running subarray or restart fresh at current index.', classicProblems: 'Maximum Subarray, Max Circular Subarray, Maximum Product Subarray' },
  { number: 15, name: 'Dutch National Flag (3-Way Partition)', trigger: 'In-place partition into 3 buckets around a pivot', complexity: 'O(n) time | O(1) space', keyIdea: 'Maintain low, mid, high pointers partitioning <, ==, > regions.', classicProblems: 'Sort Colors, Wiggle Sort, Quick Sort 3-Way' },
  { number: 16, name: 'Boyer-Moore Majority Voting', trigger: 'Element occurring > n/2 or > n/3 times in O(1) space', complexity: 'O(n) time | O(1) space', keyIdea: 'Cancel differing element pairs; survivors are candidates to verify.', classicProblems: 'Majority Element I & II' },
  { number: 17, name: 'Tree DFS (Pre / In / Postorder)', trigger: 'Depth, diameter, path sums, structural validation', complexity: 'O(n) time | O(h) space', keyIdea: 'Propagate constraints down or aggregate subtree metrics upward.', classicProblems: 'Diameter of BT, Max Path Sum, Validate BST, LCA' },
  { number: 18, name: 'Tree BFS (Level Order)', trigger: 'Level-by-level traversal, views, min depth, zigzag', complexity: 'O(n) time | O(w) space', keyIdea: 'Process queue snapshots sized by current level length.', classicProblems: 'Level Order, Right Side View, Zigzag Traversal, Max Width' },
  { number: 19, name: 'Backtracking (Subsets / Permutations)', trigger: 'Enumerate all valid combinations, boards, partitions', complexity: 'O(2^n) or O(n!)', keyIdea: 'Choose -> Recurse -> Undo state mutation; prune invalid branches early.', classicProblems: 'Subsets, Permutations, Combination Sum, N-Queens, Sudoku Solver' },
  { number: 20, name: 'Top K Elements (Heap)', trigger: 'Largest/smallest/closest k items in stream or array', complexity: 'O(n log k) time | O(k) space', keyIdea: 'Use min-heap of size k for top-k largest (max-heap for smallest).', classicProblems: 'Kth Largest, Top K Frequent, K Closest Points' },
  { number: 21, name: 'Two Heaps (Streaming Median)', trigger: 'Dynamic median or balanced split over streaming data', complexity: 'O(log n) push | O(1) peek', keyIdea: 'Balance lower half in max-heap and upper half in min-heap.', classicProblems: 'Find Median from Data Stream, Sliding Window Median, IPO' },
  { number: 22, name: 'K-Way Merge', trigger: 'Combine k sorted arrays, lists, or matrix rows', complexity: 'O(N log k) time | O(k) space', keyIdea: 'Min-heap stores frontier head of each sorted stream.', classicProblems: 'Merge k Sorted Lists, Smallest Range Covering K Lists' },
  { number: 23, name: 'Greedy Choice & Activity Selection', trigger: 'Local optimal choice yields global optimum', complexity: 'O(n log n) time | O(1) space', keyIdea: 'Sort by finish time, ratio, or value and commit greedily.', classicProblems: 'Activity Selection, Jump Game, Gas Station, Huffman Coding' },
  { number: 24, name: 'Graph BFS & Multi-Source BFS', trigger: 'Unweighted shortest path, grid infection, level spread', complexity: 'O(V + E) time | O(V) space', keyIdea: 'Queue expands wave-by-wave; first visit guarantees shortest path.', classicProblems: 'Rotting Oranges, Word Ladder, Shortest Path in Binary Matrix' },
  { number: 25, name: 'Graph DFS & Connected Components', trigger: 'Islands, reachability, cycle detection, bipartiteness', complexity: 'O(V + E) time | O(V) space', keyIdea: 'Track visited / recursion-stack states across nodes.', classicProblems: 'Number of Islands, Clone Graph, Detect Cycle, Surrounded Regions' },
  { number: 26, name: 'Topological Sort (Kahn BFS / DFS)', trigger: 'Task ordering with directed dependencies (DAG)', complexity: 'O(V + E) time | O(V) space', keyIdea: 'Repeatedly peel zero-indegree nodes; leftover count implies cycle.', classicProblems: 'Course Schedule I & II, Alien Dictionary, Min Height Trees' },
  { number: 27, name: 'Shortest Path (Dijkstra / Bellman-Ford)', trigger: 'Weighted graph minimum cost from source', complexity: 'O((V+E) log V) / O(VE)', keyIdea: 'Dijkstra uses min-heap for non-negative edges; Bellman-Ford handles negatives.', classicProblems: 'Network Delay Time, Cheapest Flights K Stops, Path With Min Effort' },
  { number: 28, name: 'Minimum Spanning Tree (Prim / Kruskal)', trigger: 'Connect all vertices with minimum total edge weight', complexity: 'O(E log E) time', keyIdea: 'Sort edges + DSU (Kruskal) or grow tree via min-heap (Prim).', classicProblems: 'Min Cost to Connect All Points' },
  { number: 29, name: 'Disjoint Set Union (Union-Find)', trigger: 'Dynamic connectivity, grouping, cycle detection', complexity: 'O(alpha(n)) amortized', keyIdea: 'Combine path compression with union by rank/size.', classicProblems: 'Redundant Connection, Accounts Merge, Regions Cut By Slashes' },
  { number: 30, name: 'Trie (Prefix Tree)', trigger: 'Autocomplete, dictionary prefix checks, max XOR', complexity: 'O(L) per operation', keyIdea: 'Share character or bit prefixes along root-to-node edges.', classicProblems: 'Implement Trie, Word Search II, Maximum XOR Pair' },
  { number: 31, name: '0/1 & Unbounded Knapsack DP', trigger: 'Subset sum, item choice under capacity constraint', complexity: 'O(n * W) time | O(W) space', keyIdea: 'Iterate capacity backward (0/1) or forward (unbounded) in 1D DP.', classicProblems: '0/1 Knapsack, Coin Change, Partition Equal Subset Sum, Target Sum' },
  { number: 32, name: 'LCS / Edit Distance (2D String DP)', trigger: 'Compare, align, or transform two strings/arrays', complexity: 'O(n * m) time | O(m) space', keyIdea: 'Transition dp[i][j] on character match vs insert/delete/replace.', classicProblems: 'LCS, Edit Distance, Distinct Subsequences, Interleaving String' },
  { number: 33, name: 'LIS & Patience Sorting', trigger: 'Longest increasing chain, Russian dolls, stacking', complexity: 'O(n^2) or O(n log n)', keyIdea: 'Maintain minimal tail values array updated via binary search.', classicProblems: 'Longest Increasing Subsequence, Number of LIS' },
  { number: 34, name: 'Interval & Grid DP', trigger: 'Split ranges, matrix paths, optimal parenthesization', complexity: 'O(n^2)-O(n^3) time', keyIdea: 'Compute shorter intervals / top-left cells before larger dependencies.', classicProblems: 'Burst Balloons, Matrix Chain Multiplication, Unique Paths, Cherry Pickup' },
  { number: 35, name: 'Bit Manipulation & XOR Masks', trigger: 'Parity, unique elements, subsets, fast powers', complexity: 'O(1)-O(n) time | O(1) space', keyIdea: 'Use x ^ x = 0, x & (x-1) to clear lowest set bit, bitmasks for states.', classicProblems: 'Single Number I-III, Counting Bits, Reverse Bits, Gray Code' },
];

const pdfCache = new Map<string, CachedPdf>();

// Standard Helvetica fonts in pdf-lib only encode WinAnsi characters.
// Sanitize Unicode math symbols and smart quotes so PDF generation never throws.
function safePdfText(input: string): string {
  return String(input || '')
    .replace(/[\u2192\u27F6]/g, '->')
    .replace(/\u2190/g, '<-')
    .replace(/\u2194/g, '<->')
    .replace(/[\u2212\u2013\u2014]/g, '-')
    .replace(/\u00B2/g, '^2')
    .replace(/\u00B3/g, '^3')
    .replace(/[\u00B7\u2022]/g, '-')
    .replace(/\u03B1/g, 'alpha')
    .replace(/\u03B2/g, 'beta')
    .replace(/\u03B3/g, 'gamma')
    .replace(/\u03B8/g, 'theta')
    .replace(/\u03BB/g, 'lambda')
    .replace(/\u03C0/g, 'pi')
    .replace(/\u03A9/g, 'Omega')
    .replace(/\u03A3/g, 'Sigma')
    .replace(/\u2264/g, '<=')
    .replace(/\u2265/g, '>=')
    .replace(/\u2260/g, '!=')
    .replace(/\u2248/g, '~')
    .replace(/\u00D7/g, 'x')
    .replace(/\u00F7/g, '/')
    .replace(/\u221A/g, 'sqrt')
    .replace(/\u221E/g, 'inf')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2026/g, '...')
    .replace(/[^\x20-\x7E]/g, ' ');
}

function wrapText(text: string, font: PDFFont, fontSize: number, maxWidth: number): string[] {
  const clean = safePdfText(text).replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  const words = clean.split(' ');
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (font.widthOfTextAtSize(candidate, fontSize) <= maxWidth) {
      line = candidate;
    } else {
      if (line) lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function addUriAnnotation(page: PDFPage, doc: PDFDocument, x: number, y: number, w: number, h: number, uri: string) {
  const linkAnnot = doc.context.obj({
    Type: 'Annot',
    Subtype: 'Link',
    Rect: [x, y, x + w, y + h],
    Border: [0, 0, 0],
    A: {
      Type: 'Action',
      S: 'URI',
      URI: PDFString.of(uri),
    },
  });
  const ref = doc.context.register(linkAnnot);
  const existing = page.node.lookup(PDFName.of('Annots'));
  if (existing && 'push' in existing && typeof existing.push === 'function') {
    (existing as { push: (v: unknown) => void }).push(ref);
  } else {
    page.node.set(PDFName.of('Annots'), doc.context.obj([ref]));
  }
}

export function getQuestionsForDoc(meta: DsaPdfDocMeta): Dsa600Question[] {
  if (meta.kind === 'master') return DSA_600_BANK;
  if (meta.kind === 'handbook') return [];
  const set = new Set(meta.topics);
  return DSA_600_BANK.filter((q) => set.has(q.topic));
}

async function generatePdfBytes(meta: DsaPdfDocMeta): Promise<CachedPdf> {
  const cached = pdfCache.get(meta.id);
  if (cached) return cached;

  const doc = await PDFDocument.create();
  doc.setTitle(safePdfText(`DEVLEARN - ${meta.title}`));
  doc.setAuthor('DEVLEARN');
  doc.setSubject(safePdfText(meta.subtitle));
  doc.setKeywords(['DSA', 'Algorithms', 'Interview Preparation', 'DEVLEARN']);

  const fontRegular = await doc.embedFont(StandardFonts.Helvetica);
  const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);

  const PAGE_W = 595.28; // A4 portrait
  const PAGE_H = 841.89;
  const MARGIN = 44;
  const CONTENT_W = PAGE_W - MARGIN * 2;

  const colors = {
    navy: rgb(0.06, 0.04, 0.16),
    purple: rgb(0.42, 0.2, 0.88),
    cyan: rgb(0.04, 0.55, 0.72),
    ink: rgb(0.11, 0.13, 0.2),
    muted: rgb(0.38, 0.42, 0.52),
    border: rgb(0.84, 0.86, 0.92),
    cardBg: rgb(0.96, 0.97, 0.99),
    easy: rgb(0.06, 0.55, 0.34),
    medium: rgb(0.75, 0.45, 0.04),
    hard: rgb(0.78, 0.15, 0.27),
  };

  // --- Cover Page ---
  const cover = doc.addPage([PAGE_W, PAGE_H]);
  cover.drawRectangle({ x: 0, y: 0, width: PAGE_W, height: PAGE_H, color: colors.navy });
  cover.drawRectangle({ x: 0, y: PAGE_H - 12, width: PAGE_W, height: 12, color: colors.purple });
  cover.drawRectangle({ x: MARGIN, y: PAGE_H - 165, width: 140, height: 24, color: colors.cyan });
  cover.drawText('DEVLEARN DSA LIBRARY', {
    x: MARGIN + 10,
    y: PAGE_H - 157,
    size: 10,
    font: fontBold,
    color: rgb(1, 1, 1),
  });

  const coverTitleLines = wrapText(meta.title, fontBold, 28, CONTENT_W);
  let cy = PAGE_H - 220;
  for (const ln of coverTitleLines) {
    cover.drawText(ln, { x: MARGIN, y: cy, size: 28, font: fontBold, color: rgb(1, 1, 1) });
    cy -= 36;
  }

  cover.drawText(safePdfText(meta.subtitle), {
    x: MARGIN,
    y: cy - 10,
    size: 13,
    font: fontRegular,
    color: rgb(0.78, 0.82, 0.96),
  });

  // Summary box on cover
  cover.drawRectangle({
    x: MARGIN,
    y: 250,
    width: CONTENT_W,
    height: 150,
    color: rgb(0.11, 0.08, 0.26),
    borderColor: colors.purple,
    borderWidth: 1.5,
  });

  const questions = getQuestionsForDoc(meta);
  const easyCount = questions.filter((q) => q.difficulty === 'Easy').length;
  const medCount = questions.filter((q) => q.difficulty === 'Medium').length;
  const hardCount = questions.filter((q) => q.difficulty === 'Hard').length;

  cover.drawText('COLLECTION SNAPSHOT', {
    x: MARGIN + 20,
    y: 372,
    size: 10,
    font: fontBold,
    color: rgb(0.45, 0.85, 1),
  });

  if (meta.kind === 'handbook') {
    cover.drawText(`Total Core Patterns: ${PATTERNS_HANDBOOK.length}`, { x: MARGIN + 20, y: 342, size: 13, font: fontBold, color: rgb(1, 1, 1) });
    cover.drawText('Covers triggers, time/space bounds, core intuition & classic problems.', { x: MARGIN + 20, y: 316, size: 11, font: fontRegular, color: rgb(0.84, 0.86, 0.95) });
    cover.drawText('Mapped to the DEVLEARN 600-Question DSA Interview Bank (22 Topics).', { x: MARGIN + 20, y: 294, size: 11, font: fontRegular, color: rgb(0.84, 0.86, 0.95) });
  } else {
    cover.drawText(`Total Questions: ${questions.length}`, { x: MARGIN + 20, y: 342, size: 14, font: fontBold, color: rgb(1, 1, 1) });
    cover.drawText(`Difficulty Mix:  Easy ${easyCount}  |  Medium ${medCount}  |  Hard ${hardCount}`, {
      x: MARGIN + 20,
      y: 314,
      size: 12,
      font: fontRegular,
      color: rgb(0.86, 0.89, 0.98),
    });
    cover.drawText(`Topics Covered: ${meta.topics.length} ${meta.topics.length === 1 ? 'topic' : 'topics'}`, {
      x: MARGIN + 20,
      y: 288,
      size: 11,
      font: fontRegular,
      color: rgb(0.75, 0.8, 0.92),
    });
    cover.drawText('Includes clickable problem search links and optimal Big-O bounds.', {
      x: MARGIN + 20,
      y: 266,
      size: 10,
      font: fontRegular,
      color: rgb(0.68, 0.72, 0.85),
    });
  }

  cover.drawText(`Generated: ${new Date().toISOString().slice(0, 10)}  |  DEVLEARN Career Preparation Platform`, {
    x: MARGIN,
    y: 52,
    size: 9,
    font: fontRegular,
    color: rgb(0.64, 0.68, 0.82),
  });

  if (meta.kind === 'handbook') {
    let page = doc.addPage([PAGE_W, PAGE_H]);
    let y = PAGE_H - MARGIN;
    page.drawText('Table of Contents - 35 Core DSA Patterns', {
      x: MARGIN,
      y: y - 16,
      size: 16,
      font: fontBold,
      color: colors.navy,
    });
    y -= 36;
    page.drawLine({ start: { x: MARGIN, y }, end: { x: PAGE_W - MARGIN, y }, thickness: 1, color: colors.purple });
    y -= 20;

    for (const entry of PATTERNS_HANDBOOK) {
      if (y < 105) {
        page = doc.addPage([PAGE_W, PAGE_H]);
        y = PAGE_H - MARGIN;
      }
      page.drawRectangle({
        x: MARGIN,
        y: y - 78,
        width: CONTENT_W,
        height: 76,
        color: colors.cardBg,
        borderColor: colors.border,
        borderWidth: 0.75,
      });
      page.drawText(safePdfText(`${String(entry.number).padStart(2, '0')}. ${entry.name}`), {
        x: MARGIN + 10,
        y: y - 16,
        size: 10.5,
        font: fontBold,
        color: colors.purple,
      });
      page.drawText(safePdfText(entry.complexity), {
        x: PAGE_W - MARGIN - 150,
        y: y - 16,
        size: 8.5,
        font: fontBold,
        color: colors.cyan,
      });
      const triggerLines = wrapText(`When to use: ${entry.trigger}`, fontRegular, 8.5, CONTENT_W - 20);
      page.drawText(triggerLines[0] || '', { x: MARGIN + 10, y: y - 32, size: 8.5, font: fontRegular, color: colors.ink });
      const ideaLines = wrapText(`Key idea: ${entry.keyIdea}`, fontRegular, 8.5, CONTENT_W - 20);
      page.drawText(ideaLines[0] || '', { x: MARGIN + 10, y: y - 47, size: 8.5, font: fontRegular, color: colors.muted });
      const probLines = wrapText(`Problems: ${entry.classicProblems}`, fontRegular, 8, CONTENT_W - 20);
      page.drawText(probLines[0] || '', { x: MARGIN + 10, y: y - 62, size: 8, font: fontBold, color: colors.ink });
      y -= 86;
    }
  } else {
    // Group questions by topic in canonical order
    const grouped = new Map<string, Dsa600Question[]>();
    for (const q of questions) {
      const list = grouped.get(q.topic) || [];
      list.push(q);
      grouped.set(q.topic, list);
    }

    // Reserve Table of Contents page(s)
    const topicNames = Array.from(grouped.keys());
    const tocPage = doc.addPage([PAGE_W, PAGE_H]);
    tocPage.drawText('Table of Contents', {
      x: MARGIN,
      y: PAGE_H - MARGIN - 14,
      size: 17,
      font: fontBold,
      color: colors.navy,
    });
    tocPage.drawLine({
      start: { x: MARGIN, y: PAGE_H - MARGIN - 24 },
      end: { x: PAGE_W - MARGIN, y: PAGE_H - MARGIN - 24 },
      thickness: 1.2,
      color: colors.purple,
    });

    const topicStartPage = new Map<string, number>();

    let page = doc.addPage([PAGE_W, PAGE_H]);
    let y = PAGE_H - MARGIN;

    const ensureSpace = (needed: number) => {
      if (y - needed < 56) {
        page = doc.addPage([PAGE_W, PAGE_H]);
        y = PAGE_H - MARGIN;
      }
    };

    for (const topic of topicNames) {
      const items = grouped.get(topic) || [];
      ensureSpace(92);
      topicStartPage.set(topic, doc.getPageCount());

      // Topic Banner
      page.drawRectangle({
        x: MARGIN,
        y: y - 26,
        width: CONTENT_W,
        height: 26,
        color: colors.navy,
      });
      page.drawText(safePdfText(`${topic} (${items.length} questions)`), {
        x: MARGIN + 10,
        y: y - 17,
        size: 11,
        font: fontBold,
        color: rgb(1, 1, 1),
      });
      y -= 36;

      for (const q of items) {
        const descLines = wrapText(q.description, fontRegular, 8, CONTENT_W - 22);
        const cardH = 44 + Math.max(1, descLines.length) * 10;
        ensureSpace(cardH + 8);

        page.drawRectangle({
          x: MARGIN,
          y: y - cardH,
          width: CONTENT_W,
          height: cardH,
          color: colors.cardBg,
          borderColor: colors.border,
          borderWidth: 0.6,
        });

        const diffColor = q.difficulty === 'Easy' ? colors.easy : q.difficulty === 'Medium' ? colors.medium : colors.hard;
        // Difficulty accent bar
        page.drawRectangle({
          x: MARGIN,
          y: y - cardH,
          width: 3.5,
          height: cardH,
          color: diffColor,
        });

        const heading = safePdfText(`#${q.number}  ${q.title}`);
        page.drawText(heading.slice(0, 74), {
          x: MARGIN + 10,
          y: y - 14,
          size: 9.5,
          font: fontBold,
          color: colors.ink,
        });

        page.drawText(q.difficulty.toUpperCase(), {
          x: PAGE_W - MARGIN - 54,
          y: y - 14,
          size: 7.5,
          font: fontBold,
          color: diffColor,
        });

        let dy = y - 27;
        for (const dl of descLines) {
          page.drawText(dl, {
            x: MARGIN + 10,
            y: dy,
            size: 8,
            font: fontRegular,
            color: colors.muted,
          });
          dy -= 10;
        }

        const metaLine = safePdfText(`Pattern: ${q.pattern}  |  Time: ${q.timeComplexity}  |  Space: ${q.spaceComplexity}`);
        page.drawText(metaLine.slice(0, 78), {
          x: MARGIN + 10,
          y: y - cardH + 7,
          size: 7.5,
          font: fontBold,
          color: colors.purple,
        });

        if (q.practiceUrl) {
          const linkText = 'Practice Search ->';
          const lx = PAGE_W - MARGIN - 86;
          const ly = y - cardH + 7;
          page.drawText(linkText, {
            x: lx,
            y: ly,
            size: 7.5,
            font: fontBold,
            color: colors.cyan,
          });
          addUriAnnotation(page, doc, lx - 2, ly - 2, 82, 12, q.practiceUrl);
        }

        y -= cardH + 6;
      }

      y -= 10;
    }

    // Fill Table of Contents now that real page numbers are known
    let ty = PAGE_H - MARGIN - 44;
    const rowH = topicNames.length > 16 ? 24 : 30;
    for (let idx = 0; idx < topicNames.length; idx++) {
      const t = topicNames[idx];
      const count = (grouped.get(t) || []).length;
      const startPage = topicStartPage.get(t) || 3;
      if (ty < 64) break;
      if (idx % 2 === 0) {
        tocPage.drawRectangle({ x: MARGIN, y: ty - 6, width: CONTENT_W, height: rowH - 2, color: colors.cardBg });
      }
      tocPage.drawText(safePdfText(`${idx + 1}. ${t}`), {
        x: MARGIN + 10,
        y: ty + 3,
        size: 10,
        font: fontBold,
        color: colors.ink,
      });
      tocPage.drawText(`${count} Qs`, {
        x: PAGE_W - MARGIN - 110,
        y: ty + 3,
        size: 9.5,
        font: fontRegular,
        color: colors.muted,
      });
      tocPage.drawText(`Page ${startPage}`, {
        x: PAGE_W - MARGIN - 54,
        y: ty + 3,
        size: 9.5,
        font: fontBold,
        color: colors.purple,
      });
      ty -= rowH;
    }
  }

  // Stamp consistent footers on all pages except cover
  const allPages = doc.getPages();
  const totalPages = allPages.length;
  for (let i = 1; i < totalPages; i++) {
    const p = allPages[i];
    p.drawLine({
      start: { x: MARGIN, y: 38 },
      end: { x: PAGE_W - MARGIN, y: 38 },
      thickness: 0.6,
      color: colors.border,
    });
    p.drawText(safePdfText(`DEVLEARN DSA 600 Library  -  ${meta.filename}`), {
      x: MARGIN,
      y: 25,
      size: 7.5,
      font: fontRegular,
      color: colors.muted,
    });
    p.drawText(`Page ${i + 1} of ${totalPages}`, {
      x: PAGE_W - MARGIN - 62,
      y: 25,
      size: 7.5,
      font: fontBold,
      color: colors.muted,
    });
  }

  const bytes = await doc.save();
  const entry: CachedPdf = {
    buf: Buffer.from(bytes),
    pages: totalPages,
    generatedAt: new Date().toISOString(),
  };
  pdfCache.set(meta.id, entry);
  return entry;
}

export function registerDsaPdfRoutes(app: Express) {
  app.get('/api/dsa/pdfs', (_req: Request, res: Response) => {
    const docs = DSA_PDF_CATALOG.map((meta) => {
      const cached = pdfCache.get(meta.id);
      const exactCount = meta.kind === 'handbook' ? PATTERNS_HANDBOOK.length : getQuestionsForDoc(meta).length;
      return {
        ...meta,
        questionCount: exactCount,
        cached: Boolean(cached),
        sizeBytes: cached?.buf.length ?? null,
        pages: cached?.pages ?? null,
        previewUrl: `/api/dsa/pdfs/${encodeURIComponent(meta.id)}/preview`,
        downloadUrl: `/api/dsa/pdfs/${encodeURIComponent(meta.id)}/download`,
        questionsUrl: `/api/dsa/pdfs/${encodeURIComponent(meta.id)}/questions`,
      };
    });

    const difficultyTotals = {
      Easy: DSA_600_BANK.filter((q) => q.difficulty === 'Easy').length,
      Medium: DSA_600_BANK.filter((q) => q.difficulty === 'Medium').length,
      Hard: DSA_600_BANK.filter((q) => q.difficulty === 'Hard').length,
    };

    return res.json({
      ok: true,
      totalQuestions: DSA_600_BANK.length,
      totalTopics: DSA_22_TOPICS.length,
      totalPdfs: docs.length,
      difficultyTotals,
      topics: DSA_22_TOPICS.map((t) => ({ topic: t.topic, count: t.count })),
      docs,
    });
  });

  app.get('/api/dsa/pdfs/:docId/questions', (req: Request, res: Response) => {
    const meta = DSA_PDF_CATALOG.find((d) => d.id === req.params.docId);
    if (!meta) return res.status(404).json({ error: 'PDF document not found.' });

    if (meta.kind === 'handbook') {
      return res.json({
        ok: true,
        doc: meta,
        kind: 'handbook',
        patterns: PATTERNS_HANDBOOK,
      });
    }

    const q = String(req.query.q || '').trim().toLowerCase();
    const topic = String(req.query.topic || '').trim();
    const difficulty = String(req.query.difficulty || '').trim();

    let items = getQuestionsForDoc(meta);
    if (topic && topic !== 'All') items = items.filter((item) => item.topic === topic);
    if (difficulty && difficulty !== 'All') items = items.filter((item) => item.difficulty === difficulty);
    if (q) {
      items = items.filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          item.topic.toLowerCase().includes(q) ||
          item.pattern.toLowerCase().includes(q) ||
          item.subtopic.toLowerCase().includes(q)
      );
    }

    return res.json({
      ok: true,
      doc: meta,
      kind: meta.kind,
      total: items.length,
      questions: items,
    });
  });

  app.get('/api/dsa/pdfs/:docId/preview', async (req: Request, res: Response) => {
    const meta = DSA_PDF_CATALOG.find((d) => d.id === req.params.docId);
    if (!meta) return res.status(404).json({ error: 'PDF document not found.' });
    try {
      const pdf = await generatePdfBytes(meta);
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `inline; filename="${meta.filename}"`);
      res.setHeader('Content-Length', String(pdf.buf.length));
      res.setHeader('Cache-Control', 'public, max-age=3600');
      return res.status(200).send(pdf.buf);
    } catch (err) {
      console.error('[DSA PDF Preview Error]', err);
      return res.status(500).json({ error: 'Failed to generate PDF preview.' });
    }
  });

  app.get('/api/dsa/pdfs/:docId/download', async (req: Request, res: Response) => {
    const meta = DSA_PDF_CATALOG.find((d) => d.id === req.params.docId);
    if (!meta) return res.status(404).json({ error: 'PDF document not found.' });
    try {
      const pdf = await generatePdfBytes(meta);
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${meta.filename}"`);
      res.setHeader('Content-Length', String(pdf.buf.length));
      res.setHeader('Cache-Control', 'public, max-age=3600');
      return res.status(200).send(pdf.buf);
    } catch (err) {
      console.error('[DSA PDF Download Error]', err);
      return res.status(500).json({ error: 'Failed to generate PDF download.' });
    }
  });
}
