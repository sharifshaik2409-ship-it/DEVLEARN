export type ProjectDifficulty =
  | 'Beginner'
  | 'Intermediate'
  | 'Advanced'
  | 'Industry Level'
  | 'Placement Pro';

export type ProjectCategoryName =
  | 'Software Development'
  | 'Data and Artificial Intelligence'
  | 'Cloud and Infrastructure'
  | 'Cybersecurity'
  | 'Design and Business'
  | 'Core Engineering and Emerging Technology'
  | string;

export type ProjectStageKey =
  | 'understand'
  | 'learn'
  | 'plan'
  | 'build'
  | 'test'
  | 'deploy'
  | 'present';

export type FlowchartNodeStatus = 'pending' | 'current' | 'completed' | 'blocked';

export type ToolPricing = 'Free' | 'Freemium' | 'Paid';

export interface ProjectToolDef {
  name: string;
  category: string;
  pricing: ToolPricing;
  officialUrl: string;
  purpose: string;
}

export interface ProjectResourceDef {
  label: string;
  type: 'docs' | 'course' | 'dataset' | 'api' | 'guide';
  url: string;
}

export interface ProjectStageGuide {
  stageNumber: number;
  stageKey: ProjectStageKey;
  title: string;
  summary: string;
  checklist: string[];
  details: Array<{ heading: string; content: string }>;
  codeSnippet?: { label: string; language: string; code: string };
}

export type ProjectGroup = 'original_core' | 'real_world_expansion';

export type ExpansionCategory =
  | 'Real-World Problem Solver'
  | 'Industry Innovation Project'
  | 'Automation Project'
  | 'Smart Technology Project'
  | 'Social Impact / Enterprise Project';

export interface TechnicalRequirementsDef {
  frameworks: string[];
  libraries: string[];
  database: string;
  hardwareComponents: string;
  cloudServices: string;
}

export interface ProjectAiPromptDef {
  purpose: string;
  prompt: string;
}

export interface Step13Item {
  stepNumber: number;
  title: string;
  instruction: string;
}

export interface FlowchartNodeSpec {
  id: string;
  label: string;
  sublabel: string;
  x: number;
  y: number;
  stageKey?: ProjectStageKey;
  kind?: 'start' | 'end' | 'branch' | 'normal';
  description: string;
}

export interface FlowchartEdgeSpec {
  id: string;
  source: string;
  target: string;
  label?: string;
  dashed?: boolean;
  color?: string;
}

export interface CustomFlowchartSpec {
  nodes: FlowchartNodeSpec[];
  edges: FlowchartEdgeSpec[];
}

export interface AcceleratorProject {
  id: string;
  slug: string;
  roleSlug: string;
  roleName: string;
  category: ProjectCategoryName;
  level: ProjectDifficulty;
  projectType: string;
  title: string;
  overview: string;
  problemStatement: string;
  realWorldUseCase: string;
  targetUsers: string;
  requiredSkills: string[];
  programmingLanguages: string[];
  tools: ProjectToolDef[];
  apisAndDatasets: string[];
  estimatedTime: string;
  expectedOutput: string;
  industryRelevance: string;
  industries: string[];
  interviewRelevance: string;
  resumeDescription: string;
  githubRequirements: string[];
  visualGradient: string;
  visualAccent: string;
  resources: ProjectResourceDef[];
  stages: ProjectStageGuide[];
  vivaQuestions: Array<{ question: string; focus: string }>;
  isCustom?: boolean;
  reviewStatus?: 'approved' | 'draft' | 'archived';
  // Real-World Expansion metadata (preserves all original 5 projects intact)
  projectGroup?: ProjectGroup;
  expansionBatch?: number;
  originalProject?: boolean;
  projectVersion?: number;
  expansionCategory?: ExpansionCategory;
  whyExistingInsufficient?: string;
  proposedSolution?: string;
  practicalBenefits?: string[];
  limitationsAndAssumptions?: string[];
  technicalRequirements?: TechnicalRequirementsDef;
  stepGuide13?: Step13Item[];
  aiPrompts?: ProjectAiPromptDef[];
  customFlowchart?: CustomFlowchartSpec;
  securityLabNotice?: string;
  portfolioChecklist?: string[];
}

export const EXPANSION_CATEGORIES: ExpansionCategory[] = [
  'Real-World Problem Solver',
  'Industry Innovation Project',
  'Automation Project',
  'Smart Technology Project',
  'Social Impact / Enterprise Project',
];

export const EXPANSION_CATEGORY_META: Record<
  ExpansionCategory,
  { short: string; description: string; badgeClass: string; accent: string }
> = {
  'Real-World Problem Solver': {
    short: 'Problem Solver',
    description: 'Solves an actual problem faced by people or organizations',
    badgeClass: 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200',
    accent: '#34d399',
  },
  'Industry Innovation Project': {
    short: 'Industry Innovation',
    description: 'Addresses a practical challenge in a specific industry',
    badgeClass: 'border-cyan-400/50 bg-cyan-500/15 text-cyan-200',
    accent: '#22d3ee',
  },
  'Automation Project': {
    short: 'Automation',
    description: 'Reduces manual work, cost, time, or operational errors',
    badgeClass: 'border-amber-400/50 bg-amber-500/15 text-amber-200',
    accent: '#fbbf24',
  },
  'Smart Technology Project': {
    short: 'Smart Tech',
    description: 'Uses AI, IoT, cloud, analytics, or robotics where appropriate',
    badgeClass: 'border-violet-400/50 bg-violet-500/15 text-violet-200',
    accent: '#a78bfa',
  },
  'Social Impact / Enterprise Project': {
    short: 'Social / Enterprise',
    description: 'Solves a community need or builds a practical business solution',
    badgeClass: 'border-fuchsia-400/50 bg-fuchsia-500/15 text-fuchsia-200',
    accent: '#f472b6',
  },
};

export interface AcceleratorRoleDef {
  slug: string;
  name: string;
  category: ProjectCategoryName;
  summary: string;
  devlearnCareerId: string;
  languages: string[];
  industries: string[];
  iconKey: string;
  tools: ProjectToolDef[];
  isCustom?: boolean;
}

export interface StudentProjectState {
  projectId: string;
  status: 'not_started' | 'in_progress' | 'completed';
  currentStageKey: ProjectStageKey;
  nodeStates: Record<string, FlowchartNodeStatus>;
  nodeNotes: Record<string, string>;
  bookmarked: boolean;
  githubUrl: string;
  liveUrl: string;
  readmeNotes: string;
  checklistDone: string[];
  updatedAt: string;
}

export interface ProjectMentorMessage {
  id: string;
  projectId: string;
  stageKey: ProjectStageKey;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
}

export const ALL_INDUSTRIES = [
  'Automobile',
  'Aerospace',
  'Defence Manufacturing',
  'EV Manufacturing',
  'Healthcare',
  'Banking and Finance',
  'Education',
  'E-commerce',
  'Agriculture',
  'Renewable Energy',
  'Construction',
  'Telecommunications',
  'Logistics',
  'Manufacturing',
] as const;

export const PROJECT_LEVEL_ORDER: ProjectDifficulty[] = [
  'Beginner',
  'Intermediate',
  'Advanced',
  'Industry Level',
  'Placement Pro',
];

export const PROJECT_LEVEL_META: Record<
  ProjectDifficulty,
  { projectType: string; objective: string; badgeClass: string; estimatedTime: string }
> = {
  Beginner: {
    projectType: 'Foundation Project',
    objective: 'Apply fundamental concepts',
    badgeClass: 'border-emerald-400/45 bg-emerald-500/15 text-emerald-200',
    estimatedTime: '1–2 weeks',
  },
  Intermediate: {
    projectType: 'Skill Integration Project',
    objective: 'Combine multiple technical skills',
    badgeClass: 'border-cyan-400/45 bg-cyan-500/15 text-cyan-200',
    estimatedTime: '2–3 weeks',
  },
  Advanced: {
    projectType: 'Real-World Project',
    objective: 'Solve an actual problem',
    badgeClass: 'border-violet-400/45 bg-violet-500/15 text-violet-200',
    estimatedTime: '3–5 weeks',
  },
  'Industry Level': {
    projectType: 'Professional Project',
    objective: 'Demonstrate industry workflows',
    badgeClass: 'border-fuchsia-400/45 bg-fuchsia-500/15 text-fuchsia-200',
    estimatedTime: '4–6 weeks',
  },
  'Placement Pro': {
    projectType: 'Portfolio-Worthy Project',
    objective: 'Demonstrate job-ready capability',
    badgeClass: 'border-amber-400/50 bg-amber-500/15 text-amber-200',
    estimatedTime: '5–8 weeks',
  },
};
