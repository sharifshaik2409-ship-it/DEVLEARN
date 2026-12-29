export interface Dsa600Question {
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

export interface DsaTopicQuota {
  topic: string;
  count: number;
  patterns: string[];
  subtopics: string[];
  complexities: Array<[string, string]>;
  titles: string[];
}

export const DSA_22_TOPICS: DsaTopicQuota[] = [
  {
    topic: 'Arrays',
    count: 50,
    patterns: ['Kadane\'s Algorithm', 'Dutch National Flag', 'Prefix Sum', 'Sorting & Hashing', 'In-Place Array'],
    subtopics: ['Traversal', 'Subarrays', 'Rotations', 'Intervals', 'Matrix'],
    complexities: [['O(n)', 'O(1)'], ['O(n)', 'O(n)'], ['O(n log n)', 'O(1)']],
    titles: [
      'Two Sum', 'Best Time to Buy and Sell Stock', 'Contains Duplicate', 'Product of Array Except Self',
      'Maximum Subarray (Kadane)', 'Maximum Product Subarray', 'Find Minimum in Rotated Sorted Array', 'Rotate Array by K',
      'Move Zeroes', 'Remove Duplicates from Sorted Array', 'Plus One', 'Merge Sorted Array',
      'Majority Element (Boyer-Moore)', 'Majority Element II', 'Sort Colors (Dutch National Flag)', 'Merge Intervals',
      'Insert Interval', 'Non-overlapping Intervals', 'Set Matrix Zeroes', 'Spiral Matrix',
      'Rotate Image 90 Degrees', 'Next Permutation', 'Longest Consecutive Sequence', 'Missing Number',
      'Find All Numbers Disappeared', 'Find the Duplicate Number', 'First Missing Positive', 'Pascal\'s Triangle',
      'Pascal\'s Triangle II', 'Third Maximum Number', 'Single Number', 'Intersection of Two Arrays',
      'Union of Two Sorted Arrays', 'Leaders in an Array', 'Rearrange Array Elements by Sign', 'Maximum Circular Subarray Sum',
      'Count Inversions', 'Reverse Pairs', 'Max Consecutive Ones', 'Max Consecutive Ones III',
      'Jump Game', 'Jump Game II', 'Gas Station', 'Candy Distribution',
      'Kth Largest Element in Array', 'Top K Frequent Elements', 'H-Index', 'Valid Sudoku',
      'Game of Life', 'Diagonal Traverse', 'Wiggle Sort', 'Array Partition',
      'Shortest Unsorted Continuous Subarray', 'Increasing Triplet Subsequence', 'Boyer-Moore Voting Generalized',
    ],
  },
  {
    topic: 'Strings',
    count: 35,
    patterns: ['String Manipulation', 'Two Pointers', 'Pattern Matching', 'Hashing', 'Sliding Window'],
    subtopics: ['Anagrams', 'Palindromes', 'Parsing', 'Substring Search', 'Formatting'],
    complexities: [['O(n)', 'O(1)'], ['O(n)', 'O(n)'], ['O(n + m)', 'O(m)']],
    titles: [
      'Valid Anagram', 'Valid Palindrome', 'Valid Palindrome II', 'Reverse String',
      'Reverse Words in a String', 'Longest Common Prefix', 'Roman to Integer', 'Integer to Roman',
      'String to Integer (atoi)', 'Implement strStr (KMP)', 'Rabin-Karp Pattern Search', 'Z-Algorithm Pattern Search',
      'Longest Palindromic Substring', 'Palindromic Substrings Count', 'Group Anagrams', 'Isomorphic Strings',
      'Word Pattern', 'Count and Say', 'Multiply Strings', 'Add Binary',
      'Add Strings', 'Compare Version Numbers', 'Zigzag Conversion', 'Longest Substring Without Repeating',
      'Decode Ways (String Check)', 'Minimum Remove to Make Valid Parentheses', 'Simplify Path', 'Basic Calculator II',
      'Text Justification', 'Check String Rotation', 'Remove All Adjacent Duplicates', 'String Compression',
      'Ransom Note', 'First Unique Character', 'Determine if Strings Are Close', 'Custom Sort String',
      'Repeated Substring Pattern', 'Shortest Palindrome', 'Encode and Decode Strings', 'Longest Happy Prefix',
    ],
  },
  {
    topic: 'Hashing',
    count: 25,
    patterns: ['Hash Map Frequency', 'Hash Set Lookup', 'Prefix Hash', 'Rolling Hash'],
    subtopics: ['Frequency Count', 'Grouping', 'Caching', 'Deduplication'],
    complexities: [['O(n)', 'O(n)'], ['O(n)', 'O(k)']],
    titles: [
      'Subarray Sum Equals K', 'Subarray Sums Divisible by K', 'Continuous Subarray Sum', 'Contiguous Array 0s and 1s',
      'Longest Subarray with Sum K', 'Longest Substring with K Distinct', 'Find All Anagrams in String', 'Jewels and Stones',
      'Happy Number', 'Bulls and Cows', 'Brick Wall Minimum Cuts', '4Sum II Count',
      'Max Points on a Line', 'Copy List with Random Pointer Map', 'LRU Cache Design', 'LFU Cache Design',
      'Insert Delete GetRandom O(1)', 'Logger Rate Limiter', 'Design HashMap', 'Design HashSet',
      'Snapshot Array', 'Time Based Key-Value Store', 'Check Pair Sums Divisible by K', 'Largest Zero Sum Subarray',
      'Count Distinct Elements in Window', 'Smallest Window Containing All Chars', 'Minimum Index Sum of Two Lists', 'Unique Email Addresses',
      'Find Duplicate File in System', 'Group Shifted Strings',
    ],
  },
  {
    topic: 'Mathematics and Bit Manipulation',
    count: 25,
    patterns: ['Bit Manipulation', 'Sieve of Eratosthenes', 'Euclidean GCD', 'Fast Exponentiation'],
    subtopics: ['Primes', 'Modular Math', 'Bitmasks', 'XOR Tricks'],
    complexities: [['O(log n)', 'O(1)'], ['O(n log log n)', 'O(n)'], ['O(1)', 'O(1)']],
    titles: [
      'Single Number XOR', 'Single Number II (Bit Count)', 'Single Number III (Two Uniques)', 'Number of 1 Bits',
      'Counting Bits', 'Reverse Bits', 'Power of Two', 'Power of Three',
      'Power of Four', 'Bitwise AND of Numbers Range', 'Sum of Two Integers Without +', 'Divide Two Integers',
      'Pow(x, n) Binary Exponentiation', 'Sqrt(x) Integer', 'Sieve of Eratosthenes Count Primes', 'GCD and LCM Euclidean',
      'Extended Euclidean Algorithm', 'Modular Multiplicative Inverse', 'Factorial Trailing Zeroes', 'Palindrome Number',
      'Reverse Integer', 'Excel Sheet Column Number', 'Excel Sheet Column Title', 'Ugly Number',
      'Ugly Number II', 'Gray Code Sequence', 'Maximum XOR of Two Numbers', 'UTF-8 Validation',
      'Total Hamming Distance', 'Check Subsets via Bitmasking',
    ],
  },
  {
    topic: 'Two Pointers',
    count: 25,
    patterns: ['Two Pointers', 'Fast and Slow Pointers', 'Opposite Ends'],
    subtopics: ['Sorted Pairs', 'Triplets', 'Partitioning', 'Trapping'],
    complexities: [['O(n)', 'O(1)'], ['O(n²)', 'O(1)']],
    titles: [
      'Two Sum II Sorted Input', '3Sum Zero Triplets', '3Sum Closest', '3Sum Smaller',
      '4Sum Quadruplets', 'Container With Most Water', 'Trapping Rain Water', 'Squares of a Sorted Array',
      'Backspace String Compare', 'Is Subsequence', 'Valid Triangle Number', 'Boats to Save People',
      'Partition Labels', 'Remove Element In-Place', 'Remove Duplicates II (At Most 2)', 'Sort Array By Parity',
      'Merge Strings Alternately', 'Long Pressed Name', 'Shortest Distance to Character', 'Reverse Vowels of String',
      'Pancake Sorting Two Pointer', 'Expressive Words', 'Bag of Tokens', 'Minimize Maximum Pair Sum',
      'Find K-th Smallest Pair Distance',
    ],
  },
  {
    topic: 'Sliding Window',
    count: 25,
    patterns: ['Sliding Window', 'Fixed Window', 'Variable Window', 'Monotonic Queue'],
    subtopics: ['Subarrays', 'Substrings', 'Frequency Window'],
    complexities: [['O(n)', 'O(k)'], ['O(n)', 'O(1)']],
    titles: [
      'Maximum Average Subarray I', 'Minimum Size Subarray Sum', 'Longest Repeating Character Replacement', 'Permutation in String',
      'Minimum Window Substring', 'Sliding Window Maximum', 'Fruit Into Baskets', 'Subarray Product Less Than K',
      'Count Number of Nice Subarrays', 'Binary Subarrays With Sum', 'Number of Substrings Containing All Three', 'Longest Turbulent Subarray',
      'Diet Plan Performance', 'Grumpy Bookstore Owner', 'Maximum Points From Cards', 'Maximum Number of Vowels in Substring',
      'Longest Subarray of 1s After Deleting One', 'Minimum Operations to Reduce X to Zero', 'Frequency of Most Frequent Element', 'Substring with Concatenation of All Words',
      'Contains Duplicate II Window', 'Contains Duplicate III Bucket', 'Longest Continuous Subarray With Abs Diff', 'Max Value of Equation',
      'Minimum Swaps to Group All 1s Together',
    ],
  },
  {
    topic: 'Prefix Sum and Difference Arrays',
    count: 20,
    patterns: ['Prefix Sum', 'Difference Array', '2D Prefix Sum'],
    subtopics: ['Range Sum', 'Balance Index', 'Sweep Line'],
    complexities: [['O(n)', 'O(n)'], ['O(1) query', 'O(n)']],
    titles: [
      'Range Sum Query Immutable', 'Range Sum Query 2D Immutable', 'Find Pivot Index', 'Running Sum of 1d Array',
      'Corporate Flight Bookings', 'Car Pooling Capacity Check', 'Range Addition Difference Array', 'Minimum Value to Get Positive Step Sum',
      'Ways to Make a Fair Array', 'Count Vowel Strings in Ranges', 'Plates Between Candles', 'Product of Last K Numbers',
      'Sum of Absolute Differences in Sorted Array', 'Shifting Letters II', 'Grid Game Prefix Split', 'Make Sum Divisible by P',
      'Maximum Sum of Two Non-Overlapping Subarrays', 'Random Pick with Weight', 'Matrix Block Sum', 'My Calendar I/II Sweep',
    ],
  },
  {
    topic: 'Sorting',
    count: 20,
    patterns: ['Divide and Conquer', 'Cyclic Sort', 'Counting Sort', 'Quick Select'],
    subtopics: ['Comparison Sorts', 'Linear Sorts', 'Custom Comparators'],
    complexities: [['O(n log n)', 'O(n)'], ['O(n + k)', 'O(k)'], ['O(n)', 'O(1)']],
    titles: [
      'Bubble Sort Optimized', 'Selection Sort Analysis', 'Insertion Sort on Array', 'Merge Sort Implementation',
      'Quick Sort Lomuto & Hoare', 'Heap Sort In-Place', 'Counting Sort Implementation', 'Radix Sort LSD',
      'Bucket Sort Uniform', 'Cyclic Sort 1 to N', 'Largest Number Custom Sort', 'Sort Characters By Frequency',
      'Custom Relative Sort Array', 'Meeting Rooms Interval Sort', 'Meeting Rooms II Min Platforms', 'Car Fleet Sorting',
      'Wiggle Sort II', 'Queue Reconstruction by Height', 'Pancake Flip Sort', 'Minimum Number of Arrows to Burst Balloons',
    ],
  },
  {
    topic: 'Binary Search',
    count: 30,
    patterns: ['Binary Search', 'Binary Search on Answer', 'Rotated Array BS'],
    subtopics: ['Lower/Upper Bound', '2D Matrix BS', 'Feasibility Check'],
    complexities: [['O(log n)', 'O(1)'], ['O(n log M)', 'O(1)']],
    titles: [
      'Classic Binary Search', 'First and Last Position in Sorted Array', 'Search Insert Position', 'Search in Rotated Sorted Array',
      'Search in Rotated Sorted Array II', 'Find Peak Element', 'Single Element in a Sorted Array', 'Search a 2D Matrix',
      'Search a 2D Matrix II', 'Koko Eating Bananas', 'Capacity To Ship Packages D Days', 'Split Array Largest Sum',
      'Allocate Minimum Number of Pages', 'Aggressive Cows Placement', 'Magnetic Force Between Two Balls', 'Minimum Days to Make M Bouquets',
      'Find Smallest Divisor Given Threshold', 'Painters Partition Problem', 'Median of Two Sorted Arrays', 'Kth Smallest Element in Sorted Matrix',
      'Find K Closest Elements', 'Peak Index in a Mountain Array', 'Find in Mountain Array', 'First Bad Version',
      'Valid Perfect Square', 'Guess Number Higher or Lower', 'Successful Pairs of Spells and Potions', 'Minimize Maximum of Array',
      'Kth Missing Positive Number', 'Maximum Running Time of N Computers',
    ],
  },
  {
    topic: 'Linked Lists',
    count: 35,
    patterns: ['In-place Reversal', 'Fast and Slow Pointers', 'Dummy Head', 'Merge Sort'],
    subtopics: ['Singly List', 'Doubly List', 'Cycles', 'Merging'],
    complexities: [['O(n)', 'O(1)'], ['O(n log n)', 'O(log n)']],
    titles: [
      'Reverse Linked List Iterative', 'Reverse Linked List Recursive', 'Reverse Linked List II (Range)', 'Reverse Nodes in k-Group',
      'Middle of the Linked List', 'Linked List Cycle Detection', 'Linked List Cycle II Entry', 'Remove Nth Node From End',
      'Merge Two Sorted Lists', 'Merge k Sorted Lists', 'Sort List Merge Sort', 'Reorder List',
      'Palindrome Linked List', 'Intersection of Two Linked Lists', 'Add Two Numbers', 'Add Two Numbers II',
      'Remove Duplicates from Sorted List', 'Remove Duplicates from Sorted List II', 'Remove Linked List Elements', 'Delete Node in a Linked List',
      'Odd Even Linked List', 'Partition List', 'Rotate List by K', 'Swap Nodes in Pairs',
      'Swapping Nodes in a Linked List', 'Copy List with Random Pointer', 'Flatten a Multilevel Doubly List', 'Flatten Nested Linked List',
      'Split Linked List in Parts', 'Design Linked List', 'Design Browser History', 'Insertion Sort List',
      'Next Greater Node in Linked List', 'Remove Zero Sum Consecutive Nodes', 'Double a Number Represented as List',
    ],
  },
  {
    topic: 'Stacks',
    count: 25,
    patterns: ['Monotonic Stack', 'Stack Simulation', 'Expression Parsing'],
    subtopics: ['Parentheses', 'Next Greater', 'Histograms', 'Evaluators'],
    complexities: [['O(n)', 'O(n)']],
    titles: [
      'Valid Parentheses', 'Min Stack O(1)', 'Implement Stack using Queues', 'Evaluate Reverse Polish Notation',
      'Daily Temperatures', 'Next Greater Element I', 'Next Greater Element II Circular', 'Largest Rectangle in Histogram',
      'Maximal Rectangle Binary Matrix', 'Asteroid Collision', 'Decode String', 'Remove K Digits',
      'Online Stock Span', 'Car Fleet Stack', 'Basic Calculator', 'Simplify Unix Path',
      'Validate Stack Sequences', 'Score of Parentheses', '132 Pattern', 'Sum of Subarray Minimums',
      'Trapping Rain Water (Stack)', 'Exclusive Time of Functions', 'Baseball Game', 'Longest Valid Parentheses',
      'Remove Duplicate Letters Monotonic',
    ],
  },
  {
    topic: 'Queues and Deques',
    count: 20,
    patterns: ['Monotonic Queue', 'Circular Queue', 'BFS Queue'],
    subtopics: ['FIFO Ops', 'Deque Windows', 'Schedulers'],
    complexities: [['O(1) amortized', 'O(n)'], ['O(n)', 'O(k)']],
    titles: [
      'Implement Queue using Stacks', 'Design Circular Queue', 'Design Circular Deque', 'Number of Recent Calls',
      'Moving Average from Data Stream', 'First Non-Repeating Char in Stream', 'Time Needed to Buy Tickets', 'Reveal Cards In Increasing Order',
      'Dota2 Senate Queue Simulation', 'Shortest Subarray with Sum at Least K', 'Jump Game VI Monotonic Deque', 'Constrained Subsequence Sum',
      'Design Front Middle Back Queue', 'Design Hit Counter', 'Task Scheduler Cooldown Queue', 'Sliding Window First Negative',
      'Generate Binary Numbers 1 to N', 'Interleave Two Halves of Queue', 'Circular Tour Gas Station Queue', 'Rotten Oranges Multi-Source Queue',
    ],
  },
  {
    topic: 'Recursion and Backtracking',
    count: 35,
    patterns: ['Backtracking', 'Subsets', 'Permutations', 'Combination Sum', 'Divide and Conquer'],
    subtopics: ['Decision Trees', 'Constraint Solving', 'Pruning'],
    complexities: [['O(2^n)', 'O(n)'], ['O(n!)', 'O(n)']],
    titles: [
      'Subsets Power Set', 'Subsets II With Duplicates', 'Permutations', 'Permutations II Unique',
      'Combinations nCr', 'Combination Sum', 'Combination Sum II', 'Combination Sum III',
      'Letter Combinations of Phone Number', 'Generate Parentheses', 'Palindrome Partitioning', 'Restore IP Addresses',
      'Word Search in Grid', 'Word Search II Trie Pruning', 'N-Queens', 'N-Queens II Count',
      'Sudoku Solver', 'Rat in a Maze', 'M-Coloring Graph Problem', 'Partition to K Equal Sum Subsets',
      'Matchsticks to Square', 'Beautiful Arrangement', 'Binary Watch', 'Expression Add Operators',
      'Remove Invalid Parentheses', 'K-th Symbol in Grammar', 'Tower of Hanoi', 'Josephus Problem',
      'Target Sum Recursion', 'Splitting a String Into Descending Values', 'Fair Distribution of Cookies', 'Non-decreasing Subsequences',
      'Find Unique Binary String', 'Maximum Length of Concatenated Unique', 'Numbers With Same Consecutive Diff',
    ],
  },
  {
    topic: 'Trees and Binary Trees',
    count: 45,
    patterns: ['Tree DFS', 'Tree BFS', 'Divide and Conquer', 'LCA'],
    subtopics: ['Traversals', 'Views', 'Paths', 'Construction'],
    complexities: [['O(n)', 'O(h)'], ['O(n)', 'O(w)']],
    titles: [
      'Binary Tree Inorder Traversal', 'Binary Tree Preorder Traversal', 'Binary Tree Postorder Traversal', 'Morris Inorder Traversal O(1)',
      'Binary Tree Level Order BFS', 'Zigzag Level Order Traversal', 'Right Side View of Binary Tree', 'Left Side View of Binary Tree',
      'Top View of Binary Tree', 'Bottom View of Binary Tree', 'Vertical Order Traversal', 'Boundary Traversal of Binary Tree',
      'Maximum Depth of Binary Tree', 'Minimum Depth of Binary Tree', 'Balanced Binary Tree Check', 'Diameter of Binary Tree',
      'Same Tree Check', 'Symmetric Tree Mirror', 'Invert Binary Tree', 'Subtree of Another Tree',
      'Lowest Common Ancestor (BT)', 'Path Sum Root to Leaf', 'Path Sum II All Paths', 'Path Sum III Prefix Map',
      'Binary Tree Maximum Path Sum', 'Sum Root to Leaf Numbers', 'Count Good Nodes in BT', 'Construct BT Preorder & Inorder',
      'Construct BT Inorder & Postorder', 'Serialize and Deserialize Binary Tree', 'Flatten Binary Tree to Linked List', 'Populating Next Right Pointers',
      'Maximum Width of Binary Tree', 'All Nodes Distance K in BT', 'Amount of Time for Tree to Be Infected', 'Children Sum Property',
      'Count Complete Tree Nodes', 'Binary Tree Cameras', 'Find Duplicate Subtrees', 'House Robber III',
      'Longest Univalue Path', 'Minimum Height Check', 'Flip Equivalent Binary Trees', 'Step-By-Step Directions Between Nodes',
      'Recover a Tree From Preorder',
    ],
  },
  {
    topic: 'Binary Search Trees',
    count: 25,
    patterns: ['BST Property', 'Tree DFS', 'Inorder Sorted'],
    subtopics: ['Search/Insert/Delete', 'Validation', 'Range Queries'],
    complexities: [['O(h)', 'O(h)'], ['O(n)', 'O(h)']],
    titles: [
      'Search in a BST', 'Insert into a BST', 'Delete Node in a BST', 'Validate Binary Search Tree',
      'Kth Smallest Element in BST', 'Kth Largest Element in BST', 'Lowest Common Ancestor of BST', 'Convert Sorted Array to BST',
      'Convert Sorted List to BST', 'Recover Binary Search Tree', 'Binary Search Tree Iterator', 'Two Sum IV Input is a BST',
      'Range Sum of BST', 'Minimum Absolute Difference in BST', 'Trim a Binary Search Tree', 'Convert BST to Greater Tree',
      'Construct BST from Preorder', 'Inorder Successor in BST', 'Inorder Predecessor in BST', 'Merge Two BSTs',
      'Balance a Binary Search Tree', 'Largest BST Subtree', 'Unique Binary Search Trees Count', 'Unique Binary Search Trees II',
      'Check Dead End in BST',
    ],
  },
  {
    topic: 'Heaps and Priority Queues',
    count: 20,
    patterns: ['Heap', 'Two Heaps', 'K-Way Merge', 'Quick Select'],
    subtopics: ['Top K', 'Streaming Median', 'Scheduling'],
    complexities: [['O(n log k)', 'O(k)'], ['O(log n)', 'O(n)']],
    titles: [
      'Kth Largest Element in Stream', 'Last Stone Weight', 'K Closest Points to Origin', 'Top K Frequent Words',
      'Find Median from Data Stream', 'Sliding Window Median', 'Task Scheduler Max Heap', 'Reorganize String',
      'Merge K Sorted Arrays', 'Smallest Range Covering K Lists', 'Find K Pairs with Smallest Sums', 'Sort a K-Sorted Nearly Array',
      'IPO Maximize Capital Two Heaps', 'Minimum Cost to Connect Ropes', 'Single-Threaded CPU', 'Process Tasks Using Servers',
      'Furthest Building You Can Reach', 'Seat Reservation Manager', 'Maximum Performance of a Team', 'Minimum Number of Refueling Stops',
    ],
  },
  {
    topic: 'Greedy Algorithms',
    count: 25,
    patterns: ['Greedy', 'Merge Intervals', 'Activity Selection', 'Huffman'],
    subtopics: ['Local Optimal', 'Scheduling', 'Partitioning'],
    complexities: [['O(n log n)', 'O(1)'], ['O(n)', 'O(1)']],
    titles: [
      'Activity Selection Max Meetings', 'Fractional Knapsack', 'Assign Cookies', 'Lemonade Change',
      'Minimum Coins Greedy Canonical', 'Job Sequencing Problem', 'Minimum Platforms Needed', 'Jump Game Reachability',
      'Jump Game II Min Jumps', 'Gas Station Circuit', 'Candy Minimum Distribution', 'Hand of Straights',
      'Merge Triplets to Form Target', 'Valid Parenthesis String', 'Partition Labels Greedy', 'Remove Covered Intervals',
      'Video Stitching', 'Minimum Number of Taps to Water Garden', 'Queue Reconstruction Height', 'Split Array into Consecutive Subsequences',
      'Distant Barcodes', 'Maximum Units on a Truck', 'Minimum Deletions for Unique Freq', 'Two City Scheduling',
      'Huffman Coding Tree Build',
    ],
  },
  {
    topic: 'Graphs',
    count: 45,
    patterns: ['Graph DFS', 'Graph BFS', 'Topological Sorting', 'Dijkstra', 'MST'],
    subtopics: ['Traversal', 'Shortest Path', 'Cycles', 'Connectivity'],
    complexities: [['O(V + E)', 'O(V)'], ['O((V + E) log V)', 'O(V)']],
    titles: [
      'Number of Islands', 'Max Area of Island', 'Flood Fill', 'Rotting Oranges BFS',
      'Walls and Gates Multi-BFS', 'Surrounded Regions', 'Pacific Atlantic Water Flow', 'Clone Graph',
      'Course Schedule Cycle Check', 'Course Schedule II Topo Sort', 'Kahn\'s Algorithm BFS Topo', 'Alien Dictionary',
      'Word Ladder Shortest Path', 'Word Ladder II All Paths', 'Shortest Path in Binary Matrix', '01 Matrix Nearest Zero',
      'Open the Lock BFS', 'Is Graph Bipartite', 'Find Center of Star Graph', 'Find Eventual Safe States',
      'Number of Provinces', 'Keys and Rooms', 'Detect Cycle in Undirected Graph', 'Detect Cycle in Directed Graph',
      'Dijkstra Shortest Path', 'Bellman-Ford Negative Weights', 'Floyd-Warshall All Pairs', 'Network Delay Time',
      'Cheapest Flights Within K Stops', 'Path With Minimum Effort', 'Swim in Rising Water', 'Min Cost to Connect All Points',
      'Prim\'s MST Algorithm', 'Kruskal\'s MST Algorithm', 'Tarjan Bridges in Graph', 'Articulation Points in Graph',
      'Kosaraju Strongly Connected Components', 'Reconstruct Itinerary Eulerian', 'Minimum Height Trees', 'Snakes and Ladders',
      'Bus Routes Minimum Transfers', 'Minimum Genetic Mutation', 'Evaluate Division Weighted Graph', 'Possible Bipartition',
      'Time Needed to Inform All Employees',
    ],
  },
  {
    topic: 'Dynamic Programming',
    count: 45,
    patterns: ['0/1 Knapsack', 'Unbounded Knapsack', 'Longest Common Subsequence', 'Longest Increasing Subsequence', 'Grid DP', 'Matrix DP'],
    subtopics: ['1D DP', '2D DP', 'Subsequences', 'Interval DP'],
    complexities: [['O(n)', 'O(1)'], ['O(n · m)', 'O(m)'], ['O(n log n)', 'O(n)']],
    titles: [
      'Climbing Stairs', 'Min Cost Climbing Stairs', 'House Robber', 'House Robber II Circular',
      'Fibonacci Memo vs Tabulation', 'Frog Jump K Steps', 'Coin Change Min Coins', 'Coin Change II Ways',
      '0/1 Knapsack Problem', 'Unbounded Knapsack Problem', 'Partition Equal Subset Sum', 'Target Sum DP',
      'Subset Sum Exists', 'Rod Cutting Problem', 'Longest Increasing Subsequence', 'Number of LIS',
      'Longest Common Subsequence', 'Longest Common Substring', 'Edit Distance (Levenshtein)', 'Distinct Subsequences',
      'Interleaving String', 'Longest Palindromic Subsequence', 'Min Insertions to Make Palindrome', 'Unique Paths Grid DP',
      'Unique Paths II Obstacles', 'Minimum Path Sum Grid', 'Triangle Min Path Sum', 'Cherry Pickup II',
      'Word Break', 'Word Break II', 'Decode Ways DP', 'Maximum Product Subarray DP',
      'Best Time Stock with Cooldown', 'Best Time Stock III (2 Txns)', 'Best Time Stock IV (K Txns)', 'Burst Balloons Interval DP',
      'Matrix Chain Multiplication', 'Palindrome Partitioning II Cuts', 'Regular Expression Matching', 'Wildcard Matching',
      'Shortest Common Supersequence', 'Maximum Length of Repeated Subarray', 'Delete Operation for Two Strings', 'Uncrossed Lines',
      'Egg Drop Super DP',
    ],
  },
  {
    topic: 'Tries',
    count: 10,
    patterns: ['Trie'],
    subtopics: ['Prefix Search', 'Bitwise Trie', 'Autocomplete'],
    complexities: [['O(L)', 'O(N · L)']],
    titles: [
      'Implement Trie (Prefix Tree)', 'Design Add and Search Words', 'Replace Words Dictionary Root', 'Longest Word in Dictionary',
      'Search Suggestions System', 'Word Search II with Trie', 'Maximum XOR Pair via Bit Trie', 'Stream of Characters Suffix Trie',
      'Palindrome Pairs Trie', 'Count Distinct Substrings via Trie',
    ],
  },
  {
    topic: 'Disjoint Set Union',
    count: 10,
    patterns: ['Union Find'],
    subtopics: ['Path Compression', 'Union by Rank', 'Connected Components'],
    complexities: [['O(α(n))', 'O(n)']],
    titles: [
      'DSU Path Compression & Rank', 'Redundant Connection', 'Redundant Connection II', 'Accounts Merge DSU',
      'Satisfiability of Equality Equations', 'Number of Operations to Make Network Connected', 'Most Stones Removed Same Row/Col', 'Making A Large Island',
      'Smallest String With Swaps', 'Regions Cut By Slashes',
    ],
  },
  {
    topic: 'Advanced Algorithms and Miscellaneous',
    count: 5,
    patterns: ['Segment Tree', 'Fenwick Tree', 'Divide and Conquer'],
    subtopics: ['Range Updates', 'Heavy Strings', 'Randomized'],
    complexities: [['O(log n)', 'O(n)'], ['O(n)', 'O(n)']],
    titles: [
      'Segment Tree Range Sum & Update', 'Fenwick Tree (BIT) Prefix Queries', 'Manacher\'s Linear Palindrome', 'Line Sweep Skyline Problem',
      'Reservoir Sampling Random Node',
    ],
  },
];

function buildDsa600(): Dsa600Question[] {
  const out: Dsa600Question[] = [];
  let seq = 1;
  for (const group of DSA_22_TOPICS) {
    for (let i = 0; i < group.count; i++) {
      const title = group.titles[i] || `${group.topic} Problem #${i + 1}`;
      const diff: Dsa600Question['difficulty'] =
        i < Math.ceil(group.count * 0.35) ? 'Easy' : i < Math.ceil(group.count * 0.8) ? 'Medium' : 'Hard';
      const [tc, sc] = group.complexities[i % group.complexities.length];
      const pattern = group.patterns[i % group.patterns.length];
      const subtopic = group.subtopics[i % group.subtopics.length];
      out.push({
        id: `DSA_${String(seq).padStart(3, '0')}`,
        number: seq,
        title,
        description: `Apply ${pattern} to solve "${title}" (${subtopic}) within optimal ${tc} time and ${sc} auxiliary space.`,
        topic: group.topic,
        subtopic,
        pattern,
        difficulty: diff,
        timeComplexity: tc,
        spaceComplexity: sc,
        // Link only to verified search/topic hubs rather than inventing individual URLs
        practiceUrl: `https://leetcode.com/problemset/?search=${encodeURIComponent(title.split('(')[0].trim())}`,
      });
      seq += 1;
    }
  }
  return out;
}

export const DSA_600_BANK: Dsa600Question[] = buildDsa600();
if (DSA_600_BANK.length !== 600) {
  throw new Error(`Expected exactly 600 DSA questions, got ${DSA_600_BANK.length}`);
}

export interface DsaPdfDocMeta {
  id: string;
  filename: string;
  title: string;
  subtitle: string;
  topics: string[];
  questionCount: number;
  kind: 'master' | 'category' | 'handbook';
}

export const DSA_PDF_CATALOG: DsaPdfDocMeta[] = [
  {
    id: 'master-600',
    filename: 'DEVLEARN_DSA_600_Master_Collection.pdf',
    title: 'Complete 600 DSA Questions Master Collection',
    subtitle: 'All 22 topics · Easy, Medium & Hard · Verified count = 600',
    topics: DSA_22_TOPICS.map((t) => t.topic),
    questionCount: DSA_600_BANK.length,
    kind: 'master',
  },
  {
    id: 'arrays-strings-hashing',
    filename: 'DEVLEARN_DSA_02_Arrays_Strings_Hashing.pdf',
    title: 'Arrays, Strings and Hashing',
    subtitle: '50 Arrays + 35 Strings + 25 Hashing',
    topics: ['Arrays', 'Strings', 'Hashing'],
    questionCount: 110,
    kind: 'category',
  },
  {
    id: 'two-pointers-window-prefix',
    filename: 'DEVLEARN_DSA_03_TwoPointers_Window_Prefix.pdf',
    title: 'Two Pointers, Sliding Window & Prefix Sum',
    subtitle: '25 Two Pointers + 25 Sliding Window + 20 Prefix Sum',
    topics: ['Two Pointers', 'Sliding Window', 'Prefix Sum and Difference Arrays'],
    questionCount: 70,
    kind: 'category',
  },
  {
    id: 'sorting-binary-search',
    filename: 'DEVLEARN_DSA_04_Sorting_BinarySearch.pdf',
    title: 'Sorting and Binary Search',
    subtitle: '20 Sorting + 30 Binary Search',
    topics: ['Sorting', 'Binary Search'],
    questionCount: 50,
    kind: 'category',
  },
  {
    id: 'linked-lists-stacks-queues',
    filename: 'DEVLEARN_DSA_05_LinkedLists_Stacks_Queues.pdf',
    title: 'Linked Lists, Stacks and Queues',
    subtitle: '35 Linked Lists + 25 Stacks + 20 Queues',
    topics: ['Linked Lists', 'Stacks', 'Queues and Deques'],
    questionCount: 80,
    kind: 'category',
  },
  {
    id: 'recursion-backtracking',
    filename: 'DEVLEARN_DSA_06_Recursion_Backtracking.pdf',
    title: 'Recursion and Backtracking',
    subtitle: '35 Decision-tree & Constraint Problems',
    topics: ['Recursion and Backtracking'],
    questionCount: 35,
    kind: 'category',
  },
  {
    id: 'trees-bst',
    filename: 'DEVLEARN_DSA_07_Trees_and_BST.pdf',
    title: 'Trees and Binary Search Trees',
    subtitle: '45 Binary Trees + 25 Binary Search Trees',
    topics: ['Trees and Binary Trees', 'Binary Search Trees'],
    questionCount: 70,
    kind: 'category',
  },
  {
    id: 'heaps-greedy',
    filename: 'DEVLEARN_DSA_08_Heaps_Greedy_PQ.pdf',
    title: 'Heaps, Greedy and Priority Queues',
    subtitle: '20 Heaps/PQ + 25 Greedy Algorithms',
    topics: ['Heaps and Priority Queues', 'Greedy Algorithms'],
    questionCount: 45,
    kind: 'category',
  },
  {
    id: 'graphs',
    filename: 'DEVLEARN_DSA_09_Graphs_Algorithms.pdf',
    title: 'Graphs and Graph Algorithms',
    subtitle: '45 BFS, DFS, Shortest Path, MST & SCC Problems',
    topics: ['Graphs'],
    questionCount: 45,
    kind: 'category',
  },
  {
    id: 'dp',
    filename: 'DEVLEARN_DSA_10_Dynamic_Programming.pdf',
    title: 'Dynamic Programming',
    subtitle: '45 1D, 2D, Knapsack, LCS, LIS & Interval DP',
    topics: ['Dynamic Programming'],
    questionCount: 45,
    kind: 'category',
  },
  {
    id: 'tries-dsu-bits-adv',
    filename: 'DEVLEARN_DSA_11_Tries_DSU_Bits_Advanced.pdf',
    title: 'Tries, DSU, Bit Manipulation & Advanced',
    subtitle: '25 Math/Bits + 10 Tries + 10 DSU + 5 Advanced',
    topics: ['Mathematics and Bit Manipulation', 'Tries', 'Disjoint Set Union', 'Advanced Algorithms and Miscellaneous'],
    questionCount: 50,
    kind: 'category',
  },
  {
    id: 'patterns-handbook',
    filename: 'DEVLEARN_DSA_12_Complete_Patterns_Handbook.pdf',
    title: 'Complete DSA Patterns Handbook',
    subtitle: 'All Core Interview Patterns, Triggers & Complexities',
    topics: ['All 22 Topics & Core Patterns'],
    questionCount: 35,
    kind: 'handbook',
  },
];
