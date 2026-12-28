import type {
  AcceleratorProject,
  AcceleratorRoleDef,
  CustomFlowchartSpec,
  ProjectAiPromptDef,
  ProjectStageGuide,
  Step13Item,
  TechnicalRequirementsDef,
} from '../types/projectAccelerator';
import { EXPANSION_CATEGORY_META, PROJECT_LEVEL_META } from '../types/projectAccelerator';
import { SOFTWARE_EXPANSION_BUNDLES, type ExpansionProjectSeed, type ExpansionRoleSeedBundle } from './projectExpansionSoftware';
import { DATA_CLOUD_SEC_EXPANSION_BUNDLES } from './projectExpansionDataCloudSec';
import { DESIGN_CORE_EXPANSION_BUNDLES } from './projectExpansionDesignCore';

export const ALL_EXPANSION_BUNDLES: ExpansionRoleSeedBundle[] = [
  ...SOFTWARE_EXPANSION_BUNDLES,
  ...DATA_CLOUD_SEC_EXPANSION_BUNDLES,
  ...DESIGN_CORE_EXPANSION_BUNDLES,
];

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 72);
}

function getExpansionVisual(category: ExpansionProjectSeed['category']): { gradient: string; accent: string } {
  const meta = EXPANSION_CATEGORY_META[category];
  if (category === 'Real-World Problem Solver') {
    return { gradient: 'from-emerald-800/80 via-teal-800/65 to-slate-950', accent: meta.accent };
  }
  if (category === 'Industry Innovation Project') {
    return { gradient: 'from-cyan-800/80 via-blue-900/70 to-slate-950', accent: meta.accent };
  }
  if (category === 'Automation Project') {
    return { gradient: 'from-amber-700/75 via-purple-900/70 to-slate-950', accent: meta.accent };
  }
  if (category === 'Smart Technology Project') {
    return { gradient: 'from-violet-800/80 via-indigo-800/70 to-slate-950', accent: meta.accent };
  }
  return { gradient: 'from-fuchsia-800/80 via-pink-800/65 to-slate-950', accent: meta.accent };
}

function buildTechnicalRequirements(role: AcceleratorRoleDef, seed: ExpansionProjectSeed): TechnicalRequirementsDef {
  const toolNames = role.tools.map((t) => t.name);
  const cat = role.category;

  if (cat === 'Core Engineering and Emerging Technology') {
    return {
      frameworks: role.slug === 'robotics-engineer' ? ['ROS2 Humble/Jazzy', 'Gazebo Sim'] : role.slug === 'industrial-automation-engineer' ? ['IEC 61131-3 Ladder / Structured Text', 'OpenPLC'] : ['Parametric CAD / FEA Workflow'],
      libraries: role.languages.includes('Python') ? ['NumPy', 'SciPy', 'Matplotlib'] : ['Standard engineering material & load tables'],
      database: 'Structured CSV/JSON simulation logs and BOM sheets',
      hardwareComponents: seed.hardwareNote || 'Simulation-first; optional lab bench hardware under workshop safety guidelines.',
      cloudServices: 'Optional Git hosting (GitHub) for CAD notes, plots, and versioned calculation scripts',
    };
  }
  if (cat === 'Design and Business') {
    return {
      frameworks: role.slug === 'ui-ux-designer' ? ['Atomic Design System', 'WCAG 2.1 Accessibility'] : role.slug === 'product-manager' ? ['Jobs-to-be-Done (JTBD)', 'RICE Prioritization'] : role.slug === 'business-analyst' ? ['BPMN Process Mapping', 'CRISP-DM / Value Stream'] : ['Content Pillar & UTM Funnel Framework'],
      libraries: toolNames.slice(0, 4),
      database: 'Structured spreadsheet/JSON research synthesis tables (no live PII)',
      hardwareComponents: 'None required (desktop/laptop + mobile preview device for usability tests)',
      cloudServices: 'Cloud-shared Figma/spreadsheet prototypes with view-only reviewer links',
    };
  }
  if (cat === 'Data and Artificial Intelligence') {
    return {
      frameworks: toolNames.filter((n) => /FastAPI|PyTorch|TensorFlow|LangChain|Airflow|Spark|dbt|Scikit/i.test(n)).slice(0, 4).concat(toolNames.slice(0, 2)).slice(0, 4),
      libraries: ['Pandas', 'NumPy', 'Pydantic', 'Matplotlib/Plotly'],
      database: 'PostgreSQL / SQLite / DuckDB (+ local vector store when RAG is used)',
      hardwareComponents: 'Standard laptop CPU; optional free-tier notebook GPU for vision/model training',
      cloudServices: 'Optional Hugging Face Spaces / Streamlit Community / Render free tier',
    };
  }
  if (cat === 'Cloud and Infrastructure') {
    return {
      frameworks: ['Terraform / IaC', 'Docker Compose', 'GitHub Actions'],
      libraries: toolNames.slice(0, 4),
      database: 'PostgreSQL (local containerized sandbox) + time-series metrics store',
      hardwareComponents: 'None required (runs safely inside local Docker containers)',
      cloudServices: 'Optional AWS/GCP/Azure free tier or local MinIO/kind sandbox to keep cost at ₹0',
    };
  }
  if (cat === 'Cybersecurity') {
    return {
      frameworks: ['OWASP Testing Guide / API Top 10', 'CIS / NIST Control Mapping'],
      libraries: toolNames.slice(0, 4),
      database: 'SQLite / PostgreSQL (synthetic lab logs and findings tracker only)',
      hardwareComponents: seed.hardwareNote || 'Isolated local Docker/VM lab network only (never live third-party targets).',
      cloudServices: 'None required — keep security labs isolated locally or in owned sandboxes',
    };
  }
  return {
    frameworks: toolNames.slice(0, 4),
    libraries: role.languages.some((l) => /TypeScript|JavaScript/i.test(l)) ? ['Zod validation', 'Testing library / Vitest', 'Chart/UI kit'] : ['Validation schema library', 'Logging utility', 'Automated test runner'],
    database: role.slug === 'android-developer' ? 'Room (SQLite) offline store + optional REST sync backend' : 'PostgreSQL or SQLite with parameterized queries',
    hardwareComponents: role.slug === 'android-developer' ? 'Android Emulator or personal test phone' : 'None required (software-only)',
    cloudServices: 'Free-tier deployment (Vercel/Netlify for UI, Render/Railway/Fly for API)',
  };
}

function buildStepGuide13(role: AcceleratorRoleDef, seed: ExpansionProjectSeed): Step13Item[] {
  const cat = role.category;
  const isHardware = cat === 'Core Engineering and Emerging Technology';
  const isDesignBiz = cat === 'Design and Business';
  const isSecurity = cat === 'Cybersecurity';

  if (isDesignBiz) {
    return [
      { stepNumber: 1, title: 'Research the Problem', instruction: `Interview 5 target users (${seed.targetUsers}) and audit why existing solutions fall short: ${seed.whyExistingFail}` },
      { stepNumber: 2, title: 'Gather Requirements', instruction: 'Capture user pain points, accessibility/language constraints, and business or policy guardrails.' },
      { stepNumber: 3, title: 'Define the Solution', instruction: seed.solution },
      { stepNumber: 4, title: 'Plan Information Flow', instruction: 'Map end-to-end user journeys, service blueprints, or as-is vs to-be BPMN workflows.' },
      { stepNumber: 5, title: 'Design Artifacts & Components', instruction: `Create reusable wireframes, KPI models, design tokens, or campaign briefs using ${role.tools.slice(0, 3).map((t) => t.name).join(', ')}.` },
      { stepNumber: 6, title: 'Select Validation Tools', instruction: 'Prepare usability script, heuristic scorecard, contrast checker, or spreadsheet sensitivity sheet.' },
      { stepNumber: 7, title: 'Build Core Deliverables', instruction: `Assemble the complete primary deliverable: ${seed.expectedOutput}` },
      { stepNumber: 8, title: 'Integrate Feedback & Constraints', instruction: 'Cross-check stakeholder constraints, localization text expansion, and realistic adoption limits.' },
      { stepNumber: 9, title: 'Test with Real Reviewers', instruction: 'Run task-completion walkthroughs or stakeholder critique sessions and log friction points honestly.' },
      { stepNumber: 10, title: 'Optimize Clarity & Outcomes', instruction: 'Trim redundant steps, improve contrast/microcopy, and tighten metric definitions.' },
      { stepNumber: 11, title: 'Demonstrate Prototype / Deck', instruction: 'Verify view-only Figma/deck/workbook links work cleanly on both desktop and mobile screens.' },
      { stepNumber: 12, title: 'Prepare Case Study Docs', instruction: 'Document problem, assumptions, research insights, before/after comparison, and what you would change next.' },
      { stepNumber: 13, title: 'Publish Portfolio Piece', instruction: 'Add crisp exported previews, honest caveats, and a 90-second walkthrough to your portfolio.' },
    ];
  }

  if (isHardware) {
    return [
      { stepNumber: 1, title: 'Research the Problem', instruction: `Study operating conditions and failure modes faced by ${seed.targetUsers}.` },
      { stepNumber: 2, title: 'Gather Engineering Requirements', instruction: 'Define target loads, safety factor, power budget, tolerances, and cost envelope.' },
      { stepNumber: 3, title: 'Define Concept Solution', instruction: seed.solution },
      { stepNumber: 4, title: 'Plan System Architecture', instruction: 'Sketch free-body/block diagrams separating mechanical, electrical, control, and safety subsystems.' },
      { stepNumber: 5, title: 'Design Sub-Assemblies / Control Logic', instruction: 'Build parametric CAD assemblies, PLC ladder rungs, or orbital/flight dynamics equations with documented units.' },
      { stepNumber: 6, title: 'Select Tools & Standards', instruction: `Configure ${role.tools.slice(0, 3).map((t) => t.name).join(', ')} and record simulator tolerances before baseline runs.` },
      { stepNumber: 7, title: 'Build Core Simulation / Model', instruction: `Implement baseline model producing: ${seed.expectedOutput}` },
      { stepNumber: 8, title: 'Integrate Sensors / Control / BOM', instruction: 'Link controller feedback loops, material datasheets, safety interlocks, and bill of materials.' },
      { stepNumber: 9, title: 'Test & Validate Margins', instruction: 'Run boundary load, gust/fault injection, thermal, or collision test cases and log pass/fail tables.' },
      { stepNumber: 10, title: 'Optimize Mass, Safety & Efficiency', instruction: 'Iterate parameters to cut excess weight, energy draw, or cycle time without sacrificing safety factor.' },
      { stepNumber: 11, title: 'Demonstrate Simulation / Bench Model', instruction: 'Capture clear simulation animations, response plots, and annotated CAD/HMI views.' },
      { stepNumber: 12, title: 'Prepare Engineering Documentation', instruction: 'Write assumptions, safety disclaimers, BOM table, wiring/assembly notes, and calculation sheets.' },
      { stepNumber: 13, title: 'Publish Engineering Portfolio', instruction: 'Commit reproducible scripts/CAD exports, demo clip, and design trade-off summary to GitHub.' },
    ];
  }

  return [
    { stepNumber: 1, title: 'Research the Problem', instruction: `Examine why existing options fall short for ${seed.targetUsers}: ${seed.whyExistingFail}` },
    { stepNumber: 2, title: 'Gather Requirements', instruction: `List functional MVP features, non-functional limits (latency/reliability/security), and sample data sources (${seed.apisDatasets[0] || 'local fixtures'}).` },
    { stepNumber: 3, title: 'Define the Solution', instruction: seed.solution },
    { stepNumber: 4, title: 'Plan Architecture', instruction: `Design clean modular layers covering input validation, core ${seed.skills[0] || role.name} logic, persistence, and output interface.` },
    { stepNumber: 5, title: 'Design System Components', instruction: isSecurity ? 'Define authorized lab boundaries, rule schema, threat model, and safe remediation outputs.' : 'Specify API contracts, database tables/schemas, state flows, and UI/CLI views.' },
    { stepNumber: 6, title: 'Select Development Tools', instruction: `Set up ${role.tools.slice(0, 4).map((t) => t.name).join(', ')} with .env.example and clean .gitignore.` },
    { stepNumber: 7, title: 'Build Core Modules', instruction: `Implement core workflows step by step toward: ${seed.expectedOutput}` },
    { stepNumber: 8, title: 'Integrate Services & Data', instruction: `Connect ${seed.apisDatasets.join(', ')} cleanly with retry/error handling and validation guards.` },
    { stepNumber: 9, title: 'Test the Solution', instruction: isSecurity ? 'Verify exclusively inside your isolated local lab container/VM — never scan external targets. Test negative auth and fix regressions.' : 'Run unit, boundary, error-state, and concurrency/accuracy checks against realistic fixtures.' },
    { stepNumber: 10, title: 'Optimize Performance & Safety', instruction: 'Measure real latency, memory, query plans, or model error slices; remove bottlenecks without over-engineering.' },
    { stepNumber: 11, title: 'Deploy or Demonstrate', instruction: isSecurity ? 'Record clean reproducible localhost compose instructions and before/after remediation screenshots.' : 'Deploy to a student-friendly free tier or verify clean one-command local execution from a fresh clone.' },
    { stepNumber: 12, title: 'Prepare Documentation', instruction: 'Write README with problem, architecture diagram, setup steps, tested metrics, limitations, and screenshots.' },
    { stepNumber: 13, title: 'Publish Portfolio', instruction: 'Push clean commits to GitHub, verify live links, and practice explaining trade-offs and viva answers.' },
  ];
}

function buildAiPrompts(role: AcceleratorRoleDef, seed: ExpansionProjectSeed): ProjectAiPromptDef[] {
  const ctx = `"${seed.title}" (${role.name} · ${seed.category})`;
  return [
    {
      purpose: 'Research Problem',
      prompt: `Help me deeply understand the real-world problem behind ${ctx}. Explain who faces "${seed.problem}", why current approaches fail, and 3 assumptions I should verify before starting.`,
    },
    {
      purpose: 'Design Architecture',
      prompt: `Design a clean, student-friendly architecture for ${ctx}. Break it into clear layers/components, show data flow from input to expected output ("${seed.expectedOutput}"), and highlight one key trade-off.`,
    },
    {
      purpose: 'Select Technologies',
      prompt: `Compare free and student-friendly options among ${role.tools.slice(0, 5).map((t) => t.name).join(', ')} for building ${ctx}. Recommend the simplest reliable stack and explain why.`,
    },
    {
      purpose: 'Module Implementation Plan',
      prompt: `Break ${ctx} into 5 small, testable milestones in the best build order. For each milestone, tell me what to finish and how to verify it works before moving on.`,
    },
    {
      purpose: 'Generate & Explain Code',
      prompt: `Walk me through writing the core starter module for ${ctx} focusing on ${seed.skills[0] || role.name}. Explain the reasoning behind each key block first, then include a short clean example.`,
    },
    {
      purpose: 'Troubleshoot Errors',
      prompt: `I am building ${ctx} and running into an issue. Help me systematically isolate the root cause, list the 3 most likely bugs in ${seed.skills.slice(0, 2).join(' / ')}, and show how to verify the fix.`,
    },
    {
      purpose: 'Design Testing Scenarios',
      prompt: `Create a practical test matrix for ${ctx} covering happy path, empty/invalid inputs, performance limits, and edge cases specific to ${seed.targetUsers}.`,
    },
    {
      purpose: 'Prepare Documentation',
      prompt: `Help me draft a concise, honest README outline for ${ctx} covering problem statement, architecture, setup without leaking secrets, limitations, and screenshots I should include.`,
    },
    {
      purpose: 'Prepare Presentation',
      prompt: `Help me structure a 2-minute interview demo script and ask me 3 realistic viva questions about ${ctx} focused on ${seed.interviewFocus}.`,
    },
  ];
}

function buildCustomFlowchart(role: AcceleratorRoleDef, seed: ExpansionProjectSeed): CustomFlowchartSpec {
  const shortTitle = seed.title.split(' ').slice(0, 3).join(' ');
  return {
    nodes: [
      { id: 'problem', label: 'Project Problem', sublabel: seed.category, x: 40, y: 20, kind: 'start', stageKey: 'understand', description: `${seed.problem} — Experienced by ${seed.targetUsers}.` },
      { id: 'skills', label: 'Required Skills', sublabel: seed.skills.slice(0, 2).join(', '), x: 280, y: 20, stageKey: 'learn', description: `Core competencies needed: ${seed.skills.join(', ')}.` },
      { id: 'missing_skills', label: 'Fill Skill Gaps', sublabel: 'Branch if needed', x: 280, y: 155, kind: 'branch', stageKey: 'learn', description: `Review missing prerequisites for ${role.name} inside DEVLEARN courses before building.` },
      { id: 'tools', label: 'Tools & Stack', sublabel: role.tools.slice(0, 2).map((t) => t.name).join(' + '), x: 520, y: 20, stageKey: 'plan', description: `Recommended stack: ${role.tools.slice(0, 5).map((t) => t.name).join(', ')}.` },
      { id: 'architecture', label: 'System Architecture', sublabel: shortTitle, x: 760, y: 20, stageKey: 'plan', description: seed.solution },
      { id: 'design_modules', label: 'Design Components', sublabel: 'Steps 4–5', x: 760, y: 155, stageKey: 'plan', description: `Define contracts, schemas, wireframes, or engineering drawings using ${seed.apisDatasets[0] || 'sample specs'}.` },
      { id: 'build_core', label: 'Build Main Modules', sublabel: 'Steps 6–7', x: 520, y: 155, stageKey: 'build', description: `Implement core logic delivering: ${seed.expectedOutput}` },
      { id: 'integrate', label: 'Integrate Services', sublabel: 'Step 8', x: 520, y: 295, stageKey: 'build', description: `Wire APIs, datasets, hardware/simulation loops, or feedback layers: ${seed.apisDatasets.join(', ')}.` },
      { id: 'testing', label: 'Test & Verify', sublabel: 'Step 9', x: 280, y: 295, stageKey: 'test', description: seed.hardwareNote ? seed.hardwareNote : 'Verify happy path, invalid inputs, error states, and realistic edge cases.' },
      { id: 'fix_issues', label: 'Debug & Optimize', sublabel: 'Step 10', x: 40, y: 295, kind: 'branch', stageKey: 'test', description: 'Fix root causes, tighten bottlenecks, and log honest before/after measurements.' },
      { id: 'deploy_demo', label: 'Deploy / Demo', sublabel: 'Step 11', x: 280, y: 440, stageKey: 'deploy', description: 'Publish live demo, clean local run guide, or interactive CAD/Figma showcase.' },
      { id: 'docs', label: 'README & Docs', sublabel: 'Step 12', x: 520, y: 440, stageKey: 'present', description: 'Document setup, assumptions, limitations, screenshots, and security/safety notes.' },
      { id: 'evaluation', label: 'Final Evaluation', sublabel: 'Portfolio Ready', x: 760, y: 440, kind: 'end', stageKey: 'present', description: `Review against viva focus: ${seed.interviewFocus}` },
    ],
    edges: [
      { id: 'fe1', source: 'problem', target: 'skills' },
      { id: 'fe2', source: 'skills', target: 'missing_skills', label: 'Skill gap', dashed: true, color: '#fb923c' },
      { id: 'fe3', source: 'missing_skills', target: 'tools', label: 'Ready', dashed: true, color: '#34d399' },
      { id: 'fe4', source: 'skills', target: 'tools', label: 'Ready' },
      { id: 'fe5', source: 'tools', target: 'architecture' },
      { id: 'fe6', source: 'architecture', target: 'design_modules' },
      { id: 'fe7', source: 'design_modules', target: 'build_core' },
      { id: 'fe8', source: 'build_core', target: 'integrate' },
      { id: 'fe9', source: 'integrate', target: 'testing' },
      { id: 'fe10', source: 'testing', target: 'fix_issues', label: 'Refine', dashed: true, color: '#fb923c' },
      { id: 'fe11', source: 'fix_issues', target: 'deploy_demo' },
      { id: 'fe12', source: 'testing', target: 'deploy_demo', label: 'Pass' },
      { id: 'fe13', source: 'deploy_demo', target: 'docs' },
      { id: 'fe14', source: 'docs', target: 'evaluation' },
    ],
  };
}

function buildExpansionStages(role: AcceleratorRoleDef, seed: ExpansionProjectSeed, techReq: TechnicalRequirementsDef, steps13: Step13Item[]): ProjectStageGuide[] {
  const stepSlice = (from: number, to: number) => steps13.filter((s) => s.stepNumber >= from && s.stepNumber <= to);
  return [
    {
      stageNumber: 1,
      stageKey: 'understand',
      title: 'Understand',
      summary: `Real-world framing for "${seed.title}" (${seed.category}).`,
      checklist: stepSlice(1, 2).map((s) => `Step ${s.stepNumber}: ${s.title}`),
      details: [
        { heading: 'Actual Problem Addressed', content: seed.problem },
        { heading: 'Why Existing Approaches Fall Short', content: seed.whyExistingFail },
        { heading: 'Proposed Solution', content: seed.solution },
        { heading: 'Who Experiences This Problem', content: seed.targetUsers },
      ],
    },
    {
      stageNumber: 2,
      stageKey: 'learn',
      title: 'Learn',
      summary: `Close prerequisite skill gaps for ${role.name}.`,
      checklist: seed.skills.map((s) => `Verify comfort with ${s}`),
      details: [
        { heading: 'Required Skills', content: seed.skills.join(', ') },
        { heading: 'Frameworks & Libraries', content: `${techReq.frameworks.join(', ')} · ${techReq.libraries.join(', ')}` },
        ...(seed.hardwareNote ? [{ heading: 'Environment / Safety Note', content: seed.hardwareNote }] : []),
      ],
    },
    {
      stageNumber: 3,
      stageKey: 'plan',
      title: 'Plan',
      summary: 'Architecture, components, and tool selection.',
      checklist: stepSlice(3, 6).map((s) => `Step ${s.stepNumber}: ${s.title}`),
      details: [
        { heading: 'Data / Storage & APIs', content: `Database/Store: ${techReq.database}\nInputs/Datasets: ${seed.apisDatasets.join(', ')}` },
        { heading: 'Hardware & Cloud Requirements', content: `Hardware: ${techReq.hardwareComponents}\nCloud: ${techReq.cloudServices}` },
      ],
    },
    {
      stageNumber: 4,
      stageKey: 'build',
      title: 'Build',
      summary: `Implement core modules and integrations for "${seed.title}".`,
      checklist: stepSlice(7, 8).map((s) => `Step ${s.stepNumber}: ${s.title}`),
      details: stepSlice(7, 8).map((s) => ({ heading: `Step ${s.stepNumber}: ${s.title}`, content: s.instruction })),
    },
    {
      stageNumber: 5,
      stageKey: 'test',
      title: 'Test',
      summary: 'Validate correctness, edge cases, and efficiency.',
      checklist: stepSlice(9, 10).map((s) => `Step ${s.stepNumber}: ${s.title}`),
      details: stepSlice(9, 10).map((s) => ({ heading: `Step ${s.stepNumber}: ${s.title}`, content: s.instruction })),
    },
    {
      stageNumber: 6,
      stageKey: 'deploy',
      title: 'Deploy',
      summary: 'Launch demo, verify reproducibility, and prepare portfolio links.',
      checklist: [
        `Step 11: ${steps13[10]?.title || 'Deploy or demonstrate'}`,
        'Confirm zero secrets, live credentials, or private personal data are committed',
        'Verify setup instructions work cleanly on a fresh clone/device',
      ],
      details: [{ heading: 'Step 11: Deploy or Demonstrate', content: steps13[10]?.instruction || '' }],
    },
    {
      stageNumber: 7,
      stageKey: 'present',
      title: 'Present',
      summary: 'Document clearly, practice viva questions, and publish honestly.',
      checklist: stepSlice(12, 13).map((s) => `Step ${s.stepNumber}: ${s.title}`),
      details: [
        { heading: 'Interview Focus', content: seed.interviewFocus },
        { heading: 'Documentation & Publishing', content: `${steps13[11]?.instruction || ''}\n\n${steps13[12]?.instruction || ''}` },
      ],
    },
  ];
}

export function buildExpansionProjects(roles: AcceleratorRoleDef[]): AcceleratorProject[] {
  const roleMap = new Map(roles.map((r) => [r.slug, r]));
  const result: AcceleratorProject[] = [];

  for (const bundle of ALL_EXPANSION_BUNDLES) {
    const role = roleMap.get(bundle.roleSlug);
    if (!role) continue;

    bundle.projects.forEach((seed, idx) => {
      const meta = PROJECT_LEVEL_META[seed.level];
      const visual = getExpansionVisual(seed.category);
      const techReq = buildTechnicalRequirements(role, seed);
      const steps13 = buildStepGuide13(role, seed);
      const aiPrompts = buildAiPrompts(role, seed);
      const customFlowchart = buildCustomFlowchart(role, seed);
      const id = `exp_${role.slug}_${idx + 1}`;
      const slug = `rw-${role.slug}-${slugify(seed.title)}`;

      result.push({
        id,
        slug,
        roleSlug: role.slug,
        roleName: role.name,
        category: role.category,
        level: seed.level,
        projectType: seed.category,
        title: seed.title,
        overview: `${seed.solution} Categorized under ${seed.category} for ${role.name}s.`,
        problemStatement: seed.problem,
        realWorldUseCase: seed.useCase,
        targetUsers: seed.targetUsers,
        requiredSkills: seed.skills,
        programmingLanguages: role.languages,
        tools: role.tools,
        apisAndDatasets: seed.apisDatasets,
        estimatedTime: meta.estimatedTime,
        expectedOutput: seed.expectedOutput,
        industryRelevance: `Directly addresses practical ${role.name} workflows in ${seed.industries.join(', ')}.`,
        industries: seed.industries,
        interviewRelevance: seed.interviewFocus,
        resumeDescription: `Designed ${seed.title} (${seed.category}) for ${seed.targetUsers} using ${role.languages.slice(0, 2).join('/')} and ${seed.skills.slice(0, 3).join(', ')} to solve: ${seed.problem.replace(/\.$/, '')}.`,
        githubRequirements: [
          'Clear README explaining the real-world problem, why existing tools fall short, and your proposed solution',
          'Reproducible setup instructions with .env.example (zero real secrets committed)',
          'Architecture diagram or flowchart export matching your build',
          'Honest test logs, evaluation metrics, or usability feedback notes',
          'Known limitations, assumptions, and future improvement roadmap',
        ],
        visualGradient: visual.gradient,
        visualAccent: visual.accent,
        resources: [
          { label: `DEVLEARN ${role.name} Career Roadmap`, type: 'course', url: `/careers/${role.devlearnCareerId}` },
          { label: 'DEVLEARN Full-Length Video Courses', type: 'course', url: `/academy?q=${encodeURIComponent(role.name)}` },
          { label: `Interview Prep: ${seed.skills[0] || role.name}`, type: 'guide', url: `/interviews?q=${encodeURIComponent(role.name)}` },
          ...role.tools.slice(0, 3).map((t) => ({ label: `${t.name} Official Docs`, type: 'docs' as const, url: t.officialUrl })),
        ],
        stages: buildExpansionStages(role, seed, techReq, steps13),
        vivaQuestions: [
          { question: `Why do existing approaches fall short for ${seed.title}, and how does your design solve that gap?`, focus: 'Problem framing & solution justification' },
          { question: `What are the biggest assumptions or limitations of your current ${seed.title} implementation?`, focus: 'Engineering honesty & scope clarity' },
          { question: `Which single technical choice in ${seed.skills[0] || role.name} had the biggest trade-off?`, focus: 'Technical depth & architecture trade-offs' },
          { question: `How would you validate ${seed.title} safely with real ${seed.targetUsers}?`, focus: 'Testing, ethics & real-world rollout' },
        ],
        reviewStatus: 'approved',
        projectGroup: 'real_world_expansion',
        expansionBatch: 2,
        originalProject: false,
        projectVersion: 2,
        expansionCategory: seed.category,
        whyExistingInsufficient: seed.whyExistingFail,
        proposedSolution: seed.solution,
        practicalBenefits: [
          `Directly addresses a real bottleneck experienced by ${seed.targetUsers}`,
          `Demonstrates end-to-end ${seed.category.toLowerCase()} execution for ${role.name} roles`,
          `Produces concrete portfolio evidence: ${seed.expectedOutput}`,
        ],
        limitationsAndAssumptions: [
          'Uses synthetic, anonymized, or public sample datasets — never fabricate real-world impact numbers.',
          'Scoped as a student/prototype build; production rollout requires domain compliance, security review, and live user testing.',
          ...(seed.hardwareNote ? [seed.hardwareNote] : []),
        ],
        technicalRequirements: techReq,
        stepGuide13: steps13,
        aiPrompts,
        customFlowchart,
        securityLabNotice: role.category === 'Cybersecurity' ? seed.hardwareNote : undefined,
        portfolioChecklist: [
          'Live demo link, video walkthrough (60–90s), or clean simulation showcase',
          'Problem → Architecture → Result visual screenshots inside README',
          'Documented assumptions, limitations, and safety/privacy disclaimers',
          'Clean Git commit history without committed secrets or raw private data',
          'Rehearsed answers to all 4 project-specific viva questions',
        ],
      });
    });
  }

  return result;
}
