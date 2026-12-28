import type {
  AcceleratorProject,
  AcceleratorRoleDef,
  ProjectCategoryName,
  ProjectStageGuide,
  ProjectResourceDef,
  ProjectToolDef,
} from '../types/projectAccelerator';
import { ALL_INDUSTRIES, PROJECT_LEVEL_META } from '../types/projectAccelerator';
import { SOFTWARE_ROLE_BUNDLES, type ProjectSeed, type RoleSeedBundle } from './projectRolesSoftware';
import { DATA_CLOUD_SEC_ROLE_BUNDLES } from './projectRolesDataCloudSec';
import { DESIGN_CORE_ROLE_BUNDLES } from './projectRolesDesignCore';
import { buildExpansionProjects } from './projectExpansionBuilder';

export const ALL_ROLE_BUNDLES: RoleSeedBundle[] = [
  ...SOFTWARE_ROLE_BUNDLES,
  ...DATA_CLOUD_SEC_ROLE_BUNDLES,
  ...DESIGN_CORE_ROLE_BUNDLES,
];

export const BUILTIN_CATEGORIES: ProjectCategoryName[] = [
  'Software Development',
  'Data and Artificial Intelligence',
  'Cloud and Infrastructure',
  'Cybersecurity',
  'Design and Business',
  'Core Engineering and Emerging Technology',
];

export const ACCELERATOR_ROLES: AcceleratorRoleDef[] = ALL_ROLE_BUNDLES.map((b) => b.role);

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 72);
}

const CATEGORY_VISUALS: Record<string, { gradient: string; accent: string }> = {
  'Software Development': {
    gradient: 'from-violet-700/80 via-fuchsia-700/60 to-indigo-950',
    accent: '#c084fc',
  },
  'Data and Artificial Intelligence': {
    gradient: 'from-cyan-700/80 via-violet-700/65 to-slate-950',
    accent: '#22d3ee',
  },
  'Cloud and Infrastructure': {
    gradient: 'from-sky-700/80 via-indigo-700/65 to-slate-950',
    accent: '#38bdf8',
  },
  Cybersecurity: {
    gradient: 'from-rose-700/75 via-purple-800/70 to-slate-950',
    accent: '#fb7185',
  },
  'Design and Business': {
    gradient: 'from-fuchsia-700/80 via-pink-700/60 to-indigo-950',
    accent: '#f472b6',
  },
  'Core Engineering and Emerging Technology': {
    gradient: 'from-amber-600/75 via-violet-700/65 to-slate-950',
    accent: '#fbbf24',
  },
};

function getVisual(category: ProjectCategoryName): { gradient: string; accent: string } {
  return CATEGORY_VISUALS[category] || CATEGORY_VISUALS['Software Development'];
}

function buildFolderStructure(role: AcceleratorRoleDef, project: ProjectSeed): string {
  const pkg = slugify(project.title).slice(0, 28) || 'project';
  const cat = role.category;
  if (cat === 'Data and Artificial Intelligence') {
    return `${pkg}/
├── data/
│   ├── raw/                 # Original dataset (gitignored)
│   └── processed/           # Cleaned features / splits
├── notebooks/
│   └── 01_eda_baseline.ipynb
├── src/
│   ├── ingest.py            # Data loader & schema checks
│   ├── features.py          # Preprocessing & transforms
│   ├── train_or_eval.py     # Model / metric pipeline
│   └── app.py               # Serving / dashboard entrypoint
├── tests/
│   └── test_pipeline.py
├── requirements.txt
├── .env.example
└── README.md`;
  }
  if (cat === 'Cloud and Infrastructure') {
    return `${pkg}/
├── infra/
│   ├── main.tf              # Infrastructure as Code modules
│   ├── variables.tf
│   └── outputs.tf
├── ci/
│   └── workflow.yml         # Automated build, scan & deploy
├── monitoring/
│   ├── alerts.yml           # Thresholds & SLO rules
│   └── dashboard.json
├── scripts/
│   └── smoke_check.sh
├── runbooks/
│   └── incident_recovery.md
└── README.md`;
  }
  if (cat === 'Cybersecurity') {
    return `${pkg}/
├── scanner_or_rules/
│   ├── rules.yaml           # Detection / audit checks
│   └── engine.py            # Core analysis module
├── samples/
│   └── benign_test_fixtures/
├── reports/
│   └── findings_template.md # Severity, CVSS, remediation
├── docs/
│   └── threat_model.md      # Scope, assumptions, authorization
├── tests/
│   └── test_rules.py
└── README.md`;
  }
  if (cat === 'Design and Business') {
    return `${pkg}/
├── research/
│   ├── user_interviews.md   # Anonymized insights & pain points
│   └── competitive_audit.md
├── specs/
│   ├── prd_or_brief.md      # Goals, metrics & edge cases
│   └── user_flows.md
├── artifacts/
│   ├── wireframes/          # Exported PNG/SVG frames
│   └── prototypes/          # Shareable Figma/deck link notes
├── analysis/
│   └── kpi_workbook.xlsx    # Funnel, cohort or ROI sheet
└── README.md`;
  }
  if (cat === 'Core Engineering and Emerging Technology') {
    return `${pkg}/
├── cad_or_sim/
│   ├── model_specs.md       # Dimensions, tolerances & assumptions
│   └── simulation_config/
├── firmware_or_control/
│   ├── main_controller.*    # Control loop / logic
│   └── safety_limits.md
├── calc/
│   └── calculations.py      # Physics, load, or budget scripts
├── test_logs/
│   └── validation_results.csv
├── bom/
│   └── bill_of_materials.csv
└── README.md`;
  }
  const isJava = role.slug.includes('java');
  const isPython = role.slug.includes('python');
  const isAndroid = role.slug.includes('android');
  if (isAndroid) {
    return `${pkg}/
├── app/
│   └── src/main/
│       ├── java/com/devlearn/${pkg.replace(/-/g, '')}/
│       │   ├── ui/          # Compose screens & theme
│       │   ├── data/        # Repository, Room DAO, API client
│       │   └── viewmodel/   # UI state & actions
│       └── AndroidManifest.xml
├── app/src/test/            # Unit tests
├── build.gradle.kts
└── README.md`;
  }
  if (isJava) {
    return `${pkg}/
├── src/main/java/com/devlearn/${pkg.replace(/-/g, '')}/
│   ├── controller/          # REST endpoints
│   ├── service/             # Business rules
│   ├── repository/          # JPA / SQL layer
│   └── dto/                 # Validated request/response types
├── src/main/resources/
│   └── application.yml
├── src/test/java/           # JUnit & Mockito tests
├── pom.xml
└── README.md`;
  }
  if (isPython) {
    return `${pkg}/
├── app/
│   ├── main.py              # FastAPI / Flask entrypoint
│   ├── routes/              # API handlers
│   ├── services/            # Core domain logic
│   ├── models.py            # Validation & DB models
│   └── config.py            # Env settings
├── tests/
│   └── test_api.py
├── requirements.txt
├── .env.example
└── README.md`;
  }
  return `${pkg}/
├── src/
│   ├── components/          # Reusable UI modules
│   ├── features/            # Core workflows for ${project.title.split(' ').slice(0, 3).join(' ')}
│   ├── services/            # API client & state helpers
│   └── types/               # Strict TypeScript interfaces
├── tests/
│   └── core.test.ts
├── .env.example
├── package.json
└── README.md`;
}

function buildStarterCode(role: AcceleratorRoleDef, project: ProjectSeed): { label: string; language: string; code: string } {
  if (project.codeHint) return project.codeHint;
  const primaryLang = (role.languages[0] || 'Python').toLowerCase();
  const safeName = project.title.replace(/[^a-zA-Z0-9 ]/g, '').trim();

  if (primaryLang.includes('sql')) {
    return {
      label: `Starter SQL Audit Query (${project.level})`,
      language: 'sql',
      code: `-- ${safeName}: core KPI & data-quality check
WITH cleaned AS (
  SELECT
    entity_id,
    category,
    DATE_TRUNC('month', event_date) AS period_month,
    COALESCE(metric_value, 0) AS metric_value
  FROM source_events
  WHERE event_date IS NOT NULL
)
SELECT
  period_month,
  category,
  COUNT(*) AS record_count,
  ROUND(AVG(metric_value)::numeric, 2) AS avg_metric
FROM cleaned
GROUP BY period_month, category
ORDER BY period_month DESC, avg_metric DESC;`,
    };
  }
  if (primaryLang.includes('java') && !primaryLang.includes('script')) {
    return {
      label: `Starter Spring Service Skeleton (${project.level})`,
      language: 'java',
      code: `// ${safeName} — core domain contract
public record WorkItemRequest(String title, String category, int priority) {}

public class WorkItemValidator {
    public void validate(WorkItemRequest req) {
        if (req.title() == null || req.title().isBlank()) {
            throw new IllegalArgumentException("Title is required.");
        }
        if (req.priority() < 1 || req.priority() > 5) {
            throw new IllegalArgumentException("Priority must be between 1 and 5.");
        }
    }
}`,
    };
  }
  if (primaryLang.includes('kotlin')) {
    return {
      label: `Starter Kotlin UI State (${project.level})`,
      language: 'kotlin',
      code: `// ${safeName} — unidirectional UI state
data class ScreenUiState(
    val isLoading: Boolean = false,
    val items: List<String> = emptyList(),
    val errorMessage: String? = null
)

fun reduceError(state: ScreenUiState, message: String): ScreenUiState =
    state.copy(isLoading = false, errorMessage = message)`,
    };
  }
  if (primaryLang.includes('typescript') || primaryLang.includes('javascript') || primaryLang.includes('html')) {
    return {
      label: `Starter TypeScript Module (${project.level})`,
      language: 'typescript',
      code: `// ${safeName} — typed service boundary
export interface EvaluationInput {
  id: string;
  label: string;
  tags: string[];
}

export function normalizeInput(input: EvaluationInput): EvaluationInput {
  const cleanLabel = input.label.trim();
  if (!cleanLabel) throw new Error('Label cannot be empty.');
  return {
    ...input,
    label: cleanLabel,
    tags: Array.from(new Set(input.tags.map((t) => t.trim().toLowerCase()).filter(Boolean))),
  };
}`,
    };
  }
  if (role.category === 'Cloud and Infrastructure') {
    return {
      label: `Starter Environment Health Check (${project.level})`,
      language: 'bash',
      code: `#!/usr/bin/env bash
set -euo pipefail
# ${safeName} — reproducible smoke verification
TARGET_URL="\${TARGET_URL:-http://localhost:8080/health}"
echo "Checking \${TARGET_URL}..."
curl --fail --silent --show-error "\${TARGET_URL}"
echo ""
echo "Verification complete."`,
    };
  }
  if (role.category === 'Design and Business') {
    return {
      label: `Starter Case Study & Metric Brief (${project.level})`,
      language: 'markdown',
      code: `# ${safeName}
- **Target User:** ${project.targetUsers}
- **Problem Statement:** ${project.problem}
- **Success Metric (Primary):** Define 1 measurable outcome (e.g., task time, conversion, retention)
- **Guardrail Metric:** Track error rate, drop-off, or support tickets
- **Key Assumption to Test:** Write the riskiest belief to validate with 5 real users`,
    };
  }
  return {
    label: `Starter Python Core Pipeline (${project.level})`,
    language: 'python',
    code: `"""${safeName} — modular core entrypoint."""
from dataclasses import dataclass
from typing import List


@dataclass
class RunConfig:
    mode: str = "${project.level.toLowerCase().replace(/\s+/g, '_')}"
    dry_run: bool = True


def validate_inputs(records: List[dict]) -> List[dict]:
    """Drop empty entries early so downstream stages stay predictable."""
    return [row for row in records if row and isinstance(row, dict)]


if __name__ == "__main__":
    cfg = RunConfig()
    cleaned = validate_inputs([{"sample": "${role.slug}"}])
    print(f"Ready [{cfg.mode}]: {len(cleaned)} valid item(s)")`,
  };
}

function buildInstallSteps(role: AcceleratorRoleDef): string {
  const toolNames = role.tools.slice(0, 4).map((t) => t.name).join(', ');
  if (role.category === 'Design and Business') {
    return `Set up your primary workspace using ${toolNames}. Create a shared project folder for research notes, wireframes, KPI sheets, and final presentation exports. Version snapshots after each user-testing pass.`;
  }
  if (role.category === 'Core Engineering and Emerging Technology') {
    return `Prepare your simulation/design bench with ${toolNames}. Document units, safety envelopes, and solver tolerances inside docs/model_specs.md before running baseline simulations.`;
  }
  if (role.category === 'Cloud and Infrastructure') {
    return `Install ${toolNames} locally (prefer rootless/non-prod sandboxes). Configure separate .env.example templates and confirm zero cloud credentials or private keys are tracked in Git.`;
  }
  return `Install ${toolNames}, create an isolated runtime environment (venv / nvm / SDK manager), initialize Git with a clean .gitignore, and copy .env.example to your local environment file before installing packages.`;
}

function buildTestPlan(role: AcceleratorRoleDef, project: ProjectSeed): string[] {
  const base = [
    `Verify the main user flow delivers: ${project.expectedOutput}`,
    `Test invalid, empty, and boundary inputs to confirm clear error messages instead of silent crashes.`,
    `Measure response time, memory/resource usage, or workflow completion speed under realistic sample volume.`,
  ];
  if (role.category === 'Cybersecurity') {
    base.push('Confirm testing runs exclusively on authorized sample fixtures or local sandboxes (zero live unauthorized targets).');
  } else if (role.category === 'Design and Business') {
    base.push('Run a 5-person usability or stakeholder walkthrough and record where reviewers hesitate.');
  } else if (role.category === 'Core Engineering and Emerging Technology') {
    base.push('Run sensitivity/tolerance checks and log pass/fail margins against safety limits in test_logs/.');
  } else {
    base.push('Run automated unit tests and verify secrets, API inputs, and error handlers before publishing.');
  }
  return base;
}

function buildDeployGuide(role: AcceleratorRoleDef, project: ProjectSeed): string[] {
  if (role.category === 'Design and Business') {
    return [
      'Export clean, readable artifact previews (PNG/PDF) and organize links inside a single index README.',
      'Publish clickable Figma/deck prototypes with view-only access and verify links work in an incognito window.',
      'Document key metrics, trade-offs, and next iterations so recruiters can scan the story in under 2 minutes.',
    ];
  }
  if (role.category === 'Core Engineering and Emerging Technology') {
    return [
      'Export CAD/schematic views, block diagrams, and validation plots into docs/assets/.',
      'Pin exact library/simulator versions in your repository and include a bill of materials or setup sheet.',
      'Record a concise demo clip showing baseline behavior plus one fault/edge-case recovery.',
    ];
  }
  return [
    `Host the ${project.level} build on a student-friendly free tier appropriate to the stack (e.g., Vercel/Netlify for frontend, Render/Railway/Fly/Docker container for APIs, or Streamlit/Hugging Face Spaces for ML demos).`,
    'Set environment variables in the host dashboard — never commit .env files or live API keys to GitHub.',
    'Push clean commits with meaningful messages, a working live demo URL (or reproducible run steps), and updated screenshots.',
  ];
}

function buildResources(role: AcceleratorRoleDef, project: ProjectSeed): ProjectResourceDef[] {
  const docLinks: ProjectResourceDef[] = role.tools.slice(0, 4).map((tool) => ({
    label: `${tool.name} Official Docs`,
    type: 'docs',
    url: tool.officialUrl,
  }));
  return [
    {
      label: `DEVLEARN ${role.name} Career Roadmap`,
      type: 'course',
      url: `/careers/${role.devlearnCareerId}`,
    },
    {
      label: 'DEVLEARN Full-Length Video Courses',
      type: 'course',
      url: `/academy?q=${encodeURIComponent(role.name)}`,
    },
    {
      label: `Interview Prep: ${project.skills[0] || role.name}`,
      type: 'guide',
      url: `/interviews?q=${encodeURIComponent(role.name)}`,
    },
    ...docLinks,
  ];
}

function buildStages(role: AcceleratorRoleDef, project: ProjectSeed, meta: (typeof PROJECT_LEVEL_META)[keyof typeof PROJECT_LEVEL_META]): ProjectStageGuide[] {
  const folderTree = buildFolderStructure(role, project);
  const starterCode = buildStarterCode(role, project);
  const toolNames = role.tools.slice(0, 5).map((t) => t.name).join(', ');
  const skillList = project.skills.join(', ');
  const apiList = project.apisDatasets.join(', ');

  return [
    {
      stageNumber: 1,
      stageKey: 'understand',
      title: 'Understand',
      summary: `Grasp the real-world problem, scope boundaries, and success criteria for "${project.title}".`,
      checklist: [
        'Write a 2-sentence problem summary in your own words',
        `List the top 3 needs of ${project.targetUsers}`,
        'Define 1 primary success metric and 3 MVP must-have features',
        'Note what is intentionally out of scope for v1',
      ],
      details: [
        { heading: 'Problem Statement', content: project.problem },
        { heading: 'Real-World Use Case', content: project.useCase },
        { heading: 'Target Users', content: project.targetUsers },
        { heading: 'Expected Final Output', content: `${project.expectedOutput} (${meta.projectType} · ${meta.objective}).` },
      ],
    },
    {
      stageNumber: 2,
      stageKey: 'learn',
      title: 'Learn',
      summary: `Close missing skill gaps for ${role.name} before writing production code.`,
      checklist: project.skills.map((s) => `Review core fundamentals of ${s}`),
      details: [
        { heading: 'Prerequisite & Missing Skills', content: `Required skills for this build: ${skillList}. Check the Skill Gap tab to see which ones are already completed in your DEVLEARN progress.` },
        { heading: 'Recommended Role Tools', content: `Focus on ${toolNames}. Stick to free or student-tier editions first before considering paid upgrades.` },
        { heading: 'DEVLEARN Course Integration', content: `Open the linked ${role.name} career roadmap and full-length video academy courses right from the Resources list below.` },
      ],
    },
    {
      stageNumber: 3,
      stageKey: 'plan',
      title: 'Plan',
      summary: `Design clean architecture, data contracts, and module milestones for ${project.title}.`,
      checklist: [
        'Sketch a clear input → processing → output architecture diagram',
        `Map data sources/APIs: ${apiList}`,
        'Break the build into 3–5 small deliverable milestones',
        'Confirm security/privacy boundaries and failure fallback behavior',
      ],
      details: [
        { heading: 'Architecture Approach', content: `Structure this ${project.level} ${role.name} project around decoupled layers: input validation, core ${project.skills[0] || role.name} logic, storage/integration adapter, and user-facing output.` },
        { heading: 'Data & API Selection', content: `Primary inputs & datasets: ${apiList}. Keep raw sample data small, anonymized, and documented inside your repo.` },
        { heading: 'Technology Selection', content: `Primary languages: ${role.languages.join(', ')}. Selected tooling: ${toolNames}.` },
      ],
    },
    {
      stageNumber: 4,
      stageKey: 'build',
      title: 'Build',
      summary: `Implement "${project.title}" module by module with clean structure and working checkpoints.`,
      checklist: [
        'Create repository and initialize folder structure below',
        'Implement core happy-path module with sample data',
        `Integrate required APIs/datasets (${project.apisDatasets[0] || 'local fixtures'})`,
        'Add clean validation, error states, and configuration env handling',
      ],
      details: [
        { heading: 'Environment Setup & Installation', content: buildInstallSteps(role) },
        { heading: 'Recommended Folder Structure', content: folderTree },
        { heading: 'Module-by-Module Sequence', content: `1) Data/Input schema & fixtures → 2) Core ${project.skills[0] || 'domain'} engine → 3) Integration with ${project.skills[1] || 'storage/UI'} → 4) User-facing dashboard/CLI/API → 5) Error handling & logging.` },
      ],
      codeSnippet: starterCode,
    },
    {
      stageNumber: 5,
      stageKey: 'test',
      title: 'Test',
      summary: 'Validate correctness, edge cases, performance, and safety before deployment.',
      checklist: buildTestPlan(role, project),
      details: [
        { heading: 'Functional & Edge-Case Verification', content: `Test both normal flows and hostile/empty inputs against "${project.expectedOutput}".` },
        { heading: 'Performance & Reliability', content: `Record baseline latency, throughput, accuracy, or usability numbers so you can cite honest measurements in interviews.` },
        { heading: 'Debugging Strategy', content: 'Reproduce issues with the smallest failing input, isolate the responsible layer, check assumptions on types/shapes, and add a regression check once resolved.' },
      ],
    },
    {
      stageNumber: 6,
      stageKey: 'deploy',
      title: 'Deploy',
      summary: 'Package, secure secrets, host your live build, and publish a clean GitHub repository.',
      checklist: [
        'Confirm zero secrets, passwords, or raw private datasets are committed',
        'Configure production environment variables via host dashboard',
        'Verify deployed demo or reproducible local run instructions on a fresh clone',
        'Add repository description, topics, and license file',
      ],
      details: [
        { heading: 'Hosting & Rollout Steps', content: buildDeployGuide(role, project).join('\n\n') },
        { heading: 'GitHub Repository Checklist', content: `Include clear setup commands, sample .env.example, pinned dependency versions, and a working demo link or screenshots.` },
      ],
    },
    {
      stageNumber: 7,
      stageKey: 'present',
      title: 'Present',
      summary: 'Turn your finished build into a sharp README, resume bullet, and interview story.',
      checklist: [
        'Write a recruiter-friendly README with problem, architecture, screenshots, and setup',
        'Add the verified resume bullet below (customize with your real measured numbers)',
        'Practice answering the 4 project-specific viva questions aloud',
        'Record a 60–90 second demo walkthrough of the live flow',
      ],
      details: [
        { heading: 'Resume Bullet Guidance', content: `Built ${project.title} for ${project.targetUsers} using ${role.languages.slice(0, 2).join('/')} and ${project.skills.slice(0, 3).join(', ')}. Replace bracketed outcomes with your actual tested metrics — never exaggerate numbers.` },
        { heading: 'Interview Story Framework (STAR)', content: `Situation: ${project.problem} → Task: Deliver ${project.expectedOutput} → Action: Explain why you chose ${role.tools.slice(0, 2).map((t) => t.name).join(' & ')} → Result: Share verified benchmarks & lessons learned.` },
        { heading: 'Placement Focus', content: project.interviewFocus },
      ],
    },
  ];
}

function buildProjectFromSeed(role: AcceleratorRoleDef, project: ProjectSeed, index: number): AcceleratorProject {
  const meta = PROJECT_LEVEL_META[project.level];
  const visual = getVisual(role.category);
  const slug = `${role.slug}-${slugify(project.title)}`;
  const id = `proj_${role.slug}_${index + 1}`;
  const resumeDesc = `Designed and built ${project.title} (${project.level}) using ${role.languages.slice(0, 2).join(', ')} and ${project.skills.slice(0, 3).join(', ')} to address: ${project.problem.replace(/\.$/, '')}.`;

  return {
    id,
    slug,
    roleSlug: role.slug,
    roleName: role.name,
    category: role.category,
    level: project.level,
    projectType: meta.projectType,
    title: project.title,
    overview: `${project.useCase} Tailored for aspiring ${role.name}s as a ${meta.projectType.toLowerCase()} to ${meta.objective.toLowerCase()}.`,
    problemStatement: project.problem,
    realWorldUseCase: project.useCase,
    targetUsers: project.targetUsers,
    requiredSkills: project.skills,
    programmingLanguages: role.languages,
    tools: role.tools,
    apisAndDatasets: project.apisDatasets,
    estimatedTime: meta.estimatedTime,
    expectedOutput: project.expectedOutput,
    industryRelevance: `Applies real ${role.name} workflows used across ${project.industries.join(', ') || role.industries.join(', ')}.`,
    industries: project.industries.length ? project.industries : [...role.industries],
    interviewRelevance: project.interviewFocus,
    resumeDescription: resumeDesc,
    githubRequirements: [
      'Clean README with problem statement, architecture diagram, and screenshots',
      'Reproducible setup instructions with .env.example (no secrets committed)',
      'Modular source structure with meaningful commit history',
      'Automated tests or verification log demonstrating expected outputs',
      'Documented trade-offs, limitations, and future improvements',
    ],
    visualGradient: visual.gradient,
    visualAccent: visual.accent,
    resources: buildResources(role, project),
    stages: buildStages(role, project, meta),
    vivaQuestions: [
      {
        question: `Why did you pick this architecture and ${role.tools[0]?.name || role.languages[0]} for ${project.title}?`,
        focus: 'Architecture trade-offs & tool justification',
      },
      {
        question: `How does your solution handle unexpected inputs or failure cases in ${project.skills[0] || 'the core module'}?`,
        focus: 'Error handling, validation & reliability',
      },
      {
        question: `If usage grew 10x for ${project.targetUsers}, what bottleneck would hit first and how would you solve it?`,
        focus: 'Scalability & performance awareness',
      },
      {
        question: `Which specific concept from ${project.interviewFocus.split(',')[0]} mattered most while building this project?`,
        focus: 'Technical depth & honest reflection',
      },
    ],
    reviewStatus: 'approved',
    projectGroup: 'original_core',
    expansionBatch: 1,
    originalProject: true,
    projectVersion: 1,
  };
}

export const ACCELERATOR_ORIGINAL_PROJECTS: AcceleratorProject[] = ALL_ROLE_BUNDLES.flatMap((bundle) =>
  bundle.projects.map((seed, idx) => buildProjectFromSeed(bundle.role, seed, idx))
);

export const ACCELERATOR_EXPANSION_PROJECTS: AcceleratorProject[] = buildExpansionProjects(ACCELERATOR_ROLES);

export const ACCELERATOR_PROJECTS: AcceleratorProject[] = [
  ...ACCELERATOR_ORIGINAL_PROJECTS,
  ...ACCELERATOR_EXPANSION_PROJECTS,
];

export function buildCustomProjectObject(input: {
  id: string;
  role: AcceleratorRoleDef;
  level: AcceleratorProject['level'];
  title: string;
  problemStatement: string;
  realWorldUseCase: string;
  targetUsers: string;
  requiredSkills: string[];
  apisAndDatasets: string[];
  expectedOutput: string;
  industries: string[];
  interviewRelevance: string;
  isCustom?: boolean;
}): AcceleratorProject {
  const seed: ProjectSeed = {
    level: input.level,
    title: input.title,
    problem: input.problemStatement,
    useCase: input.realWorldUseCase,
    targetUsers: input.targetUsers,
    skills: input.requiredSkills,
    apisDatasets: input.apisAndDatasets,
    expectedOutput: input.expectedOutput,
    industries: input.industries.length ? input.industries : [...ALL_INDUSTRIES.slice(0, 2)],
    interviewFocus: input.interviewRelevance,
  };
  const base = buildProjectFromSeed(input.role, seed, 99);
  return {
    ...base,
    id: input.id,
    slug: `${input.role.slug}-${slugify(input.title)}`,
    isCustom: true,
    reviewStatus: 'approved',
  };
}

export interface SkillReadinessResult {
  completedSkills: string[];
  missingSkills: string[];
  inProgressSkills: string[];
  readinessPercent: number;
  recommendedRoutes: Array<{ label: string; href: string }>;
}

export function computeSkillReadiness(
  project: AcceleratorProject,
  progressMap: Record<string, { skillTitle: string; skillId: string; status: string; careerId: string }>
): SkillReadinessResult {
  const entries = Object.values(progressMap || {});
  const completedTokens = entries
    .filter((e) => e.status === 'completed')
    .map((e) => `${e.skillTitle} ${e.skillId}`.toLowerCase());
  const inProgTokens = entries
    .filter((e) => e.status === 'in_progress')
    .map((e) => `${e.skillTitle} ${e.skillId}`.toLowerCase());

  const completedSkills: string[] = [];
  const inProgressSkills: string[] = [];
  const missingSkills: string[] = [];

  for (const skill of project.requiredSkills) {
    const norm = skill.toLowerCase();
    const parts = norm.split(/[^a-z0-9+#.]+/).filter((p) => p.length >= 2);
    const isMatch = (list: string[]) =>
      list.some((item) => item.includes(norm) || (parts.length > 0 && parts.some((p) => p.length >= 3 && item.includes(p))));

    if (isMatch(completedTokens)) {
      completedSkills.push(skill);
    } else if (isMatch(inProgTokens)) {
      inProgressSkills.push(skill);
    } else {
      missingSkills.push(skill);
    }
  }

  const total = Math.max(1, project.requiredSkills.length);
  const weighted = completedSkills.length + inProgressSkills.length * 0.45;
  const readinessPercent = Math.min(100, Math.round((weighted / total) * 100));

  const recommendedRoutes: Array<{ label: string; href: string }> = [
    {
      label: `Open ${project.roleName} Roadmap`,
      href: `/careers/${project.roleSlug}`,
    },
    ...missingSkills.slice(0, 3).map((skill) => ({
      label: `Learn ${skill} Courses`,
      href: `/academy?q=${encodeURIComponent(skill)}`,
    })),
  ];

  return {
    completedSkills,
    missingSkills,
    inProgressSkills,
    readinessPercent,
    recommendedRoutes,
  };
}

export function getAllUniqueTools(roles: AcceleratorRoleDef[] = ACCELERATOR_ROLES): Array<ProjectToolDef & { roles: string[] }> {
  const map = new Map<string, ProjectToolDef & { roles: string[] }>();
  for (const role of roles) {
    for (const tool of role.tools) {
      const key = tool.name.toLowerCase();
      const existing = map.get(key);
      if (existing) {
        if (!existing.roles.includes(role.name)) existing.roles.push(role.name);
      } else {
        map.set(key, { ...tool, roles: [role.name] });
      }
    }
  }
  return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
}

export function generateReadmeMarkdown(
  project: AcceleratorProject,
  notes: { githubUrl?: string; liveUrl?: string; customNotes?: string } = {}
): string {
  const techList = project.tools.slice(0, 6).map((t) => `- **${t.name}** — ${t.purpose}`).join('\n');
  const features = project.stages[0]?.checklist.map((c) => `- [ ] ${c}`).join('\n') || '- [ ] Core workflow implemented';
  const reqDocs = project.githubRequirements.map((r) => `- [ ] ${r}`).join('\n');
  const folder = project.stages.find((s) => s.stageKey === 'build')?.details.find((d) => d.heading.includes('Folder'))?.content || '';

  return `# ${project.title}

> **${project.roleName}** · **${project.level}** (${project.projectType}) · Estimated: ${project.estimatedTime}

## Overview
${project.overview}

## Problem Statement
${project.problemStatement}

## Real-World Use Case
${project.realWorldUseCase}

- **Target Users:** ${project.targetUsers}
- **Expected Output:** ${project.expectedOutput}
- **Industries:** ${project.industries.join(', ')}

## Links
- **Live Demo:** ${notes.liveUrl || '_Add deployed URL here_'}
- **Repository:** ${notes.githubUrl || '_Add GitHub URL here_'}

## Tech Stack & Tools
- **Languages:** ${project.programmingLanguages.join(', ')}
${techList}

## Folder Structure
\`\`\`text
${folder}
\`\`\`

## Setup & Installation
1. Clone the repository.
2. Copy \`.env.example\` to \`.env\` and fill in required local values (never commit real secrets).
3. Install dependencies and run with the provided sample dataset (${project.apisAndDatasets.join(', ')}).

## Key Milestones
${features}

## Documentation Checklist
${reqDocs}

## Notes & Results
${notes.customNotes?.trim() || '_Record actual test metrics, latency/accuracy benchmarks, and screenshots here._'}

## Interview Focus
${project.interviewRelevance}
`;
}
