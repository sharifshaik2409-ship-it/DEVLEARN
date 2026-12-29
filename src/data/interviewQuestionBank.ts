import type { InterviewCategory, InterviewStageKey } from '../types/interviewStudio';

export interface CuratedQuestionItem {
  id: string;
  category: InterviewCategory;
  stageKey: InterviewStageKey;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  question: string;
  hint: string;
  expectedConcepts: string[];
  isBehavioral?: boolean;
}

const INTRO_QUESTIONS: string[] = [
  'Welcome to the interview. Could you introduce yourself, your current academic or technical background, and the kind of role you are aiming for?',
  'To get us started, tell me briefly about your journey so far and what sparked your interest in this career path.',
  'Please walk me through your background in about two minutes — focusing on what you enjoy building or solving most.',
];

const PROJECT_QUESTIONS: string[] = [
  'Walk me through one project you are genuinely proud of. What real problem did it solve, and what was your personal contribution?',
  'What was the hardest technical or design challenge you faced in a recent project, and how did you debug or resolve it?',
  'If you had to redesign your main project for 10x more users or real-world reliability tomorrow, what would you change first and why?',
  'How did you test your project, verify correctness, and measure whether it actually worked for its intended users?',
  'Tell me about a trade-off you made in a project — for example speed vs accuracy, simplicity vs scalability, or tool selection.',
];

const BEHAVIORAL_QUESTIONS: string[] = [
  'Tell me about a time you disagreed with a teammate or classmate about how to solve a problem. How did you handle it and what was the outcome?',
  'Describe a situation where you had to learn an unfamiliar tool or concept quickly to hit a deadline. What steps did you take?',
  'Tell me about a mistake or bug you caused that affected a project or team. How did you take ownership and what did you learn?',
  'Give an example of a time you had multiple competing priorities. How did you decide what to tackle first?',
  'Where do you see yourself growing technically over the next 12 to 18 months, and what skills are you actively sharpening?',
];

const CLOSING_QUESTIONS: string[] = [
  'We are coming to the end of our session. What questions do you have for me about the team, engineering workflow, or growth expectations?',
  'Before we wrap up, is there any strength, project detail, or learning milestone we did not cover that you would like to share?',
];

const CATEGORY_TECHNICAL_BANK: Record<
  InterviewCategory,
  { fundamentals: Array<{ q: string; hint: string; concepts: string[] }>; technical: Array<{ q: string; hint: string; concepts: string[] }> }
> = {
  'Software Engineering Interview': {
    fundamentals: [
      { q: 'Explain the difference between a process and a thread, and when multithreading actually helps versus hurts performance.', hint: 'Contrast memory spaces, context-switching cost, and I/O-bound vs CPU-bound workloads.', concepts: ['memory space', 'context switch', 'concurrency', 'deadlock', 'cpu', 'io'] },
      { q: 'What are the four pillars of OOP? Give a concrete example of polymorphism from a system you have built or studied.', hint: 'Cover encapsulation, abstraction, inheritance, and polymorphism with a practical interface example.', concepts: ['encapsulation', 'abstraction', 'inheritance', 'polymorphism', 'interface'] },
      { q: 'Explain database indexing and why adding too many indexes can slow down an application.', hint: 'Mention B-trees/lookup speed vs write/insert/update overhead and storage.', concepts: ['index', 'b-tree', 'lookup', 'write', 'insert', 'storage'] },
      { q: 'Compare arrays, linked lists, and hash maps in terms of time complexity for lookup, insertion, and deletion.', hint: 'State O(1), O(n), cache locality, and hash collisions clearly.', concepts: ['array', 'hash map', 'linked list', 'complexity', 'collision', 'lookup'] },
    ],
    technical: [
      { q: 'How would you design a URL shortener service that handles high read traffic and avoids duplicate short codes?', hint: 'Think about hashing vs base62 IDs, caching reads, database uniqueness, and redirection status codes.', concepts: ['base62', 'cache', 'redis', 'database', 'unique', 'redirect', 'scale'] },
      { q: 'A REST API endpoint suddenly slows down from 120ms to 3 seconds after a release. Walk me through how you would diagnose the root cause.', hint: 'Mention metrics, logs, tracing, N+1 SQL queries, external calls, and recent diff rollback checks.', concepts: ['logs', 'metrics', 'query', 'n+1', 'cache', 'timeout', 'profiling'] },
      { q: 'Explain the difference between SQL transactions, ACID properties, and why isolation levels matter in booking or banking apps.', hint: 'Explain atomicity, consistency, isolation, durability, and race conditions like double-booking.', concepts: ['atomicity', 'consistency', 'isolation', 'durability', 'race condition', 'lock'] },
      { q: 'Explain how TCP ensures reliable delivery compared to UDP, and give a real use case for each protocol.', hint: 'Cover handshake, acknowledgments, ordering, retries vs low latency streaming.', concepts: ['handshake', 'ack', 'ordering', 'latency', 'streaming', 'reliable'] },
    ],
  },
  'Data Science Interview': {
    fundamentals: [
      { q: 'Explain bias-variance tradeoff in machine learning and how you recognize overfitting versus underfitting.', hint: 'Compare train vs validation error curves and remedies like regularization or more data.', concepts: ['bias', 'variance', 'overfitting', 'underfitting', 'validation', 'regularization'] },
      { q: 'When would you choose median over mean to summarize a dataset? Give a practical business example.', hint: 'Think about skewed distributions and outliers like salaries or house prices.', concepts: ['skew', 'outlier', 'salary', 'median', 'mean', 'distribution'] },
      { q: 'Explain the difference between INNER JOIN, LEFT JOIN, and a window function like ROW_NUMBER() in SQL.', hint: 'Clarify row preservation vs deduplication/ranking without collapsing rows.', concepts: ['inner join', 'left join', 'window', 'row_number', 'partition', 'null'] },
    ],
    technical: [
      { q: 'You built a churn prediction model with 96% accuracy on an imbalanced dataset where only 4% of users churn. Is this a good model?', hint: 'Discuss precision, recall, F1, PR-AUC, baseline dummy classifier, and business cost of false negatives.', concepts: ['imbalanced', 'precision', 'recall', 'f1', 'auc', 'baseline', 'false negative'] },
      { q: 'How would you design and evaluate an A/B test for a new checkout button on an e-commerce app?', hint: 'Mention hypothesis, randomization, sample size, primary metric, guardrails, p-value, and novelty effect.', concepts: ['hypothesis', 'sample size', 'p-value', 'metric', 'guardrail', 'randomization'] },
      { q: 'How do you handle missing values and data leakage when building a feature pipeline?', hint: 'Fit imputers/scalers only on training folds and watch for future-target leakage.', concepts: ['leakage', 'imputation', 'train', 'test', 'pipeline', 'target'] },
    ],
  },
  'AI Engineer Interview': {
    fundamentals: [
      { q: 'Explain how Retrieval-Augmented Generation (RAG) works and why it often beats plain prompting for domain-specific apps.', hint: 'Cover chunking, embeddings, vector retrieval, grounding context, and reduced hallucinations.', concepts: ['chunking', 'embedding', 'vector', 'retrieval', 'hallucination', 'grounding'] },
      { q: 'What is the difference between temperature, top-p, and system instructions when calling an LLM API?', hint: 'Explain sampling randomness vs behavioral constraints and determinism for structured output.', concepts: ['temperature', 'top-p', 'sampling', 'deterministic', 'system', 'prompt'] },
      { q: 'What is overfitting in neural networks and what techniques like dropout or early stopping help prevent it?', hint: 'Tie validation loss divergence to regularization methods.', concepts: ['dropout', 'early stopping', 'regularization', 'validation', 'generalization'] },
    ],
    technical: [
      { q: 'Your RAG assistant occasionally retrieves irrelevant chunks and fabricates answers. How would you systematically evaluate and fix it?', hint: 'Separate retrieval recall from generation faithfulness; discuss hybrid search, reranking, citations, and golden test sets.', concepts: ['retrieval', 'reranking', 'hybrid', 'faithfulness', 'citation', 'evaluation', 'chunk'] },
      { q: 'When should you build a multi-step AI agent with tool calling versus a single deterministic prompt workflow?', hint: 'Weigh latency, cost, reliability, error recovery, and predictable branching.', concepts: ['tool calling', 'latency', 'cost', 'deterministic', 'workflow', 'reliability', 'guardrail'] },
      { q: 'How would you protect an AI-powered web application from prompt injection and excessive token costs?', hint: 'Discuss server-side keys, input validation, least-privilege tools, caching, max tokens, and rate limits.', concepts: ['prompt injection', 'rate limit', 'token', 'validation', 'least privilege', 'cache'] },
    ],
  },
  'Data Analyst Interview': {
    fundamentals: [
      { q: 'How do you decide which chart type to use for trend analysis, part-to-whole comparison, and correlation?', hint: 'Pair line, stacked/bar, and scatter charts with readability best practices.', concepts: ['line', 'bar', 'scatter', 'trend', 'correlation', 'comparison'] },
      { q: 'Explain GROUP BY vs HAVING vs WHERE in SQL with a real sales table example.', hint: 'WHERE filters raw rows before aggregation; HAVING filters grouped aggregates.', concepts: ['where', 'group by', 'having', 'aggregate', 'filter', 'sum'] },
      { q: 'How do you clean messy CSV data in Excel or Power BI before building a stakeholder report?', hint: 'Mention duplicates, date formats, missing values, inconsistent labels, and data types.', concepts: ['duplicate', 'missing', 'format', 'data type', 'outlier', 'power query'] },
    ],
    technical: [
      { q: 'Monthly revenue dropped 18% last month while website traffic stayed flat. How would you structure your root-cause analysis?', hint: 'Segment by funnel step (conversion, AOV, product, region, channel, pricing/checkout bug).', concepts: ['funnel', 'conversion', 'segment', 'aov', 'region', 'channel', 'cohort'] },
      { q: 'How would you design an executive Power BI dashboard so non-technical leaders immediately understand what action to take?', hint: 'Prioritize KPIs at top, clear visual hierarchy, filters, benchmark targets, and concise annotations.', concepts: ['kpi', 'hierarchy', 'filter', 'target', 'stakeholder', 'actionable'] },
    ],
  },
  'Cybersecurity Interview': {
    fundamentals: [
      { q: 'Explain the CIA triad (Confidentiality, Integrity, Availability) with one practical security control for each.', hint: 'Map encryption, hashing/signatures, and redundancy/backups to the triad.', concepts: ['confidentiality', 'integrity', 'availability', 'encryption', 'hash', 'backup'] },
      { q: 'What is the difference between authentication and authorization, and how do hashing and salting protect passwords?', hint: 'Identity check vs permission check; slow salted hashes resist rainbow tables.', concepts: ['authentication', 'authorization', 'salt', 'hash', 'bcrypt', 'rbac'] },
      { q: 'Explain SQL injection and Cross-Site Scripting (XSS) conceptually, and how parameterized queries and output escaping prevent them.', hint: 'Keep the discussion strictly defensive and code-hygiene focused.', concepts: ['parameterized', 'prepared', 'escaping', 'sanitize', 'xss', 'sql injection'] },
    ],
    technical: [
      { q: 'Suppose an authorized lab monitoring alert flags repeated failed logins followed by a sudden successful login from an unusual IP. How do you triage and contain it?', hint: 'Walk through NIST/incident steps: verify alert, check logs, isolate/revoke session, reset credentials, document lessons.', concepts: ['triage', 'logs', 'contain', 'revoke', 'mfa', 'incident', 'recovery'] },
      { q: 'How would you design least-privilege access and secret management for a cloud web application?', hint: 'Use IAM roles, env secrets manager, rotation, audit logs, and zero hardcoded keys.', concepts: ['least privilege', 'iam', 'secret', 'rotation', 'audit', 'hardcoded'] },
    ],
  },
  'Cloud and DevOps Interview': {
    fundamentals: [
      { q: 'Explain the difference between a virtual machine and a Docker container, including image layers and portability.', hint: 'Shared host kernel vs guest OS hypervisor, fast startup, immutable builds.', concepts: ['container', 'kernel', 'image', 'vm', 'hypervisor', 'portable'] },
      { q: 'What happens in a CI/CD pipeline from the moment a developer pushes code to production deployment?', hint: 'Lint, unit tests, build artifact/image, security scan, staging, deploy, health check/rollback.', concepts: ['ci/cd', 'test', 'build', 'scan', 'staging', 'rollback', 'health check'] },
      { q: 'Name three essential Linux commands you use to diagnose high CPU, full disk, or network port issues.', hint: 'Examples: top/htop, df -h, du -sh, ss/netstat, journalctl.', concepts: ['top', 'df', 'ps', 'journalctl', 'logs', 'port', 'cpu'] },
    ],
    technical: [
      { q: 'A Kubernetes pod is stuck in CrashLoopBackOff in staging. What is your exact diagnostic workflow?', hint: 'Mention kubectl describe pod, logs --previous, exit codes (OOMKilled), probes, and env/config secrets.', concepts: ['describe', 'logs', 'previous', 'oomkilled', 'probe', 'configmap', 'secret'] },
      { q: 'Explain horizontal scaling, load balancing, health checks, and observability (logs, metrics, traces).', hint: 'Link stateless design with autoscaling and alert thresholds.', concepts: ['load balancer', 'autoscaling', 'stateless', 'metrics', 'traces', 'logs', 'alert'] },
    ],
  },
  'HR Interview': {
    fundamentals: [
      { q: 'What are two strengths that help you work effectively, and one genuine area you are actively improving?', hint: 'Pair real examples with concrete improvement actions.', concepts: ['strength', 'improve', 'example', 'learning', 'feedback'] },
      { q: 'Why are you interested in this field and what kind of team environment helps you do your best work?', hint: 'Connect curiosity, collaboration, and growth goals honestly.', concepts: ['team', 'learning', 'growth', 'collaboration', 'impact'] },
    ],
    technical: [
      { q: 'How do you handle constructive criticism on your work when you originally thought your approach was right?', hint: 'Show openness, clarifying questions, objective trade-off thinking, and iteration.', concepts: ['feedback', 'listen', 'clarify', 'improve', 'respect'] },
      { q: 'Tell me about a time you felt overwhelmed with college exams, projects, or deadlines. How did you stay organized?', hint: 'Describe prioritization, breaking tasks down, asking for help early, and calm execution.', concepts: ['prioritize', 'plan', 'deadline', 'communicate', 'balance'] },
    ],
  },
  'Managerial and Behavioral Interview': {
    fundamentals: [
      { q: 'Describe a time you took ownership of a project when requirements were unclear. How did you bring clarity?', hint: 'Use STAR: Situation, Task, Action, Result, plus what you learned.', concepts: ['situation', 'task', 'action', 'result', 'clarity', 'stakeholder'] },
      { q: 'Tell me about a decision you had to make with incomplete data. How did you weigh the risks?', hint: 'Mention reversible vs irreversible choices, assumptions, and follow-up validation.', concepts: ['decision', 'risk', 'assumption', 'outcome', 'trade-off'] },
    ],
    technical: [
      { q: 'A key contributor on your team falls behind right before a demo. How do you address it constructively while protecting the delivery date?', hint: 'Balance empathy, blocker discovery, rescoping/pairing, and transparent communication.', concepts: ['empathy', 'blocker', 'delegate', 'deadline', 'communicate', 'result'] },
      { q: 'If two stakeholders request conflicting features for the same sprint, how do you decide what ships first?', hint: 'Tie prioritization to user impact, effort, data, and transparent trade-offs.', concepts: ['impact', 'effort', 'priority', 'stakeholder', 'data', 'alignment'] },
    ],
  },
  'Internship Interview': {
    fundamentals: [
      { q: 'What core subject from your coursework (like DSA, DBMS, Python, or Web Dev) do you enjoy most, and how have you applied it outside class?', hint: 'Give a crisp concept explanation plus one mini-build or lab example.', concepts: ['concept', 'project', 'apply', 'practice', 'learn'] },
      { q: 'Explain a basic bug you struggled with recently and what debugging habit you gained from fixing it.', hint: 'Show curiosity, systematic debugging (logs, print/breakpoints, isolating inputs), and humility.', concepts: ['debug', 'reproduce', 'isolate', 'logs', 'lesson'] },
    ],
    technical: [
      { q: 'If you join an internship team and are asked to work with a codebase you have never seen before, what will your first three days look like?', hint: 'Read docs/README, run locally, trace one small feature/bug, ask focused questions, make small PRs.', concepts: ['readme', 'run locally', 'trace', 'questions', 'git', 'small'] },
      { q: 'Explain version control basics: why do teams use Git branches, pull requests, and code reviews?', hint: 'Cover parallel work, safe history, catching bugs early, and knowledge sharing.', concepts: ['branch', 'pull request', 'review', 'merge', 'conflict', 'history'] },
    ],
  },
  'Company-Style Interview': {
    fundamentals: [
      { q: 'In this practice pattern round: explain how you choose between a hash map, sorting, and two-pointer techniques when solving a problem.', hint: 'Discuss time vs space trade-offs and sorted input properties.', concepts: ['time', 'space', 'hash map', 'two pointer', 'sorting', 'trade-off'] },
      { q: 'Walk through the architecture of a modern full-stack application from user click in the browser down to database storage.', hint: 'Trace DNS/HTTPS, frontend state, API validation, auth middleware, DB query, and response.', concepts: ['https', 'api', 'validation', 'auth', 'database', 'response'] },
    ],
    technical: [
      { q: 'Practice design scenario: Design a notification system that sends email and in-app alerts reliably without duplicating messages.', hint: 'Discuss queues, idempotency keys, retries with backoff, templates, and user preferences.', concepts: ['queue', 'idempotency', 'retry', 'backoff', 'template', 'scale'] },
      { q: 'Explain how you would debug a production issue that affects only 5% of users and cannot be reproduced on your laptop.', hint: 'Segment telemetry by browser/region/version, feature flags, structured logs, correlation IDs.', concepts: ['telemetry', 'correlation', 'region', 'version', 'feature flag', 'logs'] },
    ],
  },
};

export function pickOpeningQuestion(category: InterviewCategory, roleName: string): { text: string; hint: string; concepts: string[] } {
  const base = INTRO_QUESTIONS[Math.floor(Math.random() * INTRO_QUESTIONS.length)];
  return {
    text: `${base} (Target role: ${roleName}, track: ${category}.)`,
    hint: 'Keep it structured: Present (degree/skills) → Past (1–2 key projects) → Future (why this role excites you).',
    concepts: ['background', 'skills', 'project', 'interest', 'goal'],
  };
}

export function pickCuratedStageQuestion(
  category: InterviewCategory,
  stageKey: InterviewStageKey,
  usedQuestions: Set<string>,
  projectTitles: string[]
): { text: string; hint: string; concepts: string[]; isBehavioral: boolean } {
  if (stageKey === 'intro') {
    const o = pickOpeningQuestion(category, category.replace(' Interview', ''));
    return { ...o, isBehavioral: false };
  }
  if (stageKey === 'closing') {
    const q = CLOSING_QUESTIONS.find((c) => !usedQuestions.has(c)) || CLOSING_QUESTIONS[0];
    return { text: q, hint: 'Ask about engineering mentorship, feedback cycles, or project impact.', concepts: ['question', 'team', 'growth'], isBehavioral: false };
  }
  if (stageKey === 'behavioral') {
    const q = BEHAVIORAL_QUESTIONS.find((c) => !usedQuestions.has(c)) || BEHAVIORAL_QUESTIONS[0];
    return { text: q, hint: 'Use STAR: Situation, Task, Action (your specific steps), Result, and Reflection.', concepts: ['situation', 'task', 'action', 'result', 'learned'], isBehavioral: true };
  }
  if (stageKey === 'project') {
    if (projectTitles.length > 0) {
      const target = projectTitles[Math.floor(Math.random() * projectTitles.length)];
      const custom = `I see you have worked on "${target}". Walk me through why you picked that architecture, the biggest challenge you hit, and what you would improve next.`;
      if (!usedQuestions.has(custom)) {
        return {
          text: custom,
          hint: 'Explain the problem first, your personal implementation decision, a concrete bug or bottleneck, and measurable testing.',
          concepts: ['architecture', 'challenge', 'database', 'test', 'improve', 'contribution'],
          isBehavioral: false,
        };
      }
    }
    const q = PROJECT_QUESTIONS.find((c) => !usedQuestions.has(c)) || PROJECT_QUESTIONS[0];
    return { text: q, hint: 'Highlight your individual role, technical trade-offs, testing approach, and lessons learned.', concepts: ['problem', 'challenge', 'trade-off', 'test', 'contribution', 'result'], isBehavioral: false };
  }
  const bank = CATEGORY_TECHNICAL_BANK[category] || CATEGORY_TECHNICAL_BANK['Software Engineering Interview'];
  const list = stageKey === 'fundamentals' ? bank.fundamentals : bank.technical;
  const fresh = list.find((item) => !usedQuestions.has(item.q)) || list[Math.floor(Math.random() * list.length)];
  return { text: fresh.q, hint: fresh.hint, concepts: fresh.concepts, isBehavioral: false };
}

export function getExpectedConceptsForQuestion(category: InterviewCategory, stageKey: InterviewStageKey, questionText: string): string[] {
  const bank = CATEGORY_TECHNICAL_BANK[category] || CATEGORY_TECHNICAL_BANK['Software Engineering Interview'];
  for (const item of [...bank.fundamentals, ...bank.technical]) {
    if (item.q === questionText) return item.concepts;
  }
  if (stageKey === 'behavioral') return ['situation', 'task', 'action', 'result', 'learned', 'team'];
  if (stageKey === 'project') return ['problem', 'architecture', 'challenge', 'test', 'result', 'improve'];
  if (stageKey === 'intro') return ['project', 'skill', 'interest', 'goal', 'background'];
  return ['example', 'because', 'trade-off', 'result'];
}
