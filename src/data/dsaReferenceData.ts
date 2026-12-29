export interface DsaPatternGuide {
  id: string;
  name: string;
  whenToUse: string;
  signals: string[];
  timeComplexity: string;
  spaceComplexity: string;
  templateJs: string;
  templatePy: string;
  classicProblems: string[];
  pitfall: string;
}

export const DSA_PATTERNS: DsaPatternGuide[] = [
  {
    id: 'sliding-window',
    name: 'Sliding Window',
    whenToUse: 'Contiguous subarray or substring problems optimizing length, sum, or character frequency.',
    signals: ['contiguous', 'substring', 'subarray of size k', 'longest/shortest with condition'],
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(1) or O(k)',
    templateJs: `let l = 0, best = 0;\nfor (let r = 0; r < arr.length; r++) {\n  // expand window with arr[r]\n  while (/* window invalid */) {\n    // remove arr[l++]\n  }\n  best = Math.max(best, r - l + 1);\n}`,
    templatePy: `l = best = 0\nfor r, x in enumerate(arr):\n    # add x to window\n    while invalid():\n        # remove arr[l]\n        l += 1\n    best = max(best, r - l + 1)`,
    classicProblems: ['Longest Substring Without Repeats', 'Minimum Window Substring', 'Max Consecutive Ones III'],
    pitfall: 'Fails for exact-sum subarrays when negative numbers exist (use Prefix Sum + HashMap instead).',
  },
  {
    id: 'two-pointers',
    name: 'Two Pointers',
    whenToUse: 'Sorted arrays or strings searching for pairs/triplets or partitioning in-place.',
    signals: ['sorted input', 'pair sum', 'palindrome', 'in-place partition'],
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(1)',
    templateJs: `let l = 0, r = arr.length - 1;\nwhile (l < r) {\n  const sum = arr[l] + arr[r];\n  if (sum === target) return [l, r];\n  if (sum < target) l++; else r--;\n}`,
    templatePy: `l, r = 0, len(arr) - 1\nwhile l < r:\n    s = arr[l] + arr[r]\n    if s == target: return [l, r]\n    if s < target: l += 1\n    else: r -= 1`,
    classicProblems: ['Container With Most Water', '3Sum', 'Trapping Rain Water', 'Valid Palindrome'],
    pitfall: 'Forget to skip duplicates in 3Sum / 4Sum or forget to sort first.',
  },
  {
    id: 'fast-slow',
    name: 'Fast & Slow Pointers (Floyd)',
    whenToUse: 'Detect cycles, locate cycle entry, or find the middle of linked lists or implicit sequences.',
    signals: ['cycle detection', 'middle node', 'O(1) space linked list', 'happy number'],
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(1)',
    templateJs: `let slow = head, fast = head;\nwhile (fast && fast.next) {\n  slow = slow.next;\n  fast = fast.next.next;\n  if (slow === fast) return true;\n}\nreturn false;`,
    templatePy: `slow = fast = head\nwhile fast and fast.next:\n    slow = slow.next\n    fast = fast.next.next\n    if slow is fast:\n        return True\nreturn False`,
    classicProblems: ['Linked List Cycle', 'Middle of Linked List', 'Find the Duplicate Number'],
    pitfall: 'Null-check both fast AND fast.next before stepping fast.next.next.',
  },
  {
    id: 'prefix-sum-hash',
    name: 'Prefix Sum / XOR + HashMap',
    whenToUse: 'Count subarrays matching exact sum/XOR with negative or zero values.',
    signals: ['subarray sum equals k', 'negative numbers allowed', 'range sum queries'],
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(n)',
    templateJs: `const seen = new Map([[0, 1]]);\nlet sum = 0, count = 0;\nfor (const x of nums) {\n  sum += x;\n  count += seen.get(sum - k) || 0;\n  seen.set(sum, (seen.get(sum) || 0) + 1);\n}`,
    templatePy: `seen = {0: 1}\ns = count = 0\nfor x in nums:\n    s += x\n    count += seen.get(s - k, 0)\n    seen[s] = seen.get(s, 0) + 1`,
    classicProblems: ['Subarray Sum Equals K', 'Subarrays with XOR K', 'Contiguous Array'],
    pitfall: 'Forgetting to initialize seen with {0: 1} misses subarrays starting at index 0.',
  },
  {
    id: 'binary-search-answer',
    name: 'Binary Search on Answer',
    whenToUse: 'Find minimum/maximum feasible parameter when validity is monotonic.',
    signals: ['minimize the maximum', 'maximize the minimum', 'k days/hours capacity'],
    timeComplexity: 'O(n log Range)',
    spaceComplexity: 'O(1)',
    templateJs: `let lo = minAns, hi = maxAns;\nwhile (lo < hi) {\n  const mid = (lo + hi) >> 1;\n  if (can(mid)) hi = mid;\n  else lo = mid + 1;\n}\nreturn lo;`,
    templatePy: `lo, hi = min_ans, max_ans\nwhile lo < hi:\n    mid = (lo + hi) // 2\n    if can(mid): hi = mid\n    else: lo = mid + 1\nreturn lo`,
    classicProblems: ['Koko Eating Bananas', 'Aggressive Cows', 'Ship Packages Within D Days'],
    pitfall: 'Infinite loop when setting lo = mid with floor rounding—pair hi = mid with lo = mid + 1.',
  },
  {
    id: 'monotonic-stack',
    name: 'Monotonic Stack / Deque',
    whenToUse: 'Next/previous greater or smaller element, span calculations, window max/min.',
    signals: ['next greater element', 'daily temperatures', 'histogram rectangle', 'window max'],
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(n)',
    templateJs: `const st = [], ans = new Array(n).fill(-1);\nfor (let i = 0; i < n; i++) {\n  while (st.length && a[i] > a[st[st.length - 1]]) {\n    ans[st.pop()] = a[i];\n  }\n  st.push(i);\n}`,
    templatePy: `st, ans = [], [-1] * n\nfor i, x in enumerate(a):\n    while st and x > a[st[-1]]:\n        ans[st.pop()] = x\n    st.append(i)`,
    classicProblems: ['Daily Temperatures', 'Largest Rectangle in Histogram', 'Sliding Window Maximum'],
    pitfall: 'Store indices (not values) in the stack so you can compute widths and distances.',
  },
  {
    id: 'merge-intervals',
    name: 'Merge Intervals & Sweep Line',
    whenToUse: 'Overlapping ranges, meeting schedules, room counts, calendar merges.',
    signals: ['intervals', 'overlapping', 'meeting rooms', 'calendar events'],
    timeComplexity: 'O(n log n)',
    spaceComplexity: 'O(n)',
    templateJs: `intervals.sort((a, b) => a[0] - b[0]);\nconst res = [intervals[0]];\nfor (const [s, e] of intervals.slice(1)) {\n  const last = res[res.length - 1];\n  if (s <= last[1]) last[1] = Math.max(last[1], e);\n  else res.push([s, e]);\n}`,
    templatePy: `intervals.sort()\nres = [intervals[0]]\nfor s, e in intervals[1:]:\n    if s <= res[-1][1]: res[-1][1] = max(res[-1][1], e)\n    else: res.append([s, e])`,
    classicProblems: ['Merge Intervals', 'Insert Interval', 'Non-overlapping Intervals'],
    pitfall: 'Not taking max() on end time breaks when one interval is nested inside another.',
  },
  {
    id: 'bfs-dfs-grid',
    name: 'BFS / DFS (Trees & Grids)',
    whenToUse: 'Shortest unweighted path (BFS), level traversal, connected components, flood fill (DFS).',
    signals: ['shortest path unweighted', 'number of islands', 'level order', 'connected'],
    timeComplexity: 'O(V + E)',
    spaceComplexity: 'O(V)',
    templateJs: `const q = [start], seen = new Set([start]);\nwhile (q.length) {\n  const u = q.shift();\n  for (const v of adj[u]) {\n    if (!seen.has(v)) { seen.add(v); q.push(v); }\n  }\n}`,
    templatePy: `from collections import deque\nq, seen = deque([start]), {start}\nwhile q:\n    u = q.popleft()\n    for v in adj[u]:\n        if v not in seen:\n            seen.add(v); q.append(v)`,
    classicProblems: ['Number of Islands', 'Level Order Traversal', 'Rotting Oranges', 'Word Ladder'],
    pitfall: 'Mark nodes visited when enqueueing (not dequeueing) to prevent duplicate pushes.',
  },
  {
    id: 'topo-sort-dsu',
    name: 'Topological Sort & Union-Find (DSU)',
    whenToUse: 'Dependency ordering (DAG) or dynamic connectivity / cycle detection in undirected graphs.',
    signals: ['prerequisites', 'build order', 'cycle undirected', 'redundant edge', 'MST'],
    timeComplexity: 'O(V + E) / O(α(n))',
    spaceComplexity: 'O(V)',
    templateJs: `const find = (x) => parent[x] === x ? x : (parent[x] = find(parent[x]));\nconst union = (a, b) => {\n  const ra = find(a), rb = find(b);\n  if (ra === rb) return false;\n  parent[ra] = rb; return true;\n};`,
    templatePy: `def find(x):\n    if parent[x] != x:\n        parent[x] = find(parent[x])\n    return parent[x]`,
    classicProblems: ['Course Schedule', 'Redundant Connection', 'Kruskal MST'],
    pitfall: 'DSU detects cycles in undirected graphs; use Kahn’s BFS or 3-color DFS for directed graphs.',
  },
  {
    id: 'backtracking',
    name: 'Backtracking (Choose-Explore-Undo)',
    whenToUse: 'Enumerate all valid subsets, permutations, combinations, or board placements.',
    signals: ['all combinations', 'permutations', 'N-Queens', 'Sudoku', 'word search'],
    timeComplexity: 'O(2^n) or O(n!)',
    spaceComplexity: 'O(n)',
    templateJs: `function dfs(start, path) {\n  if (done) { res.push([...path]); return; }\n  for (let i = start; i < n; i++) {\n    path.push(nums[i]);\n    dfs(i + 1, path);\n    path.pop();\n  }\n}`,
    templatePy: `def dfs(start, path):\n    if done:\n        res.append(path[:]); return\n    for i in range(start, n):\n        path.append(nums[i])\n        dfs(i + 1, path)\n        path.pop()`,
    classicProblems: ['Subsets', 'Combination Sum', 'Permutations', 'N-Queens'],
    pitfall: 'Pushing path directly instead of a copy [...path] leaves all saved answers empty.',
  },
  {
    id: 'two-heaps',
    name: 'Two Heaps & Top-K Elements',
    whenToUse: 'Streaming median, top-K frequent/closest elements, or K-way sorted merging.',
    signals: ['median stream', 'k largest', 'k closest', 'merge k sorted'],
    timeComplexity: 'O(n log k)',
    spaceComplexity: 'O(k)',
    templateJs: `// Maintain min-heap of size k for K-largest:\nfor (const x of nums) {\n  minHeap.push(x);\n  if (minHeap.size > k) minHeap.pop();\n}\nreturn minHeap.peek();`,
    templatePy: `import heapq\nh = []\nfor x in nums:\n    heapq.heappush(h, x)\n    if len(h) > k: heapq.heappop(h)\nreturn h[0]`,
    classicProblems: ['Find Median from Data Stream', 'K Closest Points', 'Merge K Sorted Lists'],
    pitfall: 'Use a MIN-heap for K-largest (so the smallest gets evicted) and MAX-heap for K-smallest.',
  },
  {
    id: 'dp-knapsack',
    name: 'Dynamic Programming (1D / Knapsack / 2D)',
    whenToUse: 'Optimization (min/max) or counting ways with overlapping subproblems.',
    signals: ['number of ways', 'minimum cost', 'maximum profit', 'longest common/increasing'],
    timeComplexity: 'O(states × transitions)',
    spaceComplexity: 'O(n) or O(n·W)',
    templateJs: `// 0/1 Knapsack (backward loop prevents reuse)\nconst dp = new Array(W + 1).fill(0);\nfor (let i = 0; i < n; i++) {\n  for (let w = W; w >= wt[i]; w--) {\n    dp[w] = Math.max(dp[w], val[i] + dp[w - wt[i]]);\n  }\n}`,
    templatePy: `dp = [0] * (W + 1)\nfor wt_i, val_i in items:\n    for w in range(W, wt_i - 1, -1):\n        dp[w] = max(dp[w], val_i + dp[w - wt_i])`,
    classicProblems: ['Climbing Stairs', 'Coin Change', '0/1 Knapsack', 'LCS', 'Edit Distance'],
    pitfall: 'Iterating capacity forward in 0/1 Knapsack accidentally turns it into Unbounded Knapsack.',
  },
];

export const BIG_O_SORTING_TABLE = [
  { name: 'Quicksort', best: 'O(n log n)', avg: 'O(n log n)', worst: 'O(n²)', space: 'O(log n)', stable: 'No' },
  { name: 'Merge Sort', best: 'O(n log n)', avg: 'O(n log n)', worst: 'O(n log n)', space: 'O(n)', stable: 'Yes' },
  { name: 'Heap Sort', best: 'O(n log n)', avg: 'O(n log n)', worst: 'O(n log n)', space: 'O(1)', stable: 'No' },
  { name: 'Insertion Sort', best: 'O(n)', avg: 'O(n²)', worst: 'O(n²)', space: 'O(1)', stable: 'Yes' },
  { name: 'Bubble Sort', best: 'O(n)', avg: 'O(n²)', worst: 'O(n²)', space: 'O(1)', stable: 'Yes' },
  { name: 'Selection Sort', best: 'O(n²)', avg: 'O(n²)', worst: 'O(n²)', space: 'O(1)', stable: 'No' },
  { name: 'Counting Sort', best: 'O(n + k)', avg: 'O(n + k)', worst: 'O(n + k)', space: 'O(k)', stable: 'Yes' },
  { name: 'Radix Sort', best: 'O(n · k)', avg: 'O(n · k)', worst: 'O(n · k)', space: 'O(n + k)', stable: 'Yes' },
];

export const BIG_O_STRUCTURES_TABLE = [
  { name: 'Static Array', access: 'O(1)', search: 'O(n)', insert: 'O(n)', remove: 'O(n)', space: 'O(n)' },
  { name: 'Dynamic Array / Vector', access: 'O(1)', search: 'O(n)', insert: 'O(1)*', remove: 'O(n)', space: 'O(n)' },
  { name: 'Singly / Doubly Linked List', access: 'O(n)', search: 'O(n)', insert: 'O(1)', remove: 'O(1)', space: 'O(n)' },
  { name: 'Stack / Queue / Deque', access: 'O(n)', search: 'O(n)', insert: 'O(1)', remove: 'O(1)', space: 'O(n)' },
  { name: 'Hash Table / Set', access: '—', search: 'O(1) / O(n)', insert: 'O(1) / O(n)', remove: 'O(1) / O(n)', space: 'O(n)' },
  { name: 'BST (Avg / Worst)', access: 'O(log n)/O(n)', search: 'O(log n)/O(n)', insert: 'O(log n)/O(n)', remove: 'O(log n)/O(n)', space: 'O(n)' },
  { name: 'AVL / Red-Black Tree', access: 'O(log n)', search: 'O(log n)', insert: 'O(log n)', remove: 'O(log n)', space: 'O(n)' },
  { name: 'Binary Heap', access: 'O(1) top', search: 'O(n)', insert: 'O(log n)', remove: 'O(log n)', space: 'O(n)' },
  { name: 'Trie (length L)', access: '—', search: 'O(L)', insert: 'O(L)', remove: 'O(L)', space: 'O(Σ·L)' },
  { name: 'Segment Tree / Fenwick', access: 'O(log n)', search: 'O(log n)', insert: 'O(log n)', remove: 'O(log n)', space: 'O(n)' },
];

export const BIG_O_GRAPH_TABLE = [
  { algo: 'BFS / DFS', purpose: 'Traversal & unweighted shortest path', time: 'O(V + E)', space: 'O(V)' },
  { algo: 'Dijkstra (Min-Heap)', purpose: 'Shortest path (non-negative weights)', time: 'O((V+E) log V)', space: 'O(V)' },
  { algo: 'Bellman-Ford', purpose: 'Negative weights & cycle detection', time: 'O(V · E)', space: 'O(V)' },
  { algo: 'Floyd-Warshall', purpose: 'All-pairs shortest paths', time: 'O(V³)', space: 'O(V²)' },
  { algo: 'Kruskal / Prim MST', purpose: 'Minimum Spanning Tree', time: 'O(E log V)', space: 'O(V + E)' },
  { algo: 'Kahn Topological Sort', purpose: 'DAG dependency ordering', time: 'O(V + E)', space: 'O(V)' },
  { algo: 'Tarjan / Kosaraju', purpose: 'SCCs & Bridges', time: 'O(V + E)', space: 'O(V + E)' },
  { algo: 'Union-Find (DSU)', purpose: 'Dynamic connectivity', time: 'O(α(n)) amortized', space: 'O(V)' },
];

export const CONSTRAINT_GUIDE = [
  { maxN: 'n ≤ 12', target: 'O(n!) or O(2^n · n)', typical: 'Permutations, TSP, Brute Backtracking' },
  { maxN: 'n ≤ 20', target: 'O(2^n)', typical: 'Bitmask DP, Subsets, Meet-in-the-Middle (n≤40)' },
  { maxN: 'n ≤ 500', target: 'O(n³)', typical: 'Floyd-Warshall, Matrix Chain DP' },
  { maxN: 'n ≤ 5,000', target: 'O(n²)', typical: '2D DP, Quadratic Sorts, Pair Scan' },
  { maxN: 'n ≤ 2 × 10⁵', target: 'O(n log n)', typical: 'Sorting, Binary Search, Heap, Segment Tree, Dijkstra' },
  { maxN: 'n ≤ 10⁶', target: 'O(n)', typical: 'Two Pointers, Sliding Window, Hashing, Kadane, KMP' },
  { maxN: 'n ≤ 10¹⁸', target: 'O(log n) or O(1)', typical: 'Math Formula, Binary Search on Answer, Fast Pow' },
];

export interface DsaQuizQuestion {
  id: string;
  topic: string;
  question: string;
  options: string[];
  answerIndex: number;
  explanation: string;
}

export const DSA_QUIZ_QUESTIONS: DsaQuizQuestion[] = [
  {
    id: 'q1',
    topic: 'Sorting',
    question: 'Which comparison-based sort guarantees O(n log n) worst-case time AND is stable?',
    options: ['Quicksort', 'Heap Sort', 'Merge Sort', 'Shell Sort'],
    answerIndex: 2,
    explanation: 'Merge Sort always runs in O(n log n) worst-case and preserves relative order of equal keys (stable), at the cost of O(n) extra space.',
  },
  {
    id: 'q2',
    topic: 'Graphs',
    question: 'Why does Dijkstra’s algorithm fail when edges have negative weights?',
    options: [
      'A popped vertex can later receive a shorter path via a negative edge',
      'Min-heaps cannot store or compare negative integer priorities cleanly',
      'Adjacency lists automatically drop edges with negative weight values',
      'Edge relaxation loops always overflow when weights fall below zero',
    ],
    answerIndex: 0,
    explanation: 'Dijkstra assumes popping the min-distance vertex guarantees finality; negative weights break that greedy invariant. Use Bellman-Ford instead.',
  },
  {
    id: 'q3',
    topic: 'Sliding Window',
    question: 'When should you switch from Sliding Window to Prefix Sum + HashMap for subarray sums?',
    options: [
      'When the input array is sorted ascending',
      'When the target window length exceeds ten',
      'When the input includes negative numbers',
      'When duplicate elements appear in the array',
    ],
    answerIndex: 2,
    explanation: 'Negative numbers break monotonicity of the window sum, so shrinking the left pointer may actually increase the sum.',
  },
  {
    id: 'q4',
    topic: 'Heaps',
    question: 'What is the time complexity of building a binary heap from an unsorted array (Floyd’s heapify)?',
    options: ['O(1) time', 'O(log n)', 'O(n log n)', 'O(n) time'],
    answerIndex: 3,
    explanation: 'Bottom-up heapify performs less work on lower levels with more nodes, summing to linear O(n) time.',
  },
  {
    id: 'q5',
    topic: 'Trees',
    question: 'Which traversal of a Binary Search Tree (BST) always produces values in sorted ascending order?',
    options: ['Inorder DFS', 'Preorder DFS', 'Postorder DFS', 'Level BFS'],
    answerIndex: 0,
    explanation: 'Inorder (Left → Root → Right) visits smaller keys first, then root, then larger keys.',
  },
  {
    id: 'q6',
    topic: 'Dynamic Programming',
    question: 'In space-optimized 1D 0/1 Knapsack, why must the capacity loop run backward (W down to weight[i])?',
    options: [
      'To improve sequential CPU cache prefetching efficiency',
      'To prevent reusing the same item twice in one iteration',
      'To keep subproblem capacities sorted in descending order',
      'To convert the recurrence into an unbounded coin search',
    ],
    answerIndex: 1,
    explanation: 'Iterating backward ensures dp[w - weight[i]] still holds the value from the previous item row rather than the current one.',
  },
  {
    id: 'q7',
    topic: 'Constraints',
    question: 'If a problem guarantees n ≤ 40 and asks for subset sum count, which technique fits best?',
    options: ['Standard O(2^n) recursion', 'Triple-nested O(n³) scan', 'Linear Counting Sort', 'Meet in the Middle'],
    answerIndex: 3,
    explanation: 'Splitting into two halves of size 20 drops work from 2^40 (~10^12) down to 2^20 (~10^6).',
  },
  {
    id: 'q8',
    topic: 'Advanced Structures',
    question: 'What does i & -i compute inside a Fenwick Tree (Binary Indexed Tree)?',
    options: ['The lowest set bit of i', 'The highest set bit of i', 'The integer floor of i / 2', 'The bitwise parity of i'],
    answerIndex: 0,
    explanation: 'In two’s complement arithmetic, i & -i isolates the least significant 1-bit, controlling each tree node’s coverage range.',
  },
  {
    id: 'q9',
    topic: 'Graphs',
    question: 'Which algorithm finds a Minimum Spanning Tree by sorting edges and using Disjoint Set Union?',
    options: ['Dijkstra’s Method', 'Kahn’s Algorithm', 'Kruskal’s Method', 'Bellman-Ford Run'],
    answerIndex: 2,
    explanation: 'Kruskal sorts edges by weight ascending and merges distinct components via Union-Find until V-1 edges are selected.',
  },
  {
    id: 'q10',
    topic: 'Strings',
    question: 'What is the worst-case time complexity of KMP pattern matching for text length n and pattern length m?',
    options: ['O(n · m)', 'O(n + m)', 'O(n log m)', 'O(m² + n)'],
    answerIndex: 1,
    explanation: 'Using the precomputed LPS array, KMP never moves the text pointer backward, guaranteeing strict linear O(n + m) time.',
  },
  {
    id: 'q11',
    topic: 'Stacks',
    question: 'Which data structure finds the Sliding Window Maximum in strict O(n) time?',
    options: ['Binary Min-Heap', 'Monotonic Deque', 'Balanced BST', 'Circular Array'],
    answerIndex: 1,
    explanation: 'A deque storing indices of decreasing values allows O(1) eviction from front and O(1) dominance pruning from back.',
  },
  {
    id: 'q12',
    topic: 'Hashing',
    question: 'How do you find the Longest Consecutive Sequence in an unsorted array in O(n) average time?',
    options: [
      'Sort the full array ascending and count adjacent steps in one scan',
      'Push values into a max-heap and pop elements to inspect differences',
      'Run binary search around every index to expand matching neighbors',
      'Store values in a HashSet and count forward only from streak starts',
    ],
    answerIndex: 3,
    explanation: 'Checking !set.has(x - 1) ensures each consecutive streak is scanned only once from its true start.',
  },
];

export interface DsaStudyPlan {
  id: string;
  title: string;
  duration: string;
  target: string;
  weeks: Array<{ week: string; focus: string; moduleSlugs: string[]; goal: string }>;
}

export const DSA_STUDY_PLANS: DsaStudyPlan[] = [
  {
    id: 'blind75-4w',
    title: '4-Week Blind 75 Sprint',
    duration: '4 Weeks · ~2 hrs/day',
    target: 'Fast interview revision',
    weeks: [
      { week: 'Week 1', focus: 'Arrays, Hashing, Two Pointers & Sliding Window', moduleSlugs: ['arrays', 'hashing', 'two-pointers', 'sliding-window'], goal: '20 core linear problems' },
      { week: 'Week 2', focus: 'Binary Search, Linked Lists, Stacks & Matrices', moduleSlugs: ['binary-search', 'linked-lists', 'stacks', 'matrices'], goal: '18 pointer & search classics' },
      { week: 'Week 3', focus: 'Trees, BST, Heaps & Tries', moduleSlugs: ['trees', 'bst', 'heaps', 'tries'], goal: '19 hierarchical problems' },
      { week: 'Week 4', focus: 'Graphs, Intervals, Greedy & DP', moduleSlugs: ['graphs', 'intervals', 'greedy', 'dynamic-programming'], goal: '18 graph & DP essentials' },
    ],
  },
  {
    id: 'neetcode-8w',
    title: '8-Week NeetCode 150 Mastery',
    duration: '8 Weeks · ~2.5 hrs/day',
    target: 'Product company interviews',
    weeks: [
      { week: 'Weeks 1–2', focus: 'Foundations, Arrays, Strings, Hash, Window', moduleSlugs: ['complexity-fundamentals', 'arrays', 'strings', 'hashing', 'sliding-window'], goal: 'Pattern recognition fluency' },
      { week: 'Weeks 3–4', focus: 'Stacks, Binary Search, Linked Lists, Recursion', moduleSlugs: ['stacks', 'monotonic-structures', 'binary-search', 'linked-lists', 'backtracking'], goal: 'Pointer & stack precision' },
      { week: 'Weeks 5–6', focus: 'Trees, BST, Heaps, Tries & Graphs', moduleSlugs: ['trees', 'bst', 'heaps', 'tries', 'graphs'], goal: 'Traversal & shortest paths' },
      { week: 'Weeks 7–8', focus: '1D/2D DP, Greedy, Intervals & Bits', moduleSlugs: ['dynamic-programming', 'greedy', 'intervals', 'math-bit-manipulation'], goal: 'State transitions & edge cases' },
    ],
  },
  {
    id: 'cp-track',
    title: 'Competitive Programming & CSES Track',
    duration: '10 Weeks · ~3 hrs/day',
    target: 'Contests, OAs & top ratings',
    weeks: [
      { week: 'Weeks 1–3', focus: 'Prefix Sums, Binary Search on Answer, Sorting', moduleSlugs: ['prefix-sums', 'binary-search', 'sorting', 'math-bit-manipulation'], goal: 'Fast clean implementations' },
      { week: 'Weeks 4–6', focus: 'Graphs (Dijkstra, DSU, MST, Tarjan) & Trees', moduleSlugs: ['graphs', 'advanced-trees'], goal: 'Segment Tree / BIT mastery' },
      { week: 'Weeks 7–10', focus: 'Advanced DP, KMP/Rolling Hash & Offline Queries', moduleSlugs: ['dynamic-programming', 'strings', 'advanced-cp'], goal: 'CSES & Meet-in-the-Middle' },
    ],
  },
];
