export type DsaDifficultyTier = 'Beginner' | 'Intermediate' | 'Advanced' | 'Competitive';

export type DsaVisualizerFamily =
  | 'array'
  | 'string'
  | 'hash'
  | 'math_bits'
  | 'matrix'
  | 'two_pointers'
  | 'sliding_window'
  | 'prefix_sum'
  | 'sorting'
  | 'binary_search'
  | 'linked_list'
  | 'stack_queue'
  | 'recursion'
  | 'tree'
  | 'heap'
  | 'graph'
  | 'interval'
  | 'dp'
  | 'trie'
  | 'advanced';

export interface DsaTopicDef {
  slug: string;
  moduleNumber: number;
  title: string;
  tier: DsaDifficultyTier;
  summary: string;
  targetProblems: number;
  prerequisites: string[];
  visualizerFamily: DsaVisualizerFamily;
  subtopics: string[];
  phase: number;
}

/**
 * 27-module A–Z DSA Curriculum totaling exactly 600 target problems
 * matching the DEVLEARN DSA Visual Learning Universe specification.
 */
export const DSA_CURRICULUM: DsaTopicDef[] = [
  {
    slug: 'complexity-fundamentals',
    moduleNumber: 1,
    title: 'Programming & Complexity Fundamentals',
    tier: 'Beginner',
    summary: 'Big O/Omega/Theta, best/average/worst cases, amortized analysis, and recurrence intuition.',
    targetProblems: 10,
    prerequisites: [],
    visualizerFamily: 'array',
    subtopics: ['Big O / Ω / Θ', 'Growth Rates', 'Space Complexity', 'Amortized Analysis', 'Recurrence Relations'],
    phase: 1,
  },
  {
    slug: 'arrays',
    moduleNumber: 2,
    title: 'Arrays',
    tier: 'Beginner',
    summary: 'Traversal, rotation, Kadane’s algorithm, difference arrays, cyclic sort, and Dutch National Flag.',
    targetProblems: 45,
    prerequisites: ['complexity-fundamentals'],
    visualizerFamily: 'array',
    subtopics: ['Traversal & Ops', 'Rotation & Merge', 'Kadane’s Algorithm', 'Cyclic Sort', 'Dutch National Flag'],
    phase: 2,
  },
  {
    slug: 'strings',
    moduleNumber: 3,
    title: 'Strings',
    tier: 'Beginner',
    summary: 'Palindromes, anagrams, hashing, KMP, Z-algorithm, and Rabin-Karp pattern search.',
    targetProblems: 22,
    prerequisites: ['arrays'],
    visualizerFamily: 'string',
    subtopics: ['Palindromes & Anagrams', 'Substrings', 'KMP Prefix Table', 'Z Algorithm', 'Rabin-Karp'],
    phase: 2,
  },
  {
    slug: 'hashing',
    moduleNumber: 4,
    title: 'Hashing',
    tier: 'Beginner',
    summary: 'Hash maps/sets, collision handling, frequency counting, grouping, and prefix-sum hashing.',
    targetProblems: 18,
    prerequisites: ['arrays'],
    visualizerFamily: 'hash',
    subtopics: ['Hash Functions', 'Collision Handling', 'Frequency Maps', 'Two-Sum Hashing', 'Prefix Sum Hash'],
    phase: 2,
  },
  {
    slug: 'math-bit-manipulation',
    moduleNumber: 5,
    title: 'Mathematics & Bit Manipulation',
    tier: 'Beginner',
    summary: 'Sieve of Eratosthenes, Euclidean GCD/LCM, modular exponentiation, XOR patterns, and bitmasking.',
    targetProblems: 20,
    prerequisites: ['complexity-fundamentals'],
    visualizerFamily: 'math_bits',
    subtopics: ['Primes & Sieve', 'GCD / LCM', 'Modular Arithmetic', 'Bitwise Ops', 'XOR & Bitmasking'],
    phase: 2,
  },
  {
    slug: 'matrices',
    moduleNumber: 6,
    title: 'Matrices',
    tier: 'Beginner',
    summary: 'Spiral & diagonal traversal, transpose, rotation, 2D search, prefix sums, and flood fill.',
    targetProblems: 15,
    prerequisites: ['arrays'],
    visualizerFamily: 'matrix',
    subtopics: ['Spiral Traversal', 'Rotate & Transpose', '2D Matrix Search', '2D Prefix Sums', 'Flood Fill'],
    phase: 2,
  },
  {
    slug: 'two-pointers',
    moduleNumber: 7,
    title: 'Two Pointers',
    tier: 'Beginner',
    summary: 'Opposite-direction, same-direction, fast/slow pointers, pair/triplet sums, and water container.',
    targetProblems: 16,
    prerequisites: ['arrays'],
    visualizerFamily: 'two_pointers',
    subtopics: ['Opposite Pointers', 'Same-Direction', 'Fast & Slow', '3Sum / 4Sum', 'In-Place Partition'],
    phase: 2,
  },
  {
    slug: 'sliding-window',
    moduleNumber: 8,
    title: 'Sliding Window',
    tier: 'Intermediate',
    summary: 'Fixed and variable windows, distinct-character substrings, and frequency-matched windows.',
    targetProblems: 16,
    prerequisites: ['two-pointers', 'hashing'],
    visualizerFamily: 'sliding_window',
    subtopics: ['Fixed Window', 'Variable Window', 'Max/Min Subarray', 'Distinct Chars', 'Anagram Windows'],
    phase: 2,
  },
  {
    slug: 'prefix-sums',
    moduleNumber: 9,
    title: 'Prefix Sums',
    tier: 'Intermediate',
    summary: 'Range sum/XOR queries, difference arrays, 2D accumulation, and subarray sum counting.',
    targetProblems: 13,
    prerequisites: ['arrays', 'hashing'],
    visualizerFamily: 'prefix_sum',
    subtopics: ['1D Prefix/Suffix', 'Difference Arrays', 'Prefix XOR', '2D Prefix', 'Subarray Count'],
    phase: 2,
  },
  {
    slug: 'sorting',
    moduleNumber: 10,
    title: 'Sorting Algorithms',
    tier: 'Beginner',
    summary: 'Bubble, selection, insertion, merge, quick, heap, counting, radix, bucket, and shell sort.',
    targetProblems: 16,
    prerequisites: ['arrays'],
    visualizerFamily: 'sorting',
    subtopics: ['Quadratic Sorts', 'Merge Sort', 'Quick Sort', 'Counting/Radix', 'Stability & Trade-offs'],
    phase: 2,
  },
  {
    slug: 'binary-search',
    moduleNumber: 11,
    title: 'Binary Search',
    tier: 'Intermediate',
    summary: 'Bounds, rotated arrays, peak elements, 2D search, and binary search on answer.',
    targetProblems: 24,
    prerequisites: ['sorting'],
    visualizerFamily: 'binary_search',
    subtopics: ['Lower/Upper Bound', 'Rotated Arrays', 'Peak Element', 'BS on Answer', 'Allocation Patterns'],
    phase: 2,
  },
  {
    slug: 'linked-lists',
    moduleNumber: 12,
    title: 'Linked Lists',
    tier: 'Intermediate',
    summary: 'Singly, doubly, circular lists, reversal, Floyd cycle detection, merge, and random-pointer copy.',
    targetProblems: 25,
    prerequisites: ['two-pointers'],
    visualizerFamily: 'linked_list',
    subtopics: ['Singly/Doubly/Circular', 'In-Place Reversal', 'Floyd Cycle', 'Merge & Reorder', 'Random Copy'],
    phase: 3,
  },
  {
    slug: 'stacks',
    moduleNumber: 13,
    title: 'Stacks',
    tier: 'Intermediate',
    summary: 'Balanced parentheses, expression evaluation, infix/postfix/prefix, min stack, and stock span.',
    targetProblems: 12,
    prerequisites: ['arrays', 'linked-lists'],
    visualizerFamily: 'stack_queue',
    subtopics: ['Push/Pop/Peek', 'Balanced Brackets', 'Postfix Eval', 'Min Stack', 'Stock Span'],
    phase: 3,
  },
  {
    slug: 'queues-deques',
    moduleNumber: 14,
    title: 'Queues & Deques',
    tier: 'Intermediate',
    summary: 'FIFO queues, circular queues, double-ended queues, and stack/queue cross-implementations.',
    targetProblems: 10,
    prerequisites: ['arrays', 'linked-lists'],
    visualizerFamily: 'stack_queue',
    subtopics: ['Circular Queue', 'Deque Ops', 'Queue via Stacks', 'Stack via Queues', 'Window Max'],
    phase: 3,
  },
  {
    slug: 'monotonic-structures',
    moduleNumber: 15,
    title: 'Monotonic Stacks & Queues',
    tier: 'Intermediate',
    summary: 'Next/previous greater & smaller elements, histogram rectangle, temperatures, and deque max.',
    targetProblems: 13,
    prerequisites: ['stacks', 'queues-deques', 'sliding-window'],
    visualizerFamily: 'stack_queue',
    subtopics: ['Next Greater/Smaller', 'Histogram Area', 'Daily Temperatures', 'Monotonic Deque'],
    phase: 3,
  },
  {
    slug: 'recursion',
    moduleNumber: 16,
    title: 'Recursion',
    tier: 'Intermediate',
    summary: 'Base cases, call stack frames, tree/multiple recursion, tail calls, and memoization basics.',
    targetProblems: 15,
    prerequisites: ['complexity-fundamentals', 'stacks'],
    visualizerFamily: 'recursion',
    subtopics: ['Call Stack Frames', 'Base Cases', 'Tree Recursion', 'Memoization Intro'],
    phase: 3,
  },
  {
    slug: 'backtracking',
    moduleNumber: 17,
    title: 'Backtracking',
    tier: 'Intermediate',
    summary: 'Choose-explore-undo trees: subsets, permutations, combination sum, N-Queens, Sudoku, and word search.',
    targetProblems: 20,
    prerequisites: ['recursion'],
    visualizerFamily: 'recursion',
    subtopics: ['Subsets & Perms', 'Combination Sum', 'N-Queens', 'Sudoku Solver', 'Pruning'],
    phase: 3,
  },
  {
    slug: 'trees',
    moduleNumber: 18,
    title: 'Trees (Binary Trees)',
    tier: 'Intermediate',
    summary: 'Traversals (DFS/BFS/zigzag/boundary/vertical/views), diameter, max path sum, LCA, and serialize.',
    targetProblems: 35,
    prerequisites: ['recursion', 'queues-deques'],
    visualizerFamily: 'tree',
    subtopics: ['Pre/In/Post/Level', 'Views & Boundary', 'Diameter & Path Sum', 'LCA', 'Serialize/Morris'],
    phase: 4,
  },
  {
    slug: 'bst',
    moduleNumber: 19,
    title: 'Binary Search Trees',
    tier: 'Intermediate',
    summary: 'Search, insert, delete, validate BST, floor/ceil, kth smallest/largest, successor, and LCA.',
    targetProblems: 20,
    prerequisites: ['trees', 'binary-search'],
    visualizerFamily: 'tree',
    subtopics: ['Insert & Delete', 'Validate BST', 'Floor/Ceil & Kth', 'Successor/Pred', 'Balanced BST'],
    phase: 4,
  },
  {
    slug: 'advanced-trees',
    moduleNumber: 20,
    title: 'Advanced Tree Structures',
    tier: 'Advanced',
    summary: 'AVL rotations, Segment Trees with lazy propagation, Fenwick (BIT), Sparse Tables, and binary lifting.',
    targetProblems: 20,
    prerequisites: ['bst', 'prefix-sums'],
    visualizerFamily: 'tree',
    subtopics: ['AVL Rotations', 'Segment Trees', 'Fenwick (BIT)', 'Sparse Tables', 'Binary Lifting'],
    phase: 4,
  },
  {
    slug: 'heaps',
    moduleNumber: 21,
    title: 'Heaps & Priority Queues',
    tier: 'Intermediate',
    summary: 'Min/max heapify, heap sort, top-K, merge K sorted lists, and streaming median.',
    targetProblems: 20,
    prerequisites: ['trees', 'arrays'],
    visualizerFamily: 'heap',
    subtopics: ['Heapify & Sort', 'Top-K Elements', 'Merge K Lists', 'Streaming Median'],
    phase: 4,
  },
  {
    slug: 'graphs',
    moduleNumber: 22,
    title: 'Graphs',
    tier: 'Advanced',
    summary: 'BFS/DFS, cycles, bipartite, topo sort, DSU, Dijkstra, Bellman-Ford, Floyd-Warshall, MST, SCC, bridges.',
    targetProblems: 55,
    prerequisites: ['trees', 'queues-deques', 'heaps'],
    visualizerFamily: 'graph',
    subtopics: ['BFS/DFS & Cycles', 'Topo Sort (Kahn)', 'Union-Find (DSU)', 'Shortest Paths', 'MST & Tarjan'],
    phase: 5,
  },
  {
    slug: 'greedy',
    moduleNumber: 23,
    title: 'Greedy Algorithms',
    tier: 'Intermediate',
    summary: 'Activity selection, fractional knapsack, job sequencing, jump game, gas station, and Huffman coding.',
    targetProblems: 16,
    prerequisites: ['sorting', 'heaps'],
    visualizerFamily: 'interval',
    subtopics: ['Activity Selection', 'Fractional Knapsack', 'Jump Game & Gas', 'Huffman Coding'],
    phase: 6,
  },
  {
    slug: 'intervals',
    moduleNumber: 24,
    title: 'Interval Problems',
    tier: 'Intermediate',
    summary: 'Merge/insert/non-overlapping intervals, meeting rooms, intersections, and sweep line basics.',
    targetProblems: 14,
    prerequisites: ['sorting', 'greedy'],
    visualizerFamily: 'interval',
    subtopics: ['Merge & Insert', 'Meeting Rooms', 'Intersections', 'Sweep Line'],
    phase: 6,
  },
  {
    slug: 'dynamic-programming',
    moduleNumber: 25,
    title: 'Dynamic Programming',
    tier: 'Advanced',
    summary: '1D/2D DP, Knapsack, LIS/LCS/Edit Distance, interval DP, bitmask/digit DP, and space optimization.',
    targetProblems: 75,
    prerequisites: ['recursion', 'backtracking', 'arrays'],
    visualizerFamily: 'dp',
    subtopics: ['1D & 2D Grid DP', 'Knapsack Family', 'LIS/LCS/Edit Dist', 'Interval & Bitmask', 'Space Opt'],
    phase: 6,
  },
  {
    slug: 'tries',
    moduleNumber: 26,
    title: 'Tries',
    tier: 'Advanced',
    summary: 'Insert/search/prefix/delete, word dictionary, autocomplete, and binary XOR tries.',
    targetProblems: 15,
    prerequisites: ['strings', 'trees'],
    visualizerFamily: 'trie',
    subtopics: ['Prefix Insert/Search', 'Autocomplete', 'Word Search II', 'Binary XOR Trie'],
    phase: 4,
  },
  {
    slug: 'advanced-cp',
    moduleNumber: 27,
    title: 'Advanced Algorithms & CP',
    tier: 'Competitive',
    summary: 'Divide & conquer, meet in the middle, coordinate compression, Mo’s algorithm, rolling hash, and offline queries.',
    targetProblems: 20,
    prerequisites: ['graphs', 'dynamic-programming', 'advanced-trees'],
    visualizerFamily: 'advanced',
    subtopics: ['Meet in the Middle', 'Coord Compression', 'Mo’s Algorithm', 'Rolling Hash', 'Offline Queries'],
    phase: 8,
  },
];

export const DSA_TOTAL_TARGET_PROBLEMS = DSA_CURRICULUM.reduce((s, t) => s + t.targetProblems, 0);

export const DSA_CORE_ROADMAP_FLOWS: Array<{ label: string; chain: string[] }> = [
  { label: 'Linear & Window Mastery', chain: ['arrays', 'two-pointers', 'sliding-window', 'prefix-sums'] },
  { label: 'Search Mastery', chain: ['arrays', 'sorting', 'binary-search'] },
  { label: 'Recursive & Graph Mastery', chain: ['recursion', 'backtracking', 'trees', 'graphs', 'dynamic-programming'] },
];
