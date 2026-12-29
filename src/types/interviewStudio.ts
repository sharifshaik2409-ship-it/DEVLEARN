export type InterviewCategory =
  | 'Software Engineering Interview'
  | 'Data Science Interview'
  | 'AI Engineer Interview'
  | 'Data Analyst Interview'
  | 'Cybersecurity Interview'
  | 'Cloud and DevOps Interview'
  | 'HR Interview'
  | 'Managerial and Behavioral Interview'
  | 'Internship Interview'
  | 'Company-Style Interview';

export type InterviewMode =
  | 'Practice Mode'
  | 'Real Interview Mode'
  | 'Technical Round'
  | 'HR Round'
  | 'Project Review Round'
  | 'Final Placement Simulation';

export type InterviewStageKey =
  | 'intro'
  | 'fundamentals'
  | 'technical'
  | 'project'
  | 'behavioral'
  | 'closing';

export type InterviewLanguage = 'English' | 'Telugu' | 'Hindi';
export type InterviewDifficulty = 'Beginner' | 'Intermediate' | 'Advanced';
export type InterviewDuration = 20 | 30 | 45 | 60;
export type InterviewStyle = 'Friendly & Encouraging' | 'Balanced Professional' | 'Strict Technical Bar';

export interface InterviewStageDef {
  key: InterviewStageKey;
  label: string;
  description: string;
  ratioOfDuration: number;
  skillsEvaluated: string[];
}

export interface InterviewConfig {
  roleSlug: string;
  roleName: string;
  experienceLevel: string;
  category: InterviewCategory;
  difficulty: InterviewDifficulty;
  language: InterviewLanguage;
  interviewStyle: InterviewStyle;
  interviewMode: InterviewMode;
  durationMinutes: InterviewDuration;
  companyPattern?: string;
  useStudentProjects: boolean;
  permittedProjectIds: string[];
}

export interface AnswerAnalysis {
  relevance: number;
  technicalAccuracy: number;
  conceptualUnderstanding: number;
  clarity: number;
  structure: number;
  problemSolving: number;
  practicalApplication: number;
  communication: number;
  wordCount: number;
  feedbackNote: string;
  missingConcepts: string[];
  strongPoints: string[];
  starBreakdown?: {
    situation: number;
    task: number;
    action: number;
    result: number;
    reflection: number;
  };
}

export interface InterviewTurnRecord {
  id: string;
  turnNumber: number;
  stageKey: InterviewStageKey;
  questionText: string;
  answerTranscript: string;
  inputMode: 'voice' | 'text';
  hintText?: string;
  isFollowUp?: boolean;
  analysis: AnswerAnalysis;
  createdAt: string;
}

export interface InterviewQuestionReview {
  turnNumber: number;
  stageKey: InterviewStageKey;
  questionText: string;
  answerTranscript: string;
  score: number;
  relevanceLabel: 'Strong' | 'Solid' | 'Needs Depth' | 'Off-Topic';
  strengths: string[];
  missingConcepts: string[];
  suggestedImprovement: string;
  starBreakdown?: AnswerAnalysis['starBreakdown'];
}

export interface InterviewFeedbackReport {
  sessionId: string;
  generatedAt: string;
  durationSeconds: number;
  targetDurationMinutes: number;
  questionsAsked: number;
  questionsAnswered: number;
  overallScore: number;
  technicalScore: number;
  communicationScore: number;
  problemSolvingScore: number;
  conceptualScore: number;
  projectScore: number;
  behavioralScore: number;
  confidenceScore?: number;
  accuracyScore?: number;
  scoringFormula: string;
  disclaimer: string;
  strengths: string[];
  improvementAreas: string[];
  questionReviews: InterviewQuestionReview[];
  topicsToRevise: string[];
  recommendedCourses: Array<{ label: string; route: string }>;
  recommendedProjects: Array<{ id: string; title: string; route: string }>;
  nextDifficulty: InterviewDifficulty;
}

export interface InterviewSessionRecord {
  id: string;
  ownerId: string;
  config: InterviewConfig;
  status: 'active' | 'completed' | 'ended_early';
  currentStageKey: InterviewStageKey;
  pendingQuestion: {
    text: string;
    stageKey: InterviewStageKey;
    hintText?: string;
    isFollowUp?: boolean;
    isBehavioral?: boolean;
  } | null;
  turns: InterviewTurnRecord[];
  sessionNotes: string;
  elapsedSeconds: number;
  startedAt: string;
  completedAt?: string;
  report?: InterviewFeedbackReport;
  permittedProjectContext: Array<{
    id: string;
    title: string;
    summary: string;
    tools: string[];
  }>;
}

export const INTERVIEW_CATEGORIES: InterviewCategory[] = [
  'Software Engineering Interview',
  'Data Science Interview',
  'AI Engineer Interview',
  'Data Analyst Interview',
  'Cybersecurity Interview',
  'Cloud and DevOps Interview',
  'HR Interview',
  'Managerial and Behavioral Interview',
  'Internship Interview',
  'Company-Style Interview',
];

export const INTERVIEW_MODES: Array<{ key: InterviewMode; desc: string }> = [
  { key: 'Practice Mode', desc: 'Pause/resume, hints, immediate tips & retry option' },
  { key: 'Real Interview Mode', desc: 'No hints, realistic one-question flow, full post-report' },
  { key: 'Technical Round', desc: 'Deep role-specific technical & problem-solving focus' },
  { key: 'HR Round', desc: 'Communication, culture fit & situational STAR evaluation' },
  { key: 'Project Review Round', desc: 'Architecture & ownership drill from your DEVLEARN projects' },
  { key: 'Final Placement Simulation', desc: 'Full 6-stage mixed technical + project + HR simulation' },
];

export const INTERVIEW_STAGES: InterviewStageDef[] = [
  {
    key: 'intro',
    label: 'Introduction',
    description: 'Welcome, self-introduction, education & career interests',
    ratioOfDuration: 0.1,
    skillsEvaluated: ['Communication', 'Clarity', 'Motivation'],
  },
  {
    key: 'fundamentals',
    label: 'Fundamentals',
    description: 'Core concepts & role-related foundational understanding',
    ratioOfDuration: 0.25,
    skillsEvaluated: ['Core Theory', 'Accuracy', 'Reasoning'],
  },
  {
    key: 'technical',
    label: 'Technical & Scenarios',
    description: 'Intermediate domain problems, architecture & trade-offs',
    ratioOfDuration: 0.3,
    skillsEvaluated: ['Problem Solving', 'System Thinking', 'Applied Depth'],
  },
  {
    key: 'project',
    label: 'Project Discussion',
    description: 'Real project decisions, challenges, ownership & lessons',
    ratioOfDuration: 0.2,
    skillsEvaluated: ['Practical Application', 'Ownership', 'Debugging'],
  },
  {
    key: 'behavioral',
    label: 'Behavioral & HR',
    description: 'Teamwork, conflict resolution, ethics & career direction',
    ratioOfDuration: 0.1,
    skillsEvaluated: ['STAR Structure', 'Teamwork', 'Self-Awareness'],
  },
  {
    key: 'closing',
    label: 'Closing',
    description: 'Candidate questions, wrap-up & next steps',
    ratioOfDuration: 0.05,
    skillsEvaluated: ['Curiosity', 'Professionalism'],
  },
];

export const INTERVIEW_DURATION_OPTIONS: InterviewDuration[] = [20, 30, 45, 60];
export const INTERVIEW_LANGUAGES: InterviewLanguage[] = ['English', 'Telugu', 'Hindi'];
export const INTERVIEW_STYLES: InterviewStyle[] = [
  'Friendly & Encouraging',
  'Balanced Professional',
  'Strict Technical Bar',
];
export const COMPANY_STYLE_PATTERNS = [
  'Product Engineering Pattern (DSA + System Design + Behavioral)',
  'Cloud & Platform Pattern (Reliability + Debugging + Ownership)',
  'Data & Analytics Pattern (SQL + Metrics + Business Cases)',
  'AI Startup Pattern (Applied LLMs + Rapid Prototyping + Trade-offs)',
  'Enterprise IT Pattern (Core CS + OOP/DBMS + HR Fit)',
];
