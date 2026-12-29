import type {
  ArenaGameDef,
  GameChallengeDef,
  GameDifficulty,
  GameDomain,
  SqlTableData,
} from '../types/gameArena';
import { runSafeSqlQuery } from '../lib/sqlSandbox';

const DIFFICULTIES: GameDifficulty[] = ['Beginner', 'Intermediate', 'Advanced'];
const TARGET_PER_TIER = 30;

function seededHash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function deterministicShuffle<T>(arr: T[], seed: string): T[] {
  const out = [...arr];
  let s = seededHash(seed);
  for (let i = out.length - 1; i > 0; i--) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    const j = s % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function tierXp(diff: GameDifficulty, base: number, idx: number): { xp: number; coins: number } {
  const mult = diff === 'Beginner' ? 0.8 : diff === 'Intermediate' ? 1.15 : 1.55;
  const xp = Math.round(base * mult + (idx % 5) * 5);
  return { xp, coins: Math.round(xp * 0.4) };
}

// ---------------------------------------------------------------------------
// REAL-WORLD INTERNET-CURATED KNOWLEDGE BANKS (2025/2026 Industry Standards)
// ---------------------------------------------------------------------------

interface DebugTemplate {
  topic: string;
  lines: string[];
  bugIdx: number;
  fix: string;
  wrong1: string;
  wrong2: string;
  testIn: string;
  testOut: string;
  hint1: string;
  hint2: string;
  hint3: string;
  explanation: string;
}

const DEBUG_BANK: Record<string, DebugTemplate[]> = {
  'code-detective': [
    {
      topic: 'String vs Number Type Coercion',
      lines: ['function cartTotal(price, qty) {', '  const subtotal = price + qty;', '  return subtotal;', '}'],
      bugIdx: 1,
      fix: 'const subtotal = Number(price) * Number(qty);',
      wrong1: 'const subtotal = String(price) + String(qty);',
      wrong2: 'const subtotal = price + parseInt(qty, 10);',
      testIn: '("25", "4")',
      testOut: '100',
      hint1: 'Watch what happens when query parameters arrive as strings instead of numbers.',
      hint2: 'Focus on the arithmetic operator and explicit numeric conversion.',
      hint3: 'A shopping cart total multiplies unit price by quantity after converting both inputs to numbers.',
      explanation: 'API/form inputs often arrive as strings. Using explicit Number() conversion and multiplication prevents string concatenation bugs like "25" + "4" = "254".',
    },
    {
      topic: 'Null Safety on Optional Profile Avatar',
      lines: ['function getAvatar(user) {', '  const url = user.profile.avatarUrl;', '  return url;', '}'],
      bugIdx: 1,
      fix: 'const url = user?.profile?.avatarUrl ?? "/default-avatar.png";',
      wrong1: 'const url = user.profile?.avatarUrl.toLowerCase();',
      wrong2: 'const url = user && user.profile.avatarUrl;',
      testIn: '({ name: "Asha" })',
      testOut: '"/default-avatar.png"',
      hint1: 'New users might not have every nested object populated yet.',
      hint2: 'Look at the line that accesses nested properties directly without checking existence.',
      hint3: 'Combine optional chaining with a nullish coalescing fallback string.',
      explanation: 'Dereferencing missing nested properties throws a TypeError ("White Screen of Death"). Optional chaining (?.) plus ?? safely provides a default fallback.',
    },
    {
      topic: 'Off-by-One Loop Boundary',
      lines: ['function sumArray(nums) {', '  let total = 0;', '  for (let i = 0; i <= nums.length; i++) {', '    total += nums[i];', '  }', '  return total;', '}'],
      bugIdx: 2,
      fix: 'for (let i = 0; i < nums.length; i++) {',
      wrong1: 'for (let i = 1; i <= nums.length; i++) {',
      wrong2: 'for (let i = 0; i < nums.length - 1; i++) {',
      testIn: '[10, 20, 30]',
      testOut: '60',
      hint1: 'Remember zero-based indexing when iterating through arrays.',
      hint2: 'Check the comparison operator controlling when the loop stops.',
      hint3: 'When i equals the array length, nums[i] is undefined, turning total into NaN.',
      explanation: 'Valid indices for length N are 0 to N-1. Using <= reads nums[N] (undefined), making numeric addition evaluate to NaN.',
    },
    {
      topic: 'Async Race Condition Mitigation',
      lines: ['async function saveProfile(payload) {', '  const res = await fetch("/api/profile", { method: "POST", body: JSON.stringify(payload) });', '  return res.json();', '}'],
      bugIdx: 1,
      fix: 'const res = await fetch("/api/profile", { method: "POST", body: JSON.stringify(payload), signal: controller.signal });',
      wrong1: 'const res = fetch("/api/profile", { method: "POST", body: JSON.stringify(payload) });',
      wrong2: 'const res = await fetch("/api/profile", { method: "GET" });',
      testIn: 'Rapid double-click save',
      testOut: 'Older request aborted cleanly',
      hint1: 'Think about what happens when Request 1 takes longer than Request 2.',
      hint2: 'Look at the fetch options object — there is no way to cancel an outdated request.',
      hint3: 'Pass an AbortController signal so superseded network calls can be cancelled.',
      explanation: 'Without request cancellation (AbortController) or sequence tracking, slower older responses can overwrite newer state.',
    },
    {
      topic: 'Floating-Point Currency Rounding',
      lines: ['function isPaidExact(a, b, expected) {', '  return a + b === expected;', '}'],
      bugIdx: 1,
      fix: 'return Math.round((a + b) * 100) === Math.round(expected * 100);',
      wrong1: 'return String(a + b) === String(expected);',
      wrong2: 'return Math.floor(a + b) === Math.floor(expected);',
      testIn: '(0.1, 0.2, 0.3)',
      testOut: 'true',
      hint1: 'Binary IEEE-754 floats cannot represent every decimal fraction exactly.',
      hint2: 'Compare amounts in integer minor units (cents/paise) instead of raw floats.',
      hint3: 'Scale both sides by 100 and round to the nearest integer before checking equality.',
      explanation: 'In IEEE-754 floating point, 0.1 + 0.2 equals 0.30000000000000004. Comparing rounded integer minor units avoids false payment mismatches.',
    },
    {
      topic: 'Array Sort Comparator Bug',
      lines: ['function sortScoresDesc(scores) {', '  return [...scores].sort();', '}'],
      bugIdx: 1,
      fix: 'return [...scores].sort((a, b) => b - a);',
      wrong1: 'return scores.sort((a, b) => a - b);',
      wrong2: 'return [...scores].reverse();',
      testIn: '[9, 100, 25]',
      testOut: '[100, 25, 9]',
      hint1: 'What data type does JavaScript Array.prototype.sort() assume by default?',
      hint2: 'Check whether a numeric comparator function is passed.',
      hint3: 'Provide a comparator subtracting a from b for descending numeric order.',
      explanation: 'Default .sort() compares elements lexicographically as strings, putting "100" before "25". A numeric comparator fixes ordering.',
    },
    {
      topic: 'Closure Loop Variable Capture',
      lines: ['function makeTimers() {', '  const fns = [];', '  for (var i = 0; i < 3; i++) fns.push(() => i);', '  return fns;', '}'],
      bugIdx: 2,
      fix: 'for (let i = 0; i < 3; i++) fns.push(() => i);',
      wrong1: 'for (var i = 0; i <= 3; i++) fns.push(() => i);',
      wrong2: 'for (var i = 0; i < 3; i++) fns.push(i);',
      testIn: 'makeTimers().map(f => f())',
      testOut: '[0, 1, 2]',
      hint1: 'Consider how variable scoping works across loop iterations.',
      hint2: 'Inspect the keyword used to declare the loop index variable.',
      hint3: 'Block-scoped declaration creates a fresh binding per iteration.',
      explanation: 'var is function-scoped, so every closure shares the final value 3. Using let gives each iteration its own lexical binding.',
    },
    {
      topic: 'Immutable React State Update',
      lines: ['function addItem(items, newItem) {', '  items.push(newItem);', '  return items;', '}'],
      bugIdx: 1,
      fix: 'return [...items, newItem];',
      wrong1: 'items.unshift(newItem); return items;',
      wrong2: 'return items.slice(0, -1);',
      testIn: 'React re-render check',
      testOut: 'New array reference emitted',
      hint1: 'How do UI frameworks detect that an array state value changed?',
      hint2: 'Does mutating the existing array produce a new reference?',
      hint3: 'Return a shallow copy containing the existing items plus the new item.',
      explanation: 'React checks object identity (Object.is). Mutating with .push() keeps the same reference and skips re-renders; spreading creates a fresh array.',
    },
    {
      topic: 'Unbounded Cache Memory Leak',
      lines: ['const cache = new Map();', 'function memoGet(key, value) {', '  cache.set(key, value);', '  return cache.get(key);', '}'],
      bugIdx: 2,
      fix: 'if (cache.size >= 500) cache.delete(cache.keys().next().value); cache.set(key, value);',
      wrong1: 'cache.set(key, JSON.stringify(value));',
      wrong2: 'globalThis.cache = cache; cache.set(key, value);',
      testIn: '72-hour production traffic',
      testOut: 'Bounded memory footprint (no OOM)',
      hint1: 'What happens to a Map inside a long-running service after millions of unique keys?',
      hint2: 'There is no eviction policy or max size cap before writing.',
      hint3: 'Evict the oldest key once the map hits a maximum capacity before inserting.',
      explanation: 'Global caches without TTL or LRU/size eviction cause silent memory leaks ending in Kubernetes Exit Code 137 (OOMKilled).',
    },
    {
      topic: 'Missing N+1 Batch Query',
      lines: ['async function listPosts(posts, db) {', '  for (const p of posts) p.author = await db.findUser(p.authorId);', '  return posts;', '}'],
      bugIdx: 1,
      fix: 'const authors = await db.findUsersByIds([...new Set(posts.map(p => p.authorId))]);',
      wrong1: 'for (const p of posts) p.author = await db.findUser(String(p.authorId));',
      wrong2: 'posts.sort((a, b) => a.authorId - b.authorId);',
      testIn: '500 posts page',
      testOut: '2 queries instead of 501',
      hint1: 'Count how many database round trips run when there are 500 posts.',
      hint2: 'The query runs inside a per-item loop instead of once for all IDs.',
      hint3: 'Deduplicate author IDs and fetch them in one batched call.',
      explanation: 'Per-row DB queries inside a loop create the classic N+1 bottleneck. Batching IDs (or SQL JOIN/eager loading) slashes latency dramatically.',
    },
  ],
  'security-puzzle-lab': [
    {
      topic: 'SQL Injection via String Concatenation',
      lines: ['async function findUser(db, email) {', '  const sql = "SELECT id, role FROM users WHERE email = \'" + email + "\'";', '  return db.query(sql);', '}'],
      bugIdx: 1,
      fix: 'return db.query("SELECT id, role FROM users WHERE email = $1", [email]);',
      wrong1: 'const sql = "SELECT * FROM users WHERE email = \'" + email.trim() + "\'";',
      wrong2: 'return db.query(`SELECT id, role FROM users WHERE email = "${email}"`);',
      testIn: "email = \"' OR '1'='1\"",
      testOut: 'Literal match only (0 rows)',
      hint1: 'OWASP A03/Injection: user input must never reshape SQL syntax.',
      hint2: 'Look at how the query string is assembled with the email variable.',
      hint3: 'Use a parameterized placeholder with a separate bound values array.',
      explanation: 'Parameterized queries separate SQL code from untrusted data, neutralizing quote-escape and tautology injection attempts.',
    },
    {
      topic: 'IDOR Broken Access Control (OWASP A01:2025)',
      lines: ['app.get("/api/invoices/:id", async (req, res) => {', '  const inv = await db.getInvoice(req.params.id);', '  res.json(inv);', '});'],
      bugIdx: 1,
      fix: 'const inv = await db.getInvoiceForOwner(req.params.id, req.user.id);',
      wrong1: 'const inv = await db.getInvoice(Number(req.params.id));',
      wrong2: 'res.set("Cache-Control", "no-store"); const inv = await db.getInvoice(req.params.id);',
      testIn: 'User A requests User B invoice',
      testOut: '403/404 denied',
      hint1: 'Authentication confirms who you are; authorization confirms what you own.',
      hint2: 'Notice the database lookup never checks the signed-in user identity.',
      hint3: 'Scope the invoice lookup by both the requested ID and req.user.id.',
      explanation: 'Insecure Direct Object Reference (IDOR) is a leading OWASP A01:2025 Broken Access Control risk. Always verify resource ownership server-side.',
    },
    {
      topic: 'SSRF Cloud Metadata Abuse (OWASP A01:2025)',
      lines: ['app.post("/api/fetch-preview", async (req, res) => {', '  const resp = await fetch(req.body.url);', '  res.send(await resp.text());', '});'],
      bugIdx: 1,
      fix: 'const u = assertSafeExternalHttpsUrl(req.body.url); const resp = await fetch(u.toString());',
      wrong1: 'const resp = await fetch(req.body.url.trim());',
      wrong2: 'const resp = await fetch(req.body.url, { method: "POST" });',
      testIn: 'url = http://169.254.169.254/latest/meta-data/',
      testOut: 'Blocked before outbound request',
      hint1: 'Think about internal cloud endpoints reachable only from the server network.',
      hint2: 'A raw user-supplied URL is passed directly to server-side fetch().',
      hint3: 'Validate URL scheme, allowlisted host, and block loopback/private/link-local IPs before fetching.',
      explanation: 'Unvalidated server-side fetch lets attackers pivot into cloud Instance Metadata Services (169.254.169.254). Allowlist hosts and block private CIDRs.',
    },
    {
      topic: 'Cross-Site Scripting via innerHTML',
      lines: ['function renderComment(el, commentText) {', '  el.innerHTML = "<p>" + commentText + "</p>";', '}'],
      bugIdx: 1,
      fix: 'el.textContent = commentText;',
      wrong1: 'el.innerHTML = commentText.replace("script", "");',
      wrong2: 'el.outerHTML = "<p>" + commentText + "</p>";',
      testIn: '<img src=x onerror=alert(1)>',
      testOut: 'Rendered harmlessly as text',
      hint1: 'Why is assigning raw user content to an HTML sink dangerous?',
      hint2: 'Replacing the word "script" is easily bypassed by event handlers like onerror.',
      hint3: 'Use a text-only DOM property so the browser never parses tags or scripts.',
      explanation: 'textContent encodes characters automatically and never executes embedded HTML/JavaScript payloads.',
    },
    {
      topic: 'Weak Password Hashing Check',
      lines: ['function hashPassword(pwd) {', '  return crypto.createHash("md5").update(pwd).digest("hex");', '}'],
      bugIdx: 1,
      fix: 'const salt = crypto.randomBytes(16).toString("hex"); return salt + ":" + crypto.scryptSync(pwd, salt, 64).toString("hex");',
      wrong1: 'return crypto.createHash("sha1").update(pwd).digest("hex");',
      wrong2: 'return Buffer.from(pwd).toString("base64");',
      testIn: 'Rainbow table defense',
      testOut: 'Unique salted slow KDF hash',
      hint1: 'Fast unsalted digests can be cracked at billions of guesses per second on GPUs.',
      hint2: 'MD5, SHA-1, and Base64 are NOT safe password storage schemes.',
      hint3: 'Use a memory-hard/slow key derivation function with a unique random salt per user.',
      explanation: 'scrypt/bcrypt/Argon2 with per-user random salt resist brute-force and rainbow-table attacks.',
    },
    {
      topic: 'Timing-Unsafe Secret Comparison',
      lines: ['function verifyToken(expected, supplied) {', '  return expected === supplied;', '}'],
      bugIdx: 1,
      fix: 'return expected.length === supplied.length && crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(supplied));',
      wrong1: 'return expected.toLowerCase() === supplied.toLowerCase();',
      wrong2: 'return expected.startsWith(supplied);',
      testIn: 'Timing side-channel test',
      testOut: 'Constant-time comparison',
      hint1: 'Standard string equality exits early on the very first mismatched character.',
      hint2: 'Compare fixed-length byte buffers without leaking match prefix length.',
      hint3: 'Check buffer length first, then invoke crypto.timingSafeEqual.',
      explanation: 'Constant-time equality prevents attackers from deducing secret tokens byte-by-byte through response-time differences.',
    },
    {
      topic: 'Path Traversal Escape Check',
      lines: ['function loadAsset(baseDir, name) {', '  const full = path.join(baseDir, name);', '  return fs.readFileSync(full, "utf8");', '}'],
      bugIdx: 1,
      fix: 'const full = path.resolve(baseDir, name); if (!full.startsWith(path.resolve(baseDir) + path.sep)) throw new Error("Denied");',
      wrong1: 'const full = baseDir + "/" + name;',
      wrong2: 'const full = path.resolve(name);',
      testIn: 'name = "../../etc/passwd"',
      testOut: 'Rejected outside baseDir',
      hint1: 'What happens if a filename contains "../" parent directory sequences?',
      hint2: 'Check where the resolved canonical path actually points before reading.',
      hint3: 'Resolve both paths and enforce a startsWith check ending with path.sep.',
      explanation: 'Canonicalizing with path.resolve and verifying the trailing separator boundary blocks directory traversal escapes.',
    },
    {
      topic: 'Wildcard CORS on Authenticated API',
      lines: ['app.use("/api/private", (req, res, next) => {', '  res.setHeader("Access-Control-Allow-Origin", "*");', '  next();', '});'],
      bugIdx: 1,
      fix: 'if (ALLOWED_ORIGINS.includes(req.headers.origin)) res.setHeader("Access-Control-Allow-Origin", req.headers.origin);',
      wrong1: 'res.setHeader("Access-Control-Allow-Origin", req.headers.origin || "*");',
      wrong2: 'res.setHeader("Access-Control-Allow-Credentials", "true");',
      testIn: 'Evil site cross-origin probe',
      testOut: 'Blocked unless allowlisted',
      hint1: 'Should arbitrary third-party websites be allowed to read private API responses?',
      hint2: 'Check the Access-Control-Allow-Origin header value.',
      hint3: 'Reflect only origins that exist in a strict server-side allowlist.',
      explanation: 'Wildcard or blindly reflected CORS headers expose authenticated endpoints to untrusted web origins.',
    },
  ],
};

// Re-use curated debug templates for logic-builder and debugging-mission with tailored context
const LOGIC_EXTRAS: DebugTemplate[] = [
  {
    topic: 'Inverted Guard Condition',
    lines: ['function canWithdraw(balance, amount) {', '  if (amount > balance) return true;', '  return false;', '}'],
    bugIdx: 1,
    fix: 'if (amount > 0 && amount <= balance) return true;',
    wrong1: 'if (amount >= balance) return true;',
    wrong2: 'if (balance < 0) return true;',
    testIn: '(500, 120)',
    testOut: 'true (and denies 900)',
    hint1: 'Check the direction of the inequality when approving a withdrawal.',
    hint2: 'Also prevent zero or negative withdrawal amounts.',
    hint3: 'Withdrawal is valid only when amount is positive and does not exceed balance.',
    explanation: 'Inverted relational guards are among the most common logic bugs. Boundary checks should enforce both lower (>0) and upper (<=balance) limits.',
  },
  {
    topic: 'Boolean De Morgan Trap',
    lines: ['function shouldReject(isAdmin, isOwner) {', '  return !isAdmin || !isOwner;', '}'],
    bugIdx: 1,
    fix: 'return !isAdmin && !isOwner;',
    wrong1: 'return isAdmin || isOwner;',
    wrong2: 'return !(isAdmin && isOwner);',
    testIn: '(isAdmin: true, isOwner: false)',
    testOut: 'false (allow admin)',
    hint1: 'Should an admin be rejected just because they are not the owner?',
    hint2: 'Recall De Morgan’s law: NOT(A OR B) equals (NOT A) AND (NOT B).',
    hint3: 'Reject only when the user is neither an admin nor the owner.',
    explanation: 'By De Morgan’s law, negating "admin OR owner" yields "!admin && !owner". Using || mistakenly blocks valid admins.',
  },
  {
    topic: 'Duplicate Deduplication Set Bug',
    lines: ['function uniqueCount(arr) {', '  return new Array(arr).length;', '}'],
    bugIdx: 1,
    fix: 'return new Set(arr).size;',
    wrong1: 'return arr.length;',
    wrong2: 'return Object.keys(arr).length;',
    testIn: '["a", "b", "a", "c"]',
    testOut: '3',
    hint1: 'Which built-in collection automatically enforces unique elements?',
    hint2: 'Note how you read the element count from that collection.',
    hint3: 'Construct a Set from the input array and return its size property.',
    explanation: 'Set stores only unique values in O(1) average insert/lookup time, making .size ideal for deduplicated counts.',
  },
  {
    topic: 'Early Return Inside Search Loop',
    lines: ['function containsTarget(list, target) {', '  for (const item of list) {', '    return item === target;', '  }', '  return false;', '}'],
    bugIdx: 2,
    fix: 'if (item === target) return true;',
    wrong1: 'if (item !== target) return false;',
    wrong2: 'return Boolean(item);',
    testIn: '([1, 2, 3], 3)',
    testOut: 'true',
    hint1: 'Trace what happens on the very first loop iteration when item !== target.',
    hint2: 'The function exits immediately instead of scanning the remaining elements.',
    hint3: 'Only return true inside the loop upon a match; let false return after the loop ends.',
    explanation: 'Returning unconditionally inside a search loop ignores every element after index 0. Guard the return with an equality condition.',
  },
];

// ---------------------------------------------------------------------------
// SEQUENCE BUILDER REAL-WORLD PIPELINE BANKS
// ---------------------------------------------------------------------------

interface SequenceTemplate {
  topic: string;
  briefing: string;
  steps: Array<{ id: string; label: string; detail: string }>; // in CORRECT order!
  hint1: string;
  hint2: string;
  hint3: string;
  explanation: string;
}

const SEQUENCE_BANK: Record<string, SequenceTemplate[]> = {
  'algorithm-quest': [
    {
      topic: 'Binary Search Execution Flow',
      briefing: 'Order the exact steps for a bug-free binary search on a sorted array.',
      steps: [
        { id: 's1', label: 'Initialize low = 0, high = n - 1', detail: 'Set search window boundaries' },
        { id: 's2', label: 'Compute mid = low + Math.floor((high - low) / 2)', detail: 'Avoid integer overflow' },
        { id: 's3', label: 'Compare arr[mid] with target', detail: 'Return mid immediately on match' },
        { id: 's4', label: 'Discard half the remaining range', detail: 'Move low = mid+1 or high = mid-1' },
      ],
      hint1: 'What must be established before inspecting the midpoint?',
      hint2: 'You cannot halve the range until after comparing against the target.',
      hint3: 'Initialize bounds → compute overflow-safe midpoint → compare → shrink search window.',
      explanation: 'Binary search halves the search space each iteration for O(log n) runtime.',
    },
    {
      topic: 'Graph BFS Shortest Path',
      briefing: 'Sequence Breadth-First Search steps to compute shortest unweighted path.',
      steps: [
        { id: 's1', label: 'Enqueue start node & mark visited', detail: 'Seed FIFO queue' },
        { id: 's2', label: 'Dequeue front node u', detail: 'Explore layer by layer' },
        { id: 's3', label: 'Inspect each unvisited neighbor v', detail: 'Prevent infinite cycles' },
        { id: 's4', label: 'Mark v visited, set parent, enqueue v', detail: 'Record shortest-path edge' },
      ],
      hint1: 'Start with a FIFO queue containing the origin.',
      hint2: 'Only dequeue before exploring neighbors.',
      hint3: 'Seed queue → dequeue → check unvisited neighbors → mark and enqueue.',
      explanation: 'BFS visits nodes in non-decreasing distance from the start, guaranteeing shortest unweighted paths.',
    },
    {
      topic: 'Dynamic Programming Problem Strategy',
      briefing: 'Arrange the systematic DP design steps.',
      steps: [
        { id: 's1', label: 'Define subproblem state dp[i]', detail: 'State exact meaning clearly' },
        { id: 's2', label: 'Write recurrence transition', detail: 'Relate state to smaller states' },
        { id: 's3', label: 'Initialize base cases', detail: 'Anchor smallest subproblems' },
        { id: 's4', label: 'Iterate in topological order & return answer', detail: 'Fill table bottom-up' },
      ],
      hint1: 'You cannot write a transition before defining what a cell means.',
      hint2: 'Base cases anchor the recurrence before running loops.',
      hint3: 'Define state → write recurrence → base cases → compute table.',
      explanation: 'Clear state definition and transition prevent off-by-one and missing-base-case DP failures.',
    },
  ],
  'rag-explorer': [
    {
      topic: 'Production Hybrid RAG Pipeline',
      briefing: 'Order a modern production RAG pipeline from raw documents to grounded answer.',
      steps: [
        { id: 's1', label: 'Semantic / Hierarchical Chunking', detail: 'Preserve context boundaries' },
        { id: 's2', label: 'Hybrid Retrieval (BM25 + Dense Vectors)', detail: 'Combine exact & semantic recall' },
        { id: 's3', label: 'Cross-Encoder Reranking (Top N → Top K)', detail: 'Boost precision dramatically' },
        { id: 's4', label: 'Grounded Generation + Faithfulness Check', detail: 'Cite sources & verify claims' },
      ],
      hint1: 'Before searching, documents must be split cleanly into meaningful units.',
      hint2: 'Recall happens before precision filtering.',
      hint3: 'Chunking → hybrid retrieval → reranking → grounded answer with citations.',
      explanation: 'Modern production RAG pairs sparse+dense retrieval with cross-encoder reranking before generating cited responses.',
    },
    {
      topic: 'RAG Evaluation Triad Workflow',
      briefing: 'Order the evaluation steps when validating a new embedding or chunking update.',
      steps: [
        { id: 's1', label: 'Curate Golden Dataset (100–500 queries)', detail: 'Capture real student questions' },
        { id: 's2', label: 'Measure Context Relevance / Recall', detail: 'Check retriever quality first' },
        { id: 's3', label: 'Evaluate Groundedness / Faithfulness', detail: 'Detect hallucinations vs context' },
        { id: 's4', label: 'Gate CI/CD Release on Regression Score', detail: 'Prevent silent quality drops' },
      ],
      hint1: 'You need a repeatable benchmark before comparing metrics.',
      hint2: 'Retrieval quality is measured upstream of answer faithfulness.',
      hint3: 'Golden dataset → retrieval recall → groundedness → CI/CD regression gate.',
      explanation: 'Unlike unit tests, probabilistic LLM pipelines rely on continuous golden-set evaluation across retrieval and generation.',
    },
  ],
  'ai-agent-mission': [
    {
      topic: 'ReAct Agent Execution Cycle',
      briefing: 'Sequence the safe ReAct (Reason + Act) agent loop with human guardrails.',
      steps: [
        { id: 's1', label: 'Analyze goal & formulate thought', detail: 'Decide if external tool is needed' },
        { id: 's2', label: 'Validate structured tool JSON schema', detail: 'Enforce strict parameter bounds' },
        { id: 's3', label: 'Execute sandboxed tool call', detail: 'Observe real returned data' },
        { id: 's4', label: 'Verify result & synthesize response', detail: 'Respect max-step & cost budget' },
      ],
      hint1: 'An agent must think before choosing a tool.',
      hint2: 'Validate tool parameters before calling external systems.',
      hint3: 'Thought → schema validation → sandboxed execution → verified synthesis.',
      explanation: 'Schema validation, sandboxing, and step budgets stop silent failures and runaway token costs in production agents.',
    },
  ],
  'devops-pipeline-builder': [
    {
      topic: 'Shift-Left Secure CI/CD Pipeline',
      briefing: 'Arrange the modern CI/CD stages from commit to production rollout.',
      steps: [
        { id: 's1', label: 'Lint, Typecheck & Unit Tests', detail: 'Fast feedback on every PR' },
        { id: 's2', label: 'IaC & Container Vulnerability Scan', detail: 'Checkov / Trivy shift-left gate' },
        { id: 's3', label: 'Build Immutable Signed Image', detail: 'Tag by commit SHA, never :latest' },
        { id: 's4', label: 'Canary Deploy with SLO Rollback', detail: 'Promote safely using error budgets' },
      ],
      hint1: 'Fastest code checks always run first.',
      hint2: 'Scan artifacts before releasing them to production.',
      hint3: 'Lint/Test → Security Scan → Immutable Build → Canary Deploy.',
      explanation: 'Failing fast on lint/tests and scanning before canary rollout catches defects early with minimal blast radius.',
    },
  ],
  'container-quest': [
    {
      topic: 'Kubernetes Troubleshooting Stack',
      briefing: 'Order the golden top-down K8s triage sequence from workload to cloud.',
      steps: [
        { id: 's1', label: 'Inspect Pod Status & Events', detail: 'kubectl describe pod' },
        { id: 's2', label: 'Read Previous Container Logs', detail: 'Check CrashLoopBackOff or Exit 137' },
        { id: 's3', label: 'Verify CoreDNS & NetworkPolicies', detail: 'Test service-to-service routing' },
        { id: 's4', label: 'Check Node Pressure & Control Plane', detail: 'DiskPressure, MemoryPressure, kubelet' },
      ],
      hint1: 'Start closest to the failing application before zooming out to nodes.',
      hint2: 'Pod events reveal scheduling issues before reading container crash logs.',
      hint3: 'Pod events → container logs → DNS/network → node & cluster health.',
      explanation: 'Structured stack-based triage prevents random config edits during high-pressure Kubernetes outages.',
    },
  ],
  'robotics-mission': [
    {
      topic: 'ROS 2 + PLC Smart Factory Handoff',
      briefing: 'Sequence the safe collaboration loop between an AMR running ROS 2 and a factory PLC.',
      steps: [
        { id: 's1', label: 'ROS 2 SLAM navigates AMR to dock', detail: 'High-level obstacle avoidance' },
        { id: 's2', label: 'Verify Hardware Safety Interlocks', detail: 'Deterministic PLC e-stop check' },
        { id: 's3', label: 'Handshake via OPC UA / Modbus TCP', detail: 'Authorize robot arm motion' },
        { id: 's4', label: 'Execute PID Torque/Position Tracking', detail: 'Smooth ros2_control trajectory' },
      ],
      hint1: 'The mobile robot must arrive before industrial handoff begins.',
      hint2: 'Safety PLC verification must precede granting motion permission.',
      hint3: 'SLAM dock → safety PLC check → OPC UA handshake → PID joint tracking.',
      explanation: 'Combining ROS 2 modularity with deterministic PLCs and closed-loop PID keeps cobots safe and precise.',
    },
  ],
};

// ---------------------------------------------------------------------------
// ARCHITECTURE / DRAG-AND-DROP BOARD BANKS
// ---------------------------------------------------------------------------

interface ArchTemplate {
  topic: string;
  briefing: string;
  slots: Array<{ id: string; label: string }>;
  items: Array<{ id: string; label: string; tag: string }>;
  mapping: Record<string, string[]>;
  hint1: string;
  hint2: string;
  hint3: string;
  explanation: string;
}

const ARCH_BANK: Record<string, ArchTemplate[]> = {
  'system-design-challenge': [
    {
      topic: 'High-Traffic Flash Sale Architecture',
      briefing: 'Assign the ideal component to each architectural layer to survive 100k req/sec spikes.',
      slots: [
        { id: 'edge', label: 'Edge Traffic Protection' },
        { id: 'cache', label: 'Hot Inventory Read Layer' },
        { id: 'queue', label: 'Async Order Buffer' },
        { id: 'db', label: 'ACID Source of Truth' },
      ],
      items: [
        { id: 'i_cdn', label: 'CDN + Rate Limiter', tag: 'edge' },
        { id: 'i_redis', label: 'Redis In-Memory Cache', tag: 'cache' },
        { id: 'i_kafka', label: 'Kafka Event Queue', tag: 'queue' },
        { id: 'i_pg', label: 'PostgreSQL Primary', tag: 'db' },
      ],
      mapping: { edge: ['i_cdn'], cache: ['i_redis'], queue: ['i_kafka'], db: ['i_pg'] },
      hint1: 'Block abusive traffic at the outermost layer before it touches app servers.',
      hint2: 'Decouple bursty order writes from the relational database.',
      hint3: 'Edge rate limiter → Redis cache → Kafka buffer → PostgreSQL ACID store.',
      explanation: 'Edge throttling, caching, async queuing, and ACID persistence absorb massive bursts without losing orders.',
    },
  ],
  'dashboard-builder': [
    {
      topic: 'Executive KPI Dashboard Layout',
      briefing: 'Map each metric need to its clearest visual chart type.',
      slots: [
        { id: 'kpi', label: 'Single Headline Target' },
        { id: 'trend', label: '12-Month Revenue Trend' },
        { id: 'comp', label: 'Category Revenue Compare' },
        { id: 'dist', label: 'Latency Outlier Spread' },
      ],
      items: [
        { id: 'c_card', label: 'KPI Summary Card', tag: 'kpi' },
        { id: 'c_line', label: 'Line Chart', tag: 'trend' },
        { id: 'c_bar', label: 'Horizontal Bar Chart', tag: 'comp' },
        { id: 'c_box', label: 'Box / Histogram Plot', tag: 'dist' },
      ],
      mapping: { kpi: ['c_card'], trend: ['c_line'], comp: ['c_bar'], dist: ['c_box'] },
      hint1: 'Continuous time changes belong on a connected axis.',
      hint2: 'Use distribution charts to expose skew and tail outliers.',
      hint3: 'Headline → Card; Time → Line; Categories → Bar; Spread → Box/Histogram.',
      explanation: 'Matching visual encoding to data type accelerates decision-making and reduces misinterpretation.',
    },
  ],
  'neural-network-builder': [
    {
      topic: 'Deep Learning Layer Architecture',
      briefing: 'Place the right neural building block into each pipeline slot.',
      slots: [
        { id: 'feat', label: 'Spatial Feature Extraction' },
        { id: 'norm', label: 'Training Stability Layer' },
        { id: 'reg', label: 'Overfitting Prevention' },
        { id: 'out', label: 'Multi-Class Probabilities' },
      ],
      items: [
        { id: 'n_conv', label: 'Conv2D + ReLU', tag: 'feat' },
        { id: 'n_bn', label: 'BatchNorm / LayerNorm', tag: 'norm' },
        { id: 'n_drop', label: 'Dropout Layer', tag: 'reg' },
        { id: 'n_soft', label: 'Softmax Head', tag: 'out' },
      ],
      mapping: { feat: ['n_conv'], norm: ['n_bn'], reg: ['n_drop'], out: ['n_soft'] },
      hint1: 'Normalize activations to stabilize gradients during training.',
      hint2: 'Output probabilities summing to 1 come from a specific final activation.',
      hint3: 'Features → Conv2D; Stability → Norm; Regularization → Dropout; Probabilities → Softmax.',
      explanation: 'Each layer solves a distinct problem: feature learning, gradient stability, generalization, and probability calibration.',
    },
  ],
  'network-defense-simulator': [
    {
      topic: 'Zero-Trust Cloud Defense Blueprint',
      briefing: 'Position each defensive control in its OWASP 2025 Zero-Trust zone.',
      slots: [
        { id: 'perim', label: 'Public Web Perimeter' },
        { id: 'meta', label: 'Cloud Metadata Protection' },
        { id: 'iam', label: 'Workload Identity Scope' },
        { id: 'siem', label: 'Logging & Alerting (A09:2025)' },
      ],
      items: [
        { id: 'd_waf', label: 'WAF + Strict TLS', tag: 'perim' },
        { id: 'd_imds', label: 'IMDSv2 Token Hop Limit = 1', tag: 'meta' },
        { id: 'd_oidc', label: 'Scoped OIDC Ephemeral Role', tag: 'iam' },
        { id: 'd_siem', label: 'Cloud SIEM Anomaly Alerts', tag: 'siem' },
      ],
      mapping: { perim: ['d_waf'], meta: ['d_imds'], iam: ['d_oidc'], siem: ['d_siem'] },
      hint1: 'Think specifically about stopping SSRF-to-metadata credential theft.',
      hint2: 'Eliminate long-lived wildcard keys using short-lived identity federation.',
      hint3: 'Edge → WAF; Metadata → IMDSv2; Identity → OIDC; Detection → SIEM.',
      explanation: 'Layered Zero-Trust controls defend against OWASP A01/A02/A09:2025 risks from perimeter to identity and audit logging.',
    },
  ],
  'cloud-architect-challenge': [
    {
      topic: 'Multi-AZ Resilient Cloud Stack',
      briefing: 'Place each managed cloud component into its resilience tier.',
      slots: [
        { id: 'dns', label: 'Global Failover Routing' },
        { id: 'lb', label: 'Cross-Zone Traffic Split' },
        { id: 'store', label: 'Immutable Encrypted Backups' },
        { id: 'iac', label: 'Drift-Free Provisioning' },
      ],
      items: [
        { id: 'cl_dns', label: 'Health-Checked DNS Failover', tag: 'dns' },
        { id: 'cl_alb', label: 'Application Load Balancer', tag: 'lb' },
        { id: 'cl_obj', label: 'Versioned Object Storage (Private)', tag: 'store' },
        { id: 'cl_tf', label: 'Terraform + Checkov CI Gate', tag: 'iac' },
      ],
      mapping: { dns: ['cl_dns'], lb: ['cl_alb'], store: ['cl_obj'], iac: ['cl_tf'] },
      hint1: 'Infrastructure drift is prevented by declarative version-controlled code.',
      hint2: 'Backups require versioning and strict private access blocks.',
      hint3: 'Global → DNS; Zone Split → ALB; Backups → Private Versioned Bucket; IaC → Terraform+Checkov.',
      explanation: 'Combining Multi-AZ routing, private encrypted storage, and scanned IaC builds resilient, audit-ready cloud stacks.',
    },
  ],
  'circuit-builder': [
    {
      topic: 'Embedded Power & Sensor Conditioning Board',
      briefing: 'Match each electrical component to its functional circuit stage.',
      slots: [
        { id: 'reg', label: '5V → 3.3V Logic Rail' },
        { id: 'prot', label: 'Reverse Polarity Guard' },
        { id: 'flt', label: 'High-Frequency Noise Filter' },
        { id: 'adc', label: 'MCU Sensor Digitization' },
      ],
      items: [
        { id: 'e_ldo', label: 'Low-Dropout Regulator', tag: 'reg' },
        { id: 'e_dio', label: 'Schottky Protection Diode', tag: 'prot' },
        { id: 'e_cap', label: '0.1µF Decoupling Capacitor', tag: 'flt' },
        { id: 'e_adc', label: 'RC Anti-Alias + ADC Input', tag: 'adc' },
      ],
      mapping: { reg: ['e_ldo'], prot: ['e_dio'], flt: ['e_cap'], adc: ['e_adc'] },
      hint1: 'Place decoupling capacitors right next to IC supply pins.',
      hint2: 'Protect the rail before the regulator from backwards wiring.',
      hint3: 'Voltage step-down → LDO; Polarity → Diode; Noise → Cap; Analog read → RC+ADC.',
      explanation: 'Proper protection, regulation, decoupling, and anti-aliasing prevent resets and noisy sensor readings.',
    },
  ],
  'mechanical-design-quest': [
    {
      topic: 'Robotic Actuator Drivetrain Layout',
      briefing: 'Assign each mechanical subsystem to achieve high torque and low backlash.',
      slots: [
        { id: 'src', label: 'Compact High-RPM Driver' },
        { id: 'red', label: 'Zero-Backlash Torque Boost' },
        { id: 'supp', label: 'Combined Axial/Radial Load' },
        { id: 'fb', label: 'Joint Angle Feedback' },
      ],
      items: [
        { id: 'm_bldc', label: 'Brushless DC Motor', tag: 'src' },
        { id: 'm_harm', label: 'Harmonic Drive Gearbox', tag: 'red' },
        { id: 'm_bear', label: 'Crossed Roller Bearing', tag: 'supp' },
        { id: 'm_enc', label: 'Absolute Magnetic Encoder', tag: 'fb' },
      ],
      mapping: { src: ['m_bldc'], red: ['m_harm'], supp: ['m_bear'], fb: ['m_enc'] },
      hint1: 'High precision robot arms need minimal play between teeth.',
      hint2: 'Closed-loop PID requires knowing exact joint position even after reboot.',
      hint3: 'Driver → BLDC; Reduction → Harmonic Drive; Load → Crossed Roller; Feedback → Encoder.',
      explanation: 'Industrial actuators pair compact BLDC motors with harmonic reducers, rigid bearings, and absolute encoders.',
    },
  ],
};

// ---------------------------------------------------------------------------
// SCENARIO SIMULATOR REAL-WORLD BANKS
// ---------------------------------------------------------------------------

interface ScenarioTemplate {
  topic: string;
  context: string;
  artifactType: GameChallengeDef['artifactType'];
  artifact: string[];
  metrics: Array<{ label: string; value: string; tone: 'good' | 'warn' | 'bad' }>;
  correct: { label: string; detail: string };
  wrong1: { label: string; detail: string };
  wrong2: { label: string; detail: string };
  hint1: string;
  hint2: string;
  hint3: string;
  explanation: string;
}

const SCENARIO_BANK: Record<string, ScenarioTemplate[]> = {
  'data-detective': [
    {
      topic: 'Silent Duplicate Join Inflation',
      context: 'Revenue dashboard spiked 3x overnight after adding a customer_tags JOIN.',
      artifactType: 'dataset',
      artifact: ['orders rows: 10,000', 'joined rows: 31,400', 'tags per customer: 1–5'],
      metrics: [{ label: 'Reported Rev', value: '3.14×', tone: 'bad' }, { label: 'Actual Orders', value: '10k', tone: 'good' }, { label: 'Null IDs', value: '0%', tone: 'good' }],
      correct: { label: 'Pre-aggregate or deduplicate tags before joining', detail: 'Restore 1-to-1 join cardinality' },
      wrong1: { label: 'Double the ad budget immediately', detail: 'Assume organic demand surge' },
      wrong2: { label: 'Drop the orders table and re-import', detail: 'Risk losing transactional history' },
      hint1: 'Compare the row count before and after the JOIN.',
      hint2: 'One-to-many joins multiply metric sums across repeated rows.',
      hint3: 'Ensure the lookup table has unique keys per customer before summing revenue.',
      explanation: 'Fan-out joins inflate sums whenever the right-hand table has multiple matches per key.',
    },
    {
      topic: 'Missingness Not At Random (MNAR)',
      context: 'Income field is blank for 42% of survey respondents, mostly high-earners.',
      artifactType: 'dataset',
      artifact: ['Missing rate: 42%', 'Observed mean: $48k', 'Device price proxy: Premium'],
      metrics: [{ label: 'Missing', value: '42%', tone: 'bad' }, { label: 'Bias Risk', value: 'High', tone: 'bad' }, { label: 'Rows', value: '18,200', tone: 'good' }],
      correct: { label: 'Add a missingness indicator flag & evaluate sensitivity', detail: 'Avoid blind mean imputation bias' },
      wrong1: { label: 'Delete all 42% incomplete rows', detail: 'Severely skew population sample' },
      wrong2: { label: 'Fill every blank with $0', detail: 'Distort income distribution artificially' },
      hint1: 'Ask whether missingness correlates with the hidden value itself.',
      hint2: 'Blindly deleting or zero-filling creates systematic selection bias.',
      hint3: 'Preserve the signal of missingness while checking sensitivity with proxy variables.',
      explanation: 'MNAR data carries information in the absence itself. Indicator flags and sensitivity analysis preserve analytical honesty.',
    },
  ],
  'statistics-master': [
    {
      topic: 'A/B Test Peeking Error',
      context: 'PM wants to ship Feature B on Day 2 because p-value hit 0.04 transiently.',
      artifactType: 'metrics',
      artifact: ['Planned duration: 14 days (n=20,000)', 'Current sample: Day 2 (n=1,800)', 'Day 2 p-value: 0.04'],
      metrics: [{ label: 'Sample Done', value: '9%', tone: 'bad' }, { label: 'Alpha', value: '0.05', tone: 'warn' }, { label: 'Power', value: '24%', tone: 'bad' }],
      correct: { label: 'Wait until the full pre-registered sample completes', detail: 'Prevent inflated false-positive rate' },
      wrong1: { label: 'Ship immediately because p < 0.05', detail: 'Stop test early' },
      wrong2: { label: 'Lower sample target to 500 users', detail: 'Increase random variance further' },
      hint1: 'Repeatedly checking p-values before reaching target n inflates Type I error.',
      hint2: 'Check the statistical power achieved at only 9% of planned traffic.',
      hint3: 'Respect the pre-registered sample size (or use sequential testing bounds).',
      explanation: 'Peeking at underpowered early results can raise false-positive rates above 25% even when no real lift exists.',
    },
  ],
  'ml-model-lab': [
    {
      topic: 'Extreme Class Imbalance Evaluation',
      context: 'Fraud detector achieves 99.6% accuracy on a dataset with 0.4% fraud.',
      artifactType: 'metrics',
      artifact: ['Dataset: 100,000 txns', 'Actual fraud: 400', 'Model predicts ALL non-fraud'],
      metrics: [{ label: 'Accuracy', value: '99.6%', tone: 'good' }, { label: 'Recall', value: '0%', tone: 'bad' }, { label: 'PR-AUC', value: '0.004', tone: 'bad' }],
      correct: { label: 'Optimize PR-AUC, Recall & class-weighted loss', detail: 'Catch actual fraud cases' },
      wrong1: { label: 'Deploy to production — 99.6% is elite', detail: 'Trust raw accuracy' },
      wrong2: { label: 'Increase learning rate 10x', detail: 'Ignore metric mismatch' },
      hint1: 'How accurate is a dummy model that always says "not fraud"?',
      hint2: 'Look directly at Recall for the minority class.',
      hint3: 'Replace raw accuracy with Precision-Recall AUC and cost-sensitive thresholds.',
      explanation: 'On imbalanced tasks, accuracy hides total failure on rare critical events. PR-AUC and recall measure true detection value.',
    },
  ],
  'prompt-master': [
    {
      topic: 'Strict JSON Structured Output Guard',
      context: 'Downstream payment UI crashes whenever the LLM wraps JSON in conversational prose.',
      artifactType: 'prompt',
      artifact: ['Output: "Sure! Here is your JSON: { ... } Hope this helps!"', 'Parser error: Unexpected token S'],
      metrics: [{ label: 'Parse Fail', value: '18%', tone: 'bad' }, { label: 'Latency', value: '1.2s', tone: 'good' }, { label: 'Retries', value: '3×', tone: 'warn' }],
      correct: { label: 'Enforce native schema/JSON mode + server-side Zod check', detail: 'Deterministic typed contract' },
      wrong1: { label: 'Write "Please be super neat!" in capitals', detail: 'Rely solely on polite wording' },
      wrong2: { label: 'Increase temperature to 1.4', detail: 'Add more output randomness' },
      hint1: 'Prompt wording alone rarely guarantees 100% strict syntax.',
      hint2: 'Combine structured decoding with validation at your API boundary.',
      hint3: 'Use native JSON schema mode plus Zod parsing and safe fallback.',
      explanation: 'Production AI treats outputs as typed contracts enforced by structured modes and runtime validators.',
    },
  ],
  'ai-ethics-detective': [
    {
      topic: 'Hiring Model Disparate Impact Audit',
      context: 'Resume screener selects 62% of Group A but only 31% of Group B.',
      artifactType: 'metrics',
      artifact: ['Four-Fifths Ratio: 0.50 (below 0.80 threshold)', 'Proxy feature: postal_code'],
      metrics: [{ label: 'Impact Ratio', value: '0.50', tone: 'bad' }, { label: 'Threshold', value: '0.80', tone: 'warn' }, { label: 'Audit Status', value: 'Flagged', tone: 'bad' }],
      correct: { label: 'Pause auto-rejection, remove proxy features & add human review', detail: 'Audit fairness across subgroups' },
      wrong1: { label: 'Hide subgroup metrics from the dashboard', detail: 'Ignore disparate impact' },
      wrong2: { label: 'Train longer on the same biased labels', detail: 'Amplify historical skew' },
      hint1: 'Check how the selection ratio compares against the 0.80 fairness guideline.',
      hint2: 'Notice which feature acts as a socioeconomic or demographic proxy.',
      hint3: 'Suspend autonomous rejection, audit proxy features, and institute human-in-the-loop oversight.',
      explanation: 'Historical proxies like postal codes can encode unfair bias. Pause automated decisions and remediate transparently.',
    },
  ],
  'cyber-defense-arena': [
    {
      topic: 'OWASP A02:2025 Public Bucket Exposure',
      context: 'CSPM alerts that a backup storage bucket turned publicly readable after a manual console edit.',
      artifactType: 'logs',
      artifact: ['Event: PutBucketPolicy -> Principal: "*"', 'IAM Alert: 120 external GET requests', 'Safe Learning Lab'],
      metrics: [{ label: 'Exposure', value: 'Public', tone: 'bad' }, { label: 'Severity', value: 'Critical', tone: 'bad' }, { label: 'Drift', value: 'Yes', tone: 'bad' }],
      correct: { label: 'Enable BlockPublicAccess, revoke tokens & alert SOC', detail: 'Contain exposure & check access logs' },
      wrong1: { label: 'Wait until next monthly security review', detail: 'Leave backups public' },
      wrong2: { label: 'Delete the audit logs to clear alerts', detail: 'Destroy forensic evidence' },
      hint1: 'First priority is stopping ongoing unauthorized reads immediately.',
      hint2: 'Preserve forensic logs rather than clearing them.',
      hint3: 'Block public access immediately, rotate exposed credentials, and review GET audit trails.',
      explanation: 'Immediate containment + credential rotation + forensic log review form the core OWASP A02:2025 cloud defense response.',
    },
  ],
  'phishing-detective': [
    {
      topic: 'Lookalike Domain + Urgency Social Engineering',
      context: 'Fictional IT alert demands password reset within 10 minutes via a lookalike link.',
      artifactType: 'email',
      artifact: ['From: security@dev1earn-support.example', 'Link: http://login-verify.example/reset', 'SPF/DKIM: FAIL'],
      metrics: [{ label: 'SPF/DKIM', value: 'FAIL', tone: 'bad' }, { label: 'Domain', value: 'Typosquat', tone: 'bad' }, { label: 'Urgency', value: 'Extreme', tone: 'warn' }],
      correct: { label: 'Quarantine email & report via official IT channel', detail: 'Do not click link or share credentials' },
      wrong1: { label: 'Click link to verify if your password expired', detail: 'Risk credential harvesting' },
      wrong2: { label: 'Reply asking if the email is real', detail: 'Confirm active target mailbox' },
      hint1: 'Examine the sender domain character by character (digit 1 vs letter l).',
      hint2: 'Check the authentication header status.',
      hint3: 'Quarantine and verify out-of-band without clicking or replying.',
      explanation: 'Lookalike domains, failed SPF/DKIM, and manufactured urgency are classic phishing indicators.',
    },
  ],
  'incident-response-mission': [
    {
      topic: 'Compromised K8s Workload Identity Containment',
      context: 'Fictional alert: prod service account is querying cloud metadata abnormally.',
      artifactType: 'logs',
      artifact: ['Pod: api-v3-7d9c', 'Action:sts:GetCallerIdentity from external IP', 'Safe Learning Lab'],
      metrics: [{ label: 'Anomaly', value: 'High', tone: 'bad' }, { label: 'Tokens', value: 'Active', tone: 'bad' }, { label: 'Pod', value: 'Live', tone: 'warn' }],
      correct: { label: 'Cordon/drain pod, revoke STS tokens & enforce IMDSv2', detail: 'Contain laterally without wiping evidence' },
      wrong1: { label: 'Reboot entire cluster immediately', detail: 'Destroy forensics & cause total outage' },
      wrong2: { label: 'Grant admin role to inspect logs faster', detail: 'Violate least privilege' },
      hint1: 'Isolate the blast radius while keeping forensic artifacts intact.',
      hint2: 'Temporarily stolen credentials remain dangerous until revoked.',
      hint3: 'Isolate pod → revoke active sessions/tokens → block metadata abuse.',
      explanation: 'Containment + token revocation + preserving forensic logs stops lateral movement cleanly.',
    },
  ],
  'troubleshooting-mission': [
    {
      topic: 'Kubernetes Exit Code 137 (OOMKilled)',
      context: 'Payment worker restarts every 4 minutes under peak load.',
      artifactType: 'logs',
      artifact: ['Last State: Terminated', 'Reason: OOMKilled', 'Exit Code: 137', 'Memory Limit: 256Mi'],
      metrics: [{ label: 'Restarts', value: '18/hr', tone: 'bad' }, { label: 'Exit Code', value: '137', tone: 'bad' }, { label: 'CPU', value: '22%', tone: 'good' }],
      correct: { label: 'Profile memory leak & right-size memory request/limit', detail: 'Resolve Linux kernel OOM kill' },
      wrong1: { label: 'Triple CPU limits only', detail: 'Leaves memory cap unchanged' },
      wrong2: { label: 'Disable readiness probes', detail: 'Send traffic to crashing pods' },
      hint1: 'What does Linux Exit Code 137 (128 + 9 SIGKILL) indicate in Kubernetes?',
      hint2: 'CPU utilization is fine — check the memory constraint.',
      hint3: 'Profile heap growth and adjust container memory limits/requests.',
      explanation: 'Exit Code 137 with OOMKilled means the container breached its cgroup memory limit.',
    },
  ],
  'ui-design-challenge': [
    {
      topic: 'WCAG 2.2 AA Touch Target & Focus Audit',
      context: 'Mobile icon buttons are 16×16px with no visible keyboard focus outline.',
      artifactType: 'ui_audit',
      artifact: ['Button size: 16×16 CSS px', 'WCAG 2.2 SC 2.5.8 minimum: 24×24px', 'Focus outline: none'],
      metrics: [{ label: 'Target Size', value: '16px', tone: 'bad' }, { label: 'Contrast', value: '2.9:1', tone: 'bad' }, { label: 'Focus Ring', value: 'Hidden', tone: 'bad' }],
      correct: { label: 'Expand targets to ≥24×24px, restore focus ring & boost contrast to 4.5:1', detail: 'Meet WCAG 2.2 AA' },
      wrong1: { label: 'Shrink font size to fit more icons', detail: 'Worsens mobile mis-clicks' },
      wrong2: { label: 'Keep outline: none for minimalist aesthetic', detail: 'Blocks keyboard users' },
      hint1: 'Check WCAG 2.2 minimum target size (SC 2.5.8) and text contrast.',
      hint2: 'Keyboard users lose all orientation when focus rings are removed.',
      hint3: 'Use ≥24×24px touch areas, crisp visible focus rings, and ≥4.5:1 text contrast.',
      explanation: 'WCAG 2.2 AA accessibility improves usability for keyboard, low-vision, and mainstream mobile users alike.',
    },
  ],
  'ux-detective': [
    {
      topic: 'WCAG 2.2 Redundant Entry Form Drop-Off',
      context: '61% of users abandon checkout when Step 3 asks them to re-type their address.',
      artifactType: 'ui_audit',
      artifact: ['Step 1: Billing address entered', 'Step 3: Empty Shipping address form', 'Drop-off: 61%'],
      metrics: [{ label: 'Drop-off', value: '61%', tone: 'bad' }, { label: 'Avg Time', value: '4m 20s', tone: 'bad' }, { label: 'Tickets', value: '+38%', tone: 'warn' }],
      correct: { label: 'Auto-populate with "Same as billing" checkbox (WCAG 3.3.7)', detail: 'Eliminate redundant data entry' },
      wrong1: { label: 'Add a CAPTCHA before Step 3', detail: 'Increase cognitive friction' },
      wrong2: { label: 'Make the form 5 separate pages', detail: 'Lengthen checkout tunnel' },
      hint1: 'Look at what users already typed earlier in the exact same session.',
      hint2: 'WCAG 2.2 SC 3.3.7 addresses redundant entry fatigue.',
      hint3: 'Reuse previously entered information automatically with an easy edit toggle.',
      explanation: 'Auto-filling already supplied session info cuts cognitive fatigue and sharply improves conversion.',
    },
  ],
  'product-manager-simulator': [
    {
      topic: 'RICE Prioritization Trade-Off',
      context: 'Two features compete for Sprint 1: Checkout Keyboard Trap Fix vs. Minor Theme Skin.',
      artifactType: 'metrics',
      artifact: ['Fix A: Reach 10k, Impact 3.0, Conf 90%, Effort 2w', 'Skin B: Reach 500, Impact 0.5, Conf 60%, Effort 1w'],
      metrics: [{ label: 'Fix A RICE', value: '13,500', tone: 'good' }, { label: 'Skin B RICE', value: '150', tone: 'warn' }, { label: 'Blocker', value: 'Yes', tone: 'bad' }],
      correct: { label: 'Ship Fix A first (90× higher RICE & removes blocker)', detail: 'Prioritize user impact over vanity polish' },
      wrong1: { label: 'Build Skin B first because effort is 1 week', detail: 'Ignore Reach and Impact' },
      wrong2: { label: 'Delay both to run an opinion poll', detail: 'Keep checkout blocked' },
      hint1: 'Calculate (Reach × Impact × Confidence) / Effort for both items.',
      hint2: 'A complete checkout blocker scores Impact = 3.0 (massive).',
      hint3: 'Pick the initiative with dramatically higher RICE score and compliance impact.',
      explanation: 'RICE quantifies Reach, Impact, Confidence, and Effort so teams fix high-impact blockers before cosmetic tweaks.',
    },
  ],
  'business-strategy-quest': [
    {
      topic: 'Churn vs Acquisition Unit Economics',
      context: 'Monthly churn climbed to 11% while CAC jumped 40% above LTV/3.',
      artifactType: 'metrics',
      artifact: ['LTV: $180', 'CAC: $120', 'Monthly Churn: 11%'],
      metrics: [{ label: 'LTV:CAC', value: '1.5×', tone: 'bad' }, { label: 'Churn', value: '11%/mo', tone: 'bad' }, { label: 'Target', value: '≥3×', tone: 'good' }],
      correct: { label: 'Fix onboarding & retention before scaling paid ads', detail: 'Stop pouring users into a leaky bucket' },
      wrong1: { label: 'Triple paid ad spend to outrun churn', detail: 'Accelerates cash burn' },
      wrong2: { label: 'Cut customer support staffing to zero', detail: 'Drives churn even higher' },
      hint1: 'Compare healthy SaaS LTV:CAC benchmark (≥3:1) to current 1.5:1.',
      hint2: 'Reducing churn multiplies lifetime value of every future customer.',
      hint3: 'Stabilize retention and onboarding before increasing acquisition spend.',
      explanation: 'Scaling acquisition on high-churn unit economics destroys cash efficiency. Retention compounds growth sustainably.',
    },
  ],
  'aerospace-mission': [
    {
      topic: 'Reusable Booster Cascaded PID Pitch Oscillation',
      context: 'Simulated vertical-landing rocket oscillates ±8° around vertical during wind gusts.',
      artifactType: 'flight',
      artifact: ['Inner attitude loop overshoot: +28%', 'Wind shear: 14 m/s', 'Throttle: 72%'],
      metrics: [{ label: 'Overshoot', value: '28%', tone: 'bad' }, { label: 'Damping', value: 'Low', tone: 'bad' }, { label: 'Margin', value: 'Safe', tone: 'good' }],
      correct: { label: 'Increase derivative damping (Kd) & reduce proportional gain (Kp)', detail: 'Calm attitude oscillation' },
      wrong1: { label: 'Triple proportional gain (Kp)', detail: 'Causes severe runaway oscillation' },
      wrong2: { label: 'Disable the inner gyro rate loop', detail: 'Lose attitude stabilization' },
      hint1: 'High overshoot and ringing usually point to too much proportional kick and too little damping.',
      hint2: 'Which PID term opposes rapid rate of error change?',
      hint3: 'Ease back Kp and raise derivative damping (Kd) to settle quickly.',
      explanation: 'In cascaded aerospace GN&C loops, proper derivative damping suppresses oscillation under wind disturbances.',
    },
  ],
};

// ---------------------------------------------------------------------------
// REAL EXECUTABLE SQL BATTLE ARENA TABLES & 90 VERIFIED ROUNDS
// ---------------------------------------------------------------------------

const EMP_TABLE: SqlTableData = {
  name: 'employees',
  columns: ['id', 'name', 'department', 'salary', 'location'],
  rows: [
    [1, 'Ananya', 'Engineering', 92000, 'Hyderabad'],
    [2, 'Rohan', 'Design', 78000, 'Bengaluru'],
    [3, 'Karthik', 'Engineering', 110000, 'Hyderabad'],
    [4, 'Meera', 'Sales', 64000, 'Pune'],
    [5, 'Divya', 'Engineering', 84000, 'Bengaluru'],
    [6, 'Vikram', 'Sales', 72000, 'Delhi'],
    [7, 'Sneha', 'Data', 96000, 'Hyderabad'],
    [8, 'Arjun', 'Data', 104000, 'Bengaluru'],
  ],
};

const ORDERS_TABLE: SqlTableData = {
  name: 'orders',
  columns: ['order_id', 'region', 'category', 'amount', 'status'],
  rows: [
    [101, 'South', 'Cloud', 1200, 'paid'],
    [102, 'North', 'AI', 2400, 'paid'],
    [103, 'South', 'Cloud', 800, 'pending'],
    [104, 'West', 'Security', 1500, 'paid'],
    [105, 'North', 'Cloud', 950, 'paid'],
    [106, 'South', 'AI', 3100, 'paid'],
    [107, 'West', 'AI', 1900, 'refunded'],
    [108, 'East', 'Security', 1100, 'paid'],
  ],
};

const COURSES_TABLE: SqlTableData = {
  name: 'courses',
  columns: ['course_id', 'title', 'track', 'students', 'rating'],
  rows: [
    [1, 'Python Basics', 'Data', 420, 4.7],
    [2, 'SQL Mastery', 'Data', 380, 4.9],
    [3, 'React UI', 'Software', 510, 4.6],
    [4, 'Docker Lab', 'Cloud', 290, 4.8],
    [5, 'K8s Security', 'Cyber', 210, 4.9],
    [6, 'LLM Agents', 'AI', 640, 4.8],
  ],
};

interface SqlScenarioSpec {
  title: string;
  briefing: string;
  tables: SqlTableData[];
  starterSql: string;
  sampleSolutionSql: string;
  expectedKeywords: string[];
  hint1: string;
  hint2: string;
  hint3: string;
  explanation: string;
}

function buildSqlRoundPool(): SqlScenarioSpec[] {
  const pool: SqlScenarioSpec[] = [];
  const depts = ['Engineering', 'Data', 'Sales', 'Design'];
  const locs = ['Hyderabad', 'Bengaluru', 'Pune', 'Delhi'];
  const regions = ['South', 'North', 'West', 'East'];
  const cats = ['Cloud', 'AI', 'Security'];
  const tracks = ['Data', 'Software', 'Cloud', 'Cyber', 'AI'];
  const salaryThresholds = [65000, 70000, 75000, 80000, 85000, 90000, 95000, 100000];
  const orderThresholds = [800, 900, 1000, 1100, 1200, 1500, 2000];
  const studentThresholds = [200, 250, 300, 350, 400, 500];

  // Salary filtering queries
  for (const thr of salaryThresholds) {
    pool.push({
      title: `Employees Earning Over ${thr.toLocaleString()}`,
      briefing: `Retrieve name and salary of employees earning strictly more than ${thr}, ordered highest salary first.`,
      tables: [EMP_TABLE],
      starterSql: `SELECT name, salary FROM employees WHERE `,
      sampleSolutionSql: `SELECT name, salary FROM employees WHERE salary > ${thr} ORDER BY salary DESC`,
      expectedKeywords: ['select', 'where', 'salary', 'order by'],
      hint1: 'Filter numeric rows before sorting.',
      hint2: 'Combine WHERE salary comparison with ORDER BY descending.',
      hint3: `Use WHERE salary > ${thr} and ORDER BY salary DESC.`,
      explanation: `Range filtering with > and DESC sorting is fundamental for compensation and leaderboard analytics.`,
    });
  }

  // Department queries
  for (const d of depts) {
    pool.push({
      title: `${d} Team Roster`,
      briefing: `List name and location for everyone in the ${d} department.`,
      tables: [EMP_TABLE],
      starterSql: `SELECT name, location FROM employees WHERE `,
      sampleSolutionSql: `SELECT name, location FROM employees WHERE department = '${d}'`,
      expectedKeywords: ['select', 'where', 'department'],
      hint1: 'Match text values inside single quotes.',
      hint2: 'Filter strictly on the department column.',
      hint3: `Use WHERE department = '${d}'.`,
      explanation: 'Equality filters on indexed text columns keep queries fast and sargable.',
    });
  }

  // Location queries
  for (const l of locs) {
    pool.push({
      title: `${l} Office Directory`,
      briefing: `Fetch name, department, and salary for employees based in ${l}, sorted by salary DESC.`,
      tables: [EMP_TABLE],
      starterSql: `SELECT name, department, salary FROM employees WHERE `,
      sampleSolutionSql: `SELECT name, department, salary FROM employees WHERE location = '${l}' ORDER BY salary DESC`,
      expectedKeywords: ['select', 'where', 'location', 'order by'],
      hint1: 'Filter by office city first.',
      hint2: 'Sort output from highest to lowest compensation.',
      hint3: `Combine WHERE location = '${l}' with ORDER BY salary DESC.`,
      explanation: 'Regional filtering paired with ordered projection powers HR and territory dashboards.',
    });
  }

  // Aggregations on employees
  pool.push(
    {
      title: 'Average Salary By Location',
      briefing: 'Compute average salary per location.',
      tables: [EMP_TABLE],
      starterSql: 'SELECT location, AVG(salary) AS avg_sal FROM employees ',
      sampleSolutionSql: 'SELECT location, AVG(salary) AS avg_sal FROM employees GROUP BY location',
      expectedKeywords: ['select', 'avg', 'group by'],
      hint1: 'Aggregates like AVG require grouping non-aggregated columns.',
      hint2: 'Group by the city column.',
      hint3: 'Add GROUP BY location.',
      explanation: 'GROUP BY collapses rows by dimension to produce executive summary KPIs.',
    },
    {
      title: 'Headcount Per Department',
      briefing: 'Count employees in each department.',
      tables: [EMP_TABLE],
      starterSql: 'SELECT department, COUNT(id) AS headcount FROM employees ',
      sampleSolutionSql: 'SELECT department, COUNT(id) AS headcount FROM employees GROUP BY department',
      expectedKeywords: ['select', 'count', 'group by'],
      hint1: 'Use COUNT with a grouping clause.',
      hint2: 'Group by department.',
      hint3: 'End with GROUP BY department.',
      explanation: 'COUNT grouped by department powers capacity and org-chart reporting.',
    },
    {
      title: 'Max Salary By Department',
      briefing: 'Find the maximum salary within each department.',
      tables: [EMP_TABLE],
      starterSql: 'SELECT department, MAX(salary) AS max_sal FROM employees ',
      sampleSolutionSql: 'SELECT department, MAX(salary) AS max_sal FROM employees GROUP BY department',
      expectedKeywords: ['select', 'max', 'group by'],
      hint1: 'MAX computes the top value per group.',
      hint2: 'Add GROUP BY department.',
      hint3: 'SELECT department, MAX(salary) AS max_sal FROM employees GROUP BY department.',
      explanation: 'Per-group MAX reveals compensation bands quickly.',
    },
    {
      title: 'Top 3 Highest Earners',
      briefing: 'Return the top 3 employees by salary descending.',
      tables: [EMP_TABLE],
      starterSql: 'SELECT name, salary FROM employees ORDER BY ',
      sampleSolutionSql: 'SELECT name, salary FROM employees ORDER BY salary DESC LIMIT 3',
      expectedKeywords: ['select', 'order by', 'limit'],
      hint1: 'Sort descending before capping result rows.',
      hint2: 'Use LIMIT after ORDER BY.',
      hint3: 'ORDER BY salary DESC LIMIT 3.',
      explanation: 'ORDER BY DESC with LIMIT N retrieves top-N leaderboards efficiently.',
    },
    {
      title: 'Lowest 2 Salaries Snapshot',
      briefing: 'List the 2 lowest salaries ascending.',
      tables: [EMP_TABLE],
      starterSql: 'SELECT name, salary FROM employees ORDER BY ',
      sampleSolutionSql: 'SELECT name, salary FROM employees ORDER BY salary ASC LIMIT 2',
      expectedKeywords: ['select', 'order by', 'limit'],
      hint1: 'Sort ascending to bring smallest numbers first.',
      hint2: 'Apply LIMIT 2.',
      hint3: 'ORDER BY salary ASC LIMIT 2.',
      explanation: 'ASC + LIMIT surfaces minimum outliers quickly.',
    }
  );

  // Order amount filters
  for (const thr of orderThresholds) {
    pool.push({
      title: `High-Value Orders Above $${thr}`,
      briefing: `Select order_id, region, amount for orders strictly greater than ${thr}, ordered by amount DESC.`,
      tables: [ORDERS_TABLE],
      starterSql: 'SELECT order_id, region, amount FROM orders WHERE ',
      sampleSolutionSql: `SELECT order_id, region, amount FROM orders WHERE amount > ${thr} ORDER BY amount DESC`,
      expectedKeywords: ['select', 'where', 'amount', 'order by'],
      hint1: 'Use a strict greater-than condition on amount.',
      hint2: 'Order largest orders first.',
      hint3: `WHERE amount > ${thr} ORDER BY amount DESC.`,
      explanation: 'Filtering thresholds let finance isolate high-value deals.',
    });
  }

  // Order region & category
  for (const r of regions) {
    pool.push({
      title: `${r} Region Orders`,
      briefing: `List order_id, category, amount for all orders in region ${r}.`,
      tables: [ORDERS_TABLE],
      starterSql: 'SELECT order_id, category, amount FROM orders WHERE ',
      sampleSolutionSql: `SELECT order_id, category, amount FROM orders WHERE region = '${r}'`,
      expectedKeywords: ['select', 'where', 'region'],
      hint1: 'Filter text with single quotes.',
      hint2: 'Check the region column.',
      hint3: `WHERE region = '${r}'.`,
      explanation: 'Regional segmentation isolates local sales performance.',
    });
  }

  for (const c of cats) {
    pool.push({
      title: `${c} Category Revenue Rows`,
      briefing: `Return order_id, region, amount for category '${c}' ordered by amount DESC.`,
      tables: [ORDERS_TABLE],
      starterSql: 'SELECT order_id, region, amount FROM orders WHERE ',
      sampleSolutionSql: `SELECT order_id, region, amount FROM orders WHERE category = '${c}' ORDER BY amount DESC`,
      expectedKeywords: ['select', 'where', 'category', 'order by'],
      hint1: 'Filter on the category column.',
      hint2: 'Add descending sort on amount.',
      hint3: `WHERE category = '${c}' ORDER BY amount DESC.`,
      explanation: 'Category slices show product-line performance clearly.',
    });
  }

  // Order status & grouping
  pool.push(
    {
      title: 'Paid Revenue By Region',
      briefing: 'Sum amount grouped by region for paid orders only.',
      tables: [ORDERS_TABLE],
      starterSql: "SELECT region, SUM(amount) AS rev FROM orders WHERE status = 'paid' ",
      sampleSolutionSql: "SELECT region, SUM(amount) AS rev FROM orders WHERE status = 'paid' GROUP BY region",
      expectedKeywords: ['select', 'sum', 'where', 'group by'],
      hint1: 'Filter status before aggregating.',
      hint2: 'Group by region after WHERE.',
      hint3: "WHERE status = 'paid' GROUP BY region.",
      explanation: 'Always filter out refunded/pending orders before computing recognized revenue.',
    },
    {
      title: 'Order Count By Category',
      briefing: 'Count orders in each product category.',
      tables: [ORDERS_TABLE],
      starterSql: 'SELECT category, COUNT(order_id) AS cnt FROM orders ',
      sampleSolutionSql: 'SELECT category, COUNT(order_id) AS cnt FROM orders GROUP BY category',
      expectedKeywords: ['select', 'count', 'group by'],
      hint1: 'Group rows by product category.',
      hint2: 'COUNT counts rows per group.',
      hint3: 'GROUP BY category.',
      explanation: 'Volume metrics by category complement revenue totals.',
    },
    {
      title: 'Total Revenue By Status',
      briefing: 'Sum order amount grouped by payment status.',
      tables: [ORDERS_TABLE],
      starterSql: 'SELECT status, SUM(amount) AS total FROM orders ',
      sampleSolutionSql: 'SELECT status, SUM(amount) AS total FROM orders GROUP BY status',
      expectedKeywords: ['select', 'sum', 'group by'],
      hint1: 'Inspect how much revenue is paid vs pending vs refunded.',
      hint2: 'Add GROUP BY status.',
      hint3: 'GROUP BY status.',
      explanation: 'Reconciling revenue by status highlights refund leakage and pending cash flow.',
    },
    {
      title: 'Average Order Value By Region',
      briefing: 'Calculate AVG(amount) per region.',
      tables: [ORDERS_TABLE],
      starterSql: 'SELECT region, AVG(amount) AS aov FROM orders ',
      sampleSolutionSql: 'SELECT region, AVG(amount) AS aov FROM orders GROUP BY region',
      expectedKeywords: ['select', 'avg', 'group by'],
      hint1: 'Use AVG grouped by geography.',
      hint2: 'Add GROUP BY region.',
      hint3: 'GROUP BY region.',
      explanation: 'AOV reveals pricing power differences across regions.',
    }
  );

  // Courses catalog queries
  for (const thr of studentThresholds) {
    pool.push({
      title: `Popular Courses (> ${thr} Students)`,
      briefing: `Select title, track, students for courses with strictly more than ${thr} students, ordered DESC.`,
      tables: [COURSES_TABLE],
      starterSql: 'SELECT title, track, students FROM courses WHERE ',
      sampleSolutionSql: `SELECT title, track, students FROM courses WHERE students > ${thr} ORDER BY students DESC`,
      expectedKeywords: ['select', 'where', 'students', 'order by'],
      hint1: 'Filter on enrollment count.',
      hint2: 'Sort highest enrollments first.',
      hint3: `WHERE students > ${thr} ORDER BY students DESC.`,
      explanation: 'Enrollment filters highlight flagship courses for learners.',
    });
  }

  for (const t of tracks) {
    pool.push({
      title: `${t} Track Courses`,
      briefing: `List title and rating for courses in the ${t} track.`,
      tables: [COURSES_TABLE],
      starterSql: 'SELECT title, rating FROM courses WHERE ',
      sampleSolutionSql: `SELECT title, rating FROM courses WHERE track = '${t}'`,
      expectedKeywords: ['select', 'where', 'track'],
      hint1: 'Match the track string inside single quotes.',
      hint2: 'Filter strictly on track.',
      hint3: `WHERE track = '${t}'.`,
      explanation: 'Track filters drive curated catalog discovery pages.',
    });
  }

  // Fill remaining SQL variety cleanly with compound queries verified live by runSafeSqlQuery
  const extraPairs: Array<[string, string, string, string[]]> = [
    ['Top 4 Paid Orders', "SELECT order_id, region, amount FROM orders WHERE status = 'paid' ORDER BY amount DESC LIMIT 4", 'Retrieve top 4 paid orders sorted by amount DESC.', ['where', 'order by', 'limit']],
    ['Top 2 Highest-Rated Courses', 'SELECT title, rating FROM courses ORDER BY rating DESC LIMIT 2', 'Fetch top 2 courses by rating DESC.', ['order by', 'limit']],
    ['Engineering Salaries Ascending', "SELECT name, salary FROM employees WHERE department = 'Engineering' ORDER BY salary ASC", 'List Engineering salaries from lowest to highest.', ['where', 'order by']],
    ['Paid Cloud Orders', "SELECT order_id, amount FROM orders WHERE category = 'Cloud' ORDER BY amount DESC", 'Show Cloud orders sorted by amount DESC.', ['where', 'order by']],
    ['Min Salary Per Location', 'SELECT location, MIN(salary) AS min_sal FROM employees GROUP BY location', 'Find minimum salary per city.', ['min', 'group by']],
    ['Students Sum Per Track', 'SELECT track, SUM(students) AS total_students FROM courses GROUP BY track', 'Sum total enrolled students per track.', ['sum', 'group by']],
    ['Max Course Rating By Track', 'SELECT track, MAX(rating) AS best_rating FROM courses GROUP BY track', 'Find highest course rating per track.', ['max', 'group by']],
    ['Orders Count By Status', 'SELECT status, COUNT(order_id) AS total FROM orders GROUP BY status', 'Count orders grouped by status.', ['count', 'group by']],
  ];
  for (const [title, sql, briefing, kw] of extraPairs) {
    const tbl = sql.includes('employees') ? EMP_TABLE : sql.includes('orders') ? ORDERS_TABLE : COURSES_TABLE;
    pool.push({
      title,
      briefing,
      tables: [tbl],
      starterSql: sql.split(' ').slice(0, 5).join(' ') + ' ',
      sampleSolutionSql: sql,
      expectedKeywords: ['select', ...kw],
      hint1: 'Read which table and columns are requested carefully.',
      hint2: `Required SQL concepts include: ${kw.join(', ')}.`,
      hint3: 'Check clause order: SELECT → FROM → WHERE → GROUP BY → ORDER BY → LIMIT.',
      explanation: 'Standard ANSI SQL clause order guarantees clean, predictable execution plans.',
    });
  }

  return pool;
}

const SQL_POOL = buildSqlRoundPool();

// ---------------------------------------------------------------------------
// 90-ROUND GENERATOR (30 BEGINNER + 30 INTERMEDIATE + 30 ADVANCED = 90/GAME)
// ---------------------------------------------------------------------------

function makeCodeDebugRound(game: ArenaGameDef, diff: GameDifficulty, slot: number): GameChallengeDef {
  const bank = DEBUG_BANK[game.slug] || [...DEBUG_BANK['code-detective'], ...LOGIC_EXTRAS];
  const merged = game.slug === 'logic-builder' || game.slug === 'debugging-mission'
    ? [...LOGIC_EXTRAS, ...DEBUG_BANK['code-detective']]
    : bank;
  const tpl = merged[(slot - 1 + (diff === 'Intermediate' ? 3 : diff === 'Advanced' ? 6 : 0)) % merged.length];
  const { xp, coins } = tierXp(diff, game.baseXp, slot);

  const options = deterministicShuffle(
    [
      { id: 'fix_ok', label: tpl.fix },
      { id: 'fix_w1', label: tpl.wrong1 },
      { id: 'fix_w2', label: tpl.wrong2 },
    ],
    `${game.slug}-${diff}-${slot}`
  );

  return {
    id: `${game.slug}-${diff.toLowerCase().slice(0, 3)}-r${slot}`,
    difficulty: diff,
    title: `${tpl.topic} (Case #${slot})`,
    briefing: `[${diff} Lab] Production incident in ${game.title}: diagnose and patch the defect for "${tpl.topic}".`,
    hint: tpl.hint1,
    hintLevel2: tpl.hint2,
    hintLevel3: tpl.hint3,
    explanation: tpl.explanation,
    xpReward: xp,
    coinsReward: coins,
    codeLines: tpl.lines,
    buggyLineIndex: tpl.bugIdx,
    fixOptions: options,
    correctFixId: 'fix_ok',
    testCases: [{ input: tpl.testIn, expected: tpl.testOut }],
  };
}

function makeSequenceRound(game: ArenaGameDef, diff: GameDifficulty, slot: number): GameChallengeDef {
  const bank = SEQUENCE_BANK[game.slug] || SEQUENCE_BANK['algorithm-quest'];
  const tpl = bank[(slot - 1) % bank.length];
  const { xp, coins } = tierXp(diff, game.baseXp, slot);
  const shuffled = deterministicShuffle(tpl.steps, `${game.slug}-${diff}-${slot}`);

  return {
    id: `${game.slug}-${diff.toLowerCase().slice(0, 3)}-r${slot}`,
    difficulty: diff,
    title: `${tpl.topic} — Stage ${slot}`,
    briefing: `[${diff} Mission] ${tpl.briefing} (Scenario #${slot})`,
    hint: tpl.hint1,
    hintLevel2: tpl.hint2,
    hintLevel3: tpl.hint3,
    explanation: tpl.explanation,
    xpReward: xp,
    coinsReward: coins,
    sequenceItems: shuffled,
    correctSequenceOrder: tpl.steps.map((s) => s.id),
  };
}

function makeArchRound(game: ArenaGameDef, diff: GameDifficulty, slot: number): GameChallengeDef {
  const bank = ARCH_BANK[game.slug] || ARCH_BANK['system-design-challenge'];
  const tpl = bank[(slot - 1) % bank.length];
  const { xp, coins } = tierXp(diff, game.baseXp, slot);
  const shuffledItems = deterministicShuffle(tpl.items, `${game.slug}-${diff}-${slot}`);

  return {
    id: `${game.slug}-${diff.toLowerCase().slice(0, 3)}-r${slot}`,
    difficulty: diff,
    title: `${tpl.topic} — Blueprint #${slot}`,
    briefing: `[${diff} Design] ${tpl.briefing} (Constraint Set #${slot})`,
    hint: tpl.hint1,
    hintLevel2: tpl.hint2,
    hintLevel3: tpl.hint3,
    explanation: tpl.explanation,
    xpReward: xp,
    coinsReward: coins,
    boardTitle: `${tpl.topic} (#${slot})`,
    boardSlots: tpl.slots,
    paletteItems: shuffledItems,
    correctSlotMap: tpl.mapping,
  };
}

function makeSqlRound(game: ArenaGameDef, diff: GameDifficulty, slot: number): GameChallengeDef {
  const tierOffset = diff === 'Beginner' ? 0 : diff === 'Intermediate' ? 14 : 28;
  const spec = SQL_POOL[(slot - 1 + tierOffset) % SQL_POOL.length];
  const executed = runSafeSqlQuery(spec.sampleSolutionSql, spec.tables);
  const { xp, coins } = tierXp(diff, game.baseXp, slot);

  return {
    id: `${game.slug}-${diff.toLowerCase().slice(0, 3)}-r${slot}`,
    difficulty: diff,
    title: `${spec.title} (#${slot})`,
    briefing: `[${diff} SQL Lab] ${spec.briefing}`,
    hint: spec.hint1,
    hintLevel2: spec.hint2,
    hintLevel3: spec.hint3,
    explanation: spec.explanation,
    xpReward: xp,
    coinsReward: coins,
    sqlTables: spec.tables,
    starterSql: spec.starterSql,
    sampleSolutionSql: spec.sampleSolutionSql,
    expectedSqlKeywords: spec.expectedKeywords,
    expectedResultRowsCount: executed.rows.length,
  };
}

function makeScenarioRound(game: ArenaGameDef, diff: GameDifficulty, slot: number): GameChallengeDef {
  const bank = SCENARIO_BANK[game.slug] || SCENARIO_BANK['data-detective'];
  const tpl = bank[(slot - 1) % bank.length];
  const { xp, coins } = tierXp(diff, game.baseXp, slot);

  const options = deterministicShuffle(
    [
      { id: 'opt_ok', ...tpl.correct },
      { id: 'opt_w1', ...tpl.wrong1 },
      { id: 'opt_w2', ...tpl.wrong2 },
    ],
    `${game.slug}-${diff}-${slot}`
  );

  const domainTag: Record<GameDomain, string> = {
    'Software Engineering': 'Production Ticket',
    'Data Science & Analytics': 'Analytics Incident',
    'AI & Generative AI': 'LLM Ops Case',
    Cybersecurity: 'Safe Lab Alert',
    'Cloud & DevOps': 'SRE Incident',
    'UI/UX & Product Management': 'Product Case',
    Engineering: 'Control Lab',
  };

  return {
    id: `${game.slug}-${diff.toLowerCase().slice(0, 3)}-r${slot}`,
    difficulty: diff,
    title: `${tpl.topic} — ${domainTag[game.domain]} #${slot}`,
    briefing: `[${diff}] ${tpl.context}`,
    hint: tpl.hint1,
    hintLevel2: tpl.hint2,
    hintLevel3: tpl.hint3,
    explanation: tpl.explanation,
    xpReward: xp,
    coinsReward: coins,
    artifactType: tpl.artifactType,
    artifactLines: [...tpl.artifact, `Round Variant: ${diff} #${slot}`],
    metricsSnapshot: tpl.metrics,
    decisionOptions: options,
    correctOptionId: 'opt_ok',
  };
}

export function expandGameTo90Rounds(game: ArenaGameDef): ArenaGameDef {
  const expanded: GameChallengeDef[] = [];

  for (const diff of DIFFICULTIES) {
    const existing = game.challenges.filter((c) => c.difficulty === diff).map((c) => ({
      ...c,
      hintLevel2: c.hintLevel2 || `Focus on the key constraint inside "${c.title}" before locking your answer.`,
      hintLevel3: c.hintLevel3 || `Eliminate choices that violate ${game.skillsTaught[0] || game.domain} best practices.`,
    }));

    const tierList: GameChallengeDef[] = [...existing];
    let slot = 1;
    while (tierList.length < TARGET_PER_TIER) {
      let generated: GameChallengeDef;
      if (game.engineType === 'code_debug') {
        generated = makeCodeDebugRound(game, diff, slot);
      } else if (game.engineType === 'sequence_builder') {
        generated = makeSequenceRound(game, diff, slot);
      } else if (game.engineType === 'architecture_board') {
        generated = makeArchRound(game, diff, slot);
      } else if (game.engineType === 'sql_sandbox') {
        generated = makeSqlRound(game, diff, slot);
      } else {
        generated = makeScenarioRound(game, diff, slot);
      }
      tierList.push(generated);
      slot += 1;
    }

    expanded.push(...tierList.slice(0, TARGET_PER_TIER));
  }

  return {
    ...game,
    challenges: expanded.map((ch, idx) => ({
      ...ch,
      roundNumber: idx + 1,
    })),
  };
}
