import { shuffleOptionsKeepingKey, type UnifiedMcqItem } from '../../src/lib/mcqQuality';

export const INTERVIEW_MCQ_DOMAINS = [
  'Software Engineering',
  'Data Science & AI',
  'Data Analytics',
  'Cloud & DevOps',
  'Cybersecurity',
  'Web & Frontend',
] as const;

type DomainKey = (typeof INTERVIEW_MCQ_DOMAINS)[number];

interface CoreConceptTuple {
  topic: string;
  subtopic: string;
  question: string;
  options: [string, string, string, string];
  explanation: string;
  rule: string;
}

const DOMAIN_CONCEPTS: Record<DomainKey, CoreConceptTuple[]> = {
  'Software Engineering': [
    { topic: 'DSA', subtopic: 'Complexity', question: 'Average lookup time in a hash table with good hashing?', options: ['O(1) constant time', 'O(n) linear scan', 'O(log n) tree walk', 'O(n log n) sorting'], explanation: 'Direct bucket indexing yields O(1) expected lookup when load factor stays low.', rule: 'Load factor α = n/m keeps chains short.' },
    { topic: 'OOP', subtopic: 'Principles', question: 'Which OOP concept hides internal state behind methods?', options: ['Encapsulation design', 'Method overloading', 'Static binding only', 'Multiple inheritance'], explanation: 'Encapsulation bundles data and methods while restricting direct field mutation.', rule: 'Expose behavior, protect invariants.' },
    { topic: 'DBMS', subtopic: 'ACID', question: 'What does Durability guarantee after a DB commit?', options: ['Survives power loss', 'Skips disk logging', 'Locks table forever', 'Drops old indexes'], explanation: 'Committed transactions persist even across crashes via write-ahead logging (WAL).', rule: 'WAL flushes before ACK.' },
    { topic: 'OS', subtopic: 'Memory', question: 'What causes thrashing in virtual memory systems?', options: ['Excessive page faults', 'Fast CPU cache hits', 'Large free RAM pool', 'Zero context switches'], explanation: 'Processes spend more time swapping pages than executing useful instructions.', rule: 'Working set exceeds physical RAM.' },
    { topic: 'Networks', subtopic: 'HTTP', question: 'Which HTTP status indicates unauthorized missing auth?', options: ['401 Unauthorized', '301 Moved Permanently', '204 No Content', '502 Bad Gateway'], explanation: '401 asks the client to authenticate; 403 denies an authenticated caller.', rule: '401 = auth missing; 403 = forbidden.' },
    { topic: 'System Design', subtopic: 'Caching', question: 'Best strategy to avoid thundering herd on cache expiry?', options: ['Request coalescing', 'Disable all caching', 'Flush DB nightly', 'Double TCP timeout'], explanation: 'Coalescing (singleflight) lets one request refill the cache while others wait.', rule: 'Pair TTL jitter with singleflight.' },
    { topic: 'DSA', subtopic: 'Trees', question: 'Which traversal outputs a BST in sorted order?', options: ['Inorder traversal', 'Preorder traversal', 'Postorder traversal', 'Level-order search'], explanation: 'Inorder (Left → Root → Right) visits BST keys in ascending sequence.', rule: 'BST property: Left < Root < Right.' },
    { topic: 'DBMS', subtopic: 'Indexing', question: 'Primary benefit of a B+ Tree database index?', options: ['Fast range queries', 'Smaller raw images', 'Zero write overhead', 'No schema needed'], explanation: 'B+ Tree leaf nodes are linked sequentially for rapid range scans.', rule: 'Use composite indexes matching WHERE order.' },
    { topic: 'Concurrency', subtopic: 'Locks', question: 'Condition required for a classic deadlock cycle?', options: ['Circular wait chain', 'Single thread mode', 'Immutable records', 'Stateless HTTP call'], explanation: 'Coffman conditions include mutual exclusion, hold-wait, no preemption, circular wait.', rule: 'Enforce consistent lock ordering.' },
    { topic: 'Testing', subtopic: 'API', question: 'Which HTTP method is defined as idempotent?', options: ['PUT update request', 'POST create record', 'Random event ping', 'Non-keyed append'], explanation: 'Repeating the same PUT yields identical server state.', rule: 'GET, HEAD, PUT, DELETE are idempotent.' },
  ],
  'Data Science & AI': [
    { topic: 'ML', subtopic: 'Generalization', question: 'High train accuracy with poor test accuracy indicates?', options: ['Model overfitting', 'Model underfitting', 'Clean calibration', 'High data leakage'], explanation: 'Overfitting memorizes noise instead of learning transferable patterns.', rule: 'Fix via regularization or more data.' },
    { topic: 'LLMs', subtopic: 'RAG', question: 'Main goal of Retrieval-Augmented Generation (RAG)?', options: ['Ground model facts', 'Shrink CSS bundles', 'Replace TCP sockets', 'Encrypt local disk'], explanation: 'RAG retrieves verified context chunks before generation to curb hallucinations.', rule: 'Retrieve → Rank → Ground → Cite.' },
    { topic: 'Deep Learning', subtopic: 'Optimization', question: 'Why normalize inputs before gradient descent?', options: ['Faster convergence', 'Remove target labels', 'Increase batch noise', 'Skip backprop steps'], explanation: 'Scaled features keep loss contours rounder so gradients step efficiently.', rule: 'Fit scaler ONLY on training split.' },
    { topic: 'Evaluation', subtopic: 'Imbalance', question: 'Best metric for rare 1% fraud detection?', options: ['Precision-Recall AUC', 'Plain raw accuracy', 'Mean square error', 'Training loss only'], explanation: 'Accuracy looks 99% even when predicting zero fraud; PR-AUC focuses on positives.', rule: 'Track Recall@Precision for rare events.' },
    { topic: 'Statistics', subtopic: 'Testing', question: 'What does a p-value below 0.05 imply?', options: ['Reject null at 5%', 'Zero chance of error', 'Sample is identical', 'Model is 95% right'], explanation: 'Observed result is unlikely under the null hypothesis assumption.', rule: 'Pair p-value with effect size & power.' },
    { topic: 'Prompting', subtopic: 'Safety', question: 'Best way to defend prompts against injection?', options: ['Isolate system rules', 'Trust raw user HTML', 'Skip output checks', 'Remove role context'], explanation: 'Separate instructions from untrusted data and validate tool arguments server-side.', rule: 'Least privilege for agent tool calls.' },
    { topic: 'Embeddings', subtopic: 'Search', question: 'Common similarity metric for normalized embeddings?', options: ['Cosine similarity', 'Levenshtein count', 'Bubble swap count', 'Modulo remainder'], explanation: 'Cosine measures angular alignment independent of vector length.', rule: 'Dot product equals cosine when L2=1.' },
    { topic: 'ML', subtopic: 'Ensembles', question: 'How does Random Forest reduce variance?', options: ['Averages many trees', 'Drops random labels', 'Trains single stump', 'Ignores split gain'], explanation: 'Bagging plus random feature subsets decorrelates individual trees.', rule: 'Bagging cuts variance; boosting cuts bias.' },
    { topic: 'Python', subtopic: 'Pandas', question: 'Why prefer vectorized NumPy ops over loops?', options: ['C-level SIMD speed', 'Uses more threads', 'Skips memory types', 'Hides runtime bugs'], explanation: 'Contiguous typed arrays avoid Python bytecode loop overhead.', rule: 'Vectorize aggregations & transforms.' },
    { topic: 'MLOps', subtopic: 'Monitoring', question: 'What signals feature drift in production ML?', options: ['Shifted input dist.', 'Lower GPU fan RPM', 'Shorter commit log', 'Higher page width'], explanation: 'Monitor PSI/KS divergence between live features and training baseline.', rule: 'Alert on data drift before label lag.' },
  ],
  'Data Analytics': [
    { topic: 'SQL', subtopic: 'Joins', question: 'Which join retains every row from the left table?', options: ['LEFT OUTER JOIN', 'INNER JOIN query', 'CROSS JOIN pair', 'STRICT SELF JOIN'], explanation: 'LEFT JOIN returns all left rows plus matched right columns or NULL.', rule: 'Check row counts after every join.' },
    { topic: 'SQL', subtopic: 'Filtering', question: 'Clause that filters rows AFTER GROUP BY?', options: ['HAVING condition', 'WHERE condition', 'SELECT DISTINCT', 'ORDER BY clause'], explanation: 'WHERE filters raw rows before aggregation; HAVING filters grouped summaries.', rule: 'Execution: FROM → WHERE → GROUP → HAVING.' },
    { topic: 'BI', subtopic: 'Visuals', question: 'Best chart for tracking monthly revenue trend?', options: ['Line time chart', '3D pie breakdown', 'Unordered scatter', 'Single radar plot'], explanation: 'Line charts clearly show continuity and slope across ordered time intervals.', rule: 'Match chart type to question intent.' },
    { topic: 'SQL', subtopic: 'Windows', question: 'Window function keeping ties without skipping ranks?', options: ['DENSE_RANK() call', 'ROW_NUMBER() call', 'COUNT(DISTINCT)', 'COALESCE() check'], explanation: 'DENSE_RANK assigns 1, 1, 2 whereas RANK assigns 1, 1, 3.', rule: 'Partition cleanly before ordering.' },
    { topic: 'Stats', subtopic: 'Central', question: 'Best central measure for skewed salary data?', options: ['Median middle value', 'Plain sample mean', 'Highest outlier max', 'Range spread width'], explanation: 'Median resists distortion from extreme high-income outliers.', rule: 'Always inspect skew alongside mean.' },
    { topic: 'Excel', subtopic: 'Lookups', question: 'Modern safer replacement for rigid VLOOKUP?', options: ['XLOOKUP formula', 'Manual copy paste', 'Volatile OFFSET', 'Nested IF chains'], explanation: 'XLOOKUP searches left/right cleanly and includes built-in not-found defaults.', rule: 'Lock range references with $ signs.' },
    { topic: 'Metrics', subtopic: 'Product', question: 'DAU/MAU ratio measures which product trait?', options: ['User stickiness', 'Server CPU load', 'Tax bracket rate', 'Email bounce count'], explanation: 'High DAU/MAU indicates users return habitually every month.', rule: 'Segment stickiness by cohort age.' },
    { topic: 'Data Quality', subtopic: 'Nulls', question: 'First action before dropping NULL records?', options: ['Find root cause', 'Delete half dataset', 'Fill all with 999', 'Hide missing count'], explanation: 'Missingness may indicate tracking bugs or informative non-response.', rule: 'Profile missing % per column.' },
    { topic: 'A/B Testing', subtopic: 'Design', question: 'Why randomize users before starting an A/B test?', options: ['Balance confounders', 'Skip sample sizing', 'Double button size', 'Hide negative lift'], explanation: 'Randomization prevents selection bias between control and treatment.', rule: 'Define primary KPI & stop rule first.' },
    { topic: 'Modeling', subtopic: 'BI', question: 'Standard schema optimized for analytics dashboards?', options: ['Star schema model', 'Deep EAV hierarchy', 'Single wide blob', 'Circular FK graph'], explanation: 'Fact table linked to conformed dimensions accelerates BI slicing.', rule: 'Keep grain explicit on fact tables.' },
  ],
  'Cloud & DevOps': [
    { topic: 'Docker', subtopic: 'Layers', question: 'Why copy package.json before full source in Dockerfile?', options: ['Reuse layer cache', 'Shrink runtime RAM', 'Bypass TLS checks', 'Remove image tags'], explanation: 'Unchanged dependency manifests stay cached across code edits.', rule: 'Order layers least → most volatile.' },
    { topic: 'Kubernetes', subtopic: 'Probes', question: 'Probe controlling whether a Pod receives traffic?', options: ['Readiness probe', 'Liveness restart', 'Cron schedule job', 'Node taint policy'], explanation: 'Failing readiness removes the Pod from Service endpoints without killing it.', rule: 'Liveness = restart; Readiness = route.' },
    { topic: 'CI/CD', subtopic: 'Rollout', question: 'Deployment sending 5% traffic to new version first?', options: ['Canary deployment', 'Big-bang cutover', 'Manual FTP copy', 'Single cold boot'], explanation: 'Canary releases catch regressions on a small blast radius before scaling.', rule: 'Pair canaries with auto-rollback.' },
    { topic: 'IaC', subtopic: 'Terraform', question: 'Why store Terraform state remotely with locking?', options: ['Prevent race edits', 'Hide secret values', 'Skip plan preview', 'Delete cloud logs'], explanation: 'Remote state locks stop concurrent applies from corrupting infrastructure.', rule: 'Never commit tfstate to Git.' },
    { topic: 'Networking', subtopic: 'Proxy', question: 'Benefit of placing Nginx reverse proxy in front?', options: ['TLS & load balance', 'Skip DB indexes', 'Rewrite SQL views', 'Stop client JS'], explanation: 'Reverse proxies terminate TLS, enforce limits, and distribute requests.', rule: 'Set X-Forwarded-For with trust proxy.' },
    { topic: 'Observability', subtopic: 'SRE', question: 'Which belongs to the Three Pillars of Observability?', options: ['Metrics logs trace', 'CSS HTML images', 'RAM disk keyboard', 'Git Jira Slack'], explanation: 'Metrics alert, logs detail events, and traces track cross-service hops.', rule: 'Track latency, traffic, errors, saturation.' },
    { topic: 'Security', subtopic: 'IAM', question: 'Core rule when granting cloud IAM permissions?', options: ['Least privilege', 'Admin for everyone', 'Long-lived root key', 'Public write bucket'], explanation: 'Grant strictly the minimum actions and resources required.', rule: 'Prefer short-lived OIDC/IAM roles.' },
    { topic: 'Scaling', subtopic: 'Stateless', question: 'What makes horizontal scaling safe across replicas?', options: ['Externalized state', 'Local temp session', 'Fixed host IP port', 'Single disk lock'], explanation: 'Keep sessions and uploads in shared Redis/DB/object storage.', rule: '12-factor stateless processes scale cleanly.' },
    { topic: 'Linux', subtopic: 'Processes', question: 'Command showing live CPU and memory usage?', options: ['top or htop view', 'mkdir folder call', 'chmod permission', 'ping remote host'], explanation: 'top/htop displays per-process CPU%, RSS memory, and load averages.', rule: 'Inspect I/O wait alongside CPU.' },
    { topic: 'Reliability', subtopic: 'SLA', question: 'What does an error budget represent in SRE?', options: ['Allowed downtime', 'Total cloud bill', 'Max PR comments', 'Disk cache quota'], explanation: 'Error budget = 100% − SLO target, balancing velocity with stability.', rule: 'Freeze risky launches when budget burns.' },
  ],
  Cybersecurity: [
    { topic: 'AppSec', subtopic: 'SQLi', question: 'Most reliable defense against SQL injection?', options: ['Parameterized query', 'Client regex check', 'Hide form labels', 'Base64 encode text'], explanation: 'Prepared statements separate SQL code from untrusted parameter values.', rule: 'Never concatenate user input into SQL.' },
    { topic: 'WebSec', subtopic: 'XSS', question: 'Best primary control against stored XSS?', options: ['Context auto-escape', 'Longer DB password', 'Disable HTTPS TLS', 'Shorten JSON keys'], explanation: 'Escaping output prevents injected scripts from executing in browsers.', rule: 'Add CSP header as defense-in-depth.' },
    { topic: 'Auth', subtopic: 'Passwords', question: 'Proper way to store user passwords?', options: ['Slow salted hash', 'Plain text column', 'Fast MD5 digest', 'Reversible AES key'], explanation: 'Use Argon2 or bcrypt with unique per-user random salt.', rule: 'Never email or log plaintext passwords.' },
    { topic: 'Cookies', subtopic: 'Sessions', question: 'Cookie flag blocking JavaScript document.cookie?', options: ['HttpOnly attribute', 'MaxAge attribute', 'Domain attribute', 'Expires attribute'], explanation: 'HttpOnly restricts cookie access from XSS scripts in the browser.', rule: 'Combine HttpOnly, Secure, and SameSite.' },
    { topic: 'Network', subtopic: 'TLS', question: 'What does HTTPS/TLS protect during transit?', options: ['Privacy & integrity', 'SQL query speed', 'Client CSS grid', 'Server disk size'], explanation: 'TLS encrypts traffic and prevents tampering or MITM interception.', rule: 'Enable HSTS on production domains.' },
    { topic: 'IAM', subtopic: 'MFA', question: 'Why is MFA effective against credential stuffing?', options: ['Needs second factor', 'Shortens passwords', 'Bypasses user logs', 'Caches plain token'], explanation: 'Leaked passwords alone fail without the second possession/biometric factor.', rule: 'Prefer FIDO2/passkeys over SMS.' },
    { topic: 'API', subtopic: 'Rate Limit', question: 'Main risk mitigated by API rate limiting?', options: ['Brute force & DoS', 'CSS color mismatch', 'Slow DNS caching', 'Broken Git rebase'], explanation: 'Throttling blocks automated scraping, credential guessing, and floods.', rule: 'Return 429 with Retry-After header.' },
    { topic: 'SOC', subtopic: 'Zero Trust', question: 'Core principle of Zero Trust architecture?', options: ['Verify every request', 'Trust internal LAN', 'Share single admin', 'Skip audit logging'], explanation: 'Never grant implicit trust based solely on network location.', rule: 'Always authenticate, authorize, encrypt.' },
    { topic: 'Crypto', subtopic: 'Hashing', question: 'Key difference between hashing and encryption?', options: ['Hash is one-way', 'Hash uses same key', 'Encrypt drops data', 'Both are reversible'], explanation: 'Hashes cannot be decrypted back to input; encryption can with a key.', rule: 'Use hashes for integrity & passwords.' },
    { topic: 'Audit', subtopic: 'OWASP', question: 'What is Broken Access Control (IDOR)?', options: ['Missing owner check', 'Wrong font family', 'Missing alt text', 'Slow image resize'], explanation: 'Always verify the caller owns or has role permission for the target ID.', rule: 'Enforce authz server-side on every route.' },
  ],
  'Web & Frontend': [
    { topic: 'React', subtopic: 'Performance', question: 'Purpose of unique key props in React lists?', options: ['Track item identity', 'Apply border radius', 'Fetch remote JSON', 'Block right clicks'], explanation: 'Stable keys let React reconcile inserts/reorders accurately without glitches.', rule: 'Avoid array index keys for dynamic lists.' },
    { topic: 'Performance', subtopic: 'Bundles', question: 'Best method to shrink initial JS bundle size?', options: ['Lazy route splits', 'Inline all images', 'Duplicate libraries', 'Skip tree shaking'], explanation: 'React.lazy + dynamic import() downloads heavy views only when visited.', rule: 'Measure chunk sizes in Vite build.' },
    { topic: 'CSS', subtopic: 'Layout', question: 'Which CSS module excels at 2D rows & columns?', options: ['CSS Grid layout', 'Float clearfix hack', 'Inline text align', 'Margin auto only'], explanation: 'Grid controls both rows and columns explicitly for responsive layouts.', rule: 'Flexbox for 1D; Grid for 2D.' },
    { topic: 'A11y', subtopic: 'Semantics', question: 'Why use <button> instead of clickable <div>?', options: ['Native keyboard UX', 'Faster PNG decode', 'Smaller CSS sheet', 'Hides hover cursor'], explanation: 'Buttons provide focus, Enter/Space activation, and screen-reader roles.', rule: 'Semantic HTML first, ARIA second.' },
    { topic: 'DOM', subtopic: 'Security', question: 'Danger of passing untrusted strings to innerHTML?', options: ['Stored/DOM XSS risk', 'Breaks flexbox gap', 'Doubles font size', 'Clears local cache'], explanation: 'Raw HTML injection executes attacker scripts in the user session.', rule: 'Use textContent or sanitized bindings.' },
    { topic: 'Browser', subtopic: 'CWV', question: 'Core Web Vital measuring visual layout jumps?', options: ['CLS layout shift', 'DNS lookup delay', 'TCP window size', 'UTF byte count'], explanation: 'Always reserve image/video dimensions (e.g., aspect-video) to prevent CLS.', rule: 'Target CLS < 0.1 across devices.' },
    { topic: 'HTTP', subtopic: 'Caching', question: 'Effect of loading="lazy" on offscreen thumbnails?', options: ['Defers network fetch', 'Deletes image tags', 'Blurs crisp photos', 'Skips alt labels'], explanation: 'Browser waits until images near the viewport before downloading them.', rule: 'Keep hero LCP image eager, lazy below fold.' },
    { topic: 'TypeScript', subtopic: 'Safety', question: 'Why prefer unknown over any for API payloads?', options: ['Forces type checks', 'Disables compiler', 'Speeds loops 10x', 'Removes null refs'], explanation: 'unknown prevents unsafe property access until narrowed via validation.', rule: 'Validate external JSON with Zod.' },
    { topic: 'Media', subtopic: 'Embeds', question: 'Why add playsinline=1 on mobile video embeds?', options: ['Plays inside page', 'Mutes stereo sound', 'Forces 4K bitrate', 'Blocks fullscreen'], explanation: 'iOS Safari otherwise hijacks video playback into fullscreen native player.', rule: 'Use youtube-nocookie.com + playsinline=1.' },
    { topic: 'State', subtopic: 'Hooks', question: 'Clean way to prevent stale async fetch updates?', options: ['AbortController ref', 'Global var polling', 'Set huge timeouts', 'Ignore unmount run'], explanation: 'Cancel or guard in-flight requests in useEffect cleanup.', rule: 'Always clean up timers, streams & listeners.' },
  ],
};

function expandToCount(
  domain: DomainKey,
  roundNumber: 1 | 2 | 3,
  targetCount: number,
  difficulty: UnifiedMcqItem['difficulty']
): UnifiedMcqItem[] {
  const base = DOMAIN_CONCEPTS[domain];
  const roundLabel =
    roundNumber === 1
      ? 'Round 1 · Course Core'
      : roundNumber === 2
      ? 'Round 2 · Real Interview'
      : 'Round 3 · Domain Deep-Dive';

  const contextPrefixes =
    roundNumber === 1
      ? ['[Core Concept]', '[Fundamentals]', '[Course Check]']
      : roundNumber === 2
      ? ['[Panel Asked]', '[Practical Case]', '[Tech Screen]', '[Production Note]', '[Code Review]']
      : [
          '[Architecture]', '[Scale Scenario]', '[Debugging Case]', '[Trade-Off]', '[Design Review]',
          '[Incident Mode]', '[Optimization]', '[Edge Case]', '[Enterprise Lab]', '[Senior Bar]',
        ];

  const items: UnifiedMcqItem[] = [];
  for (let i = 0; i < targetCount; i++) {
    const src = base[i % base.length];
    const variantIdx = Math.floor(i / base.length);
    const prefix = variantIdx === 0 ? '' : `${contextPrefixes[variantIdx % contextPrefixes.length]} `;
    const raw: UnifiedMcqItem = {
      id: `INT_R${roundNumber}_${domain.slice(0, 3).toUpperCase()}_${String(i + 1).padStart(3, '0')}`,
      question: `${prefix}${src.question}${variantIdx > 0 ? ` (Set #${variantIdx + 1})` : ''}`,
      topic: src.topic,
      subtopic: `${roundLabel} · ${src.subtopic}`,
      difficulty: roundNumber === 1 ? 'Beginner' : roundNumber === 2 ? difficulty : 'Advanced',
      options: src.options,
      correctIndex: 0,
      explanation: src.explanation,
      solutionSteps: [
        `Identify the core ${src.topic} principle tested: ${src.subtopic}.`,
        `Evaluate each option against real production behavior and constraints.`,
        `Correct reasoning: ${src.explanation}`,
      ],
      formulaOrRule: src.rule,
      wrongOptionNotes: [
        'Accurately reflects the established engineering standard.',
        'Conflicts with standard production behavior or protocol design.',
        'Solves a different problem or introduces a harmful trade-off.',
        'Incorrect assumption commonly missed during fast screening.',
      ],
      source: 'DEVLEARN Balanced Technical MCQ Bank',
    };
    items.push(shuffleOptionsKeepingKey(raw, `int-${domain}-${roundNumber}-${i}`));
  }
  return items;
}

export function buildInterviewRoundMcqs(
  domain: string,
  roundNumber: 1 | 2 | 3,
  difficulty: UnifiedMcqItem['difficulty'] = 'Intermediate'
): UnifiedMcqItem[] {
  const safeDomain: DomainKey = (INTERVIEW_MCQ_DOMAINS as readonly string[]).includes(domain)
    ? (domain as DomainKey)
    : 'Software Engineering';
  const count = roundNumber === 1 ? 30 : roundNumber === 2 ? 50 : 100;
  return expandToCount(safeDomain, roundNumber, count, difficulty);
}
