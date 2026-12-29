export type GameDomain =
  | 'Software Engineering'
  | 'Data Science & Analytics'
  | 'AI & Generative AI'
  | 'Cybersecurity'
  | 'Cloud & DevOps'
  | 'UI/UX & Product Management'
  | 'Engineering';

export type GameEngineType =
  | 'sql_sandbox'
  | 'sequence_builder'
  | 'architecture_board'
  | 'code_debug'
  | 'scenario_sim';

export type GameDifficulty = 'Beginner' | 'Intermediate' | 'Advanced';
export type GameMode =
  | 'Practice'
  | 'Career Mission'
  | 'Timed Challenge'
  | 'Daily Challenge';

export interface SqlTableData {
  name: string;
  columns: string[];
  rows: Array<Array<string | number>>;
}

export interface GameChallengeDef {
  id: string;
  roundNumber?: number;
  difficulty: GameDifficulty;
  title: string;
  briefing: string;
  hint: string;
  hintLevel2?: string;
  hintLevel3?: string;
  explanation: string;
  xpReward: number;
  coinsReward: number;
  // Code debug engine
  codeLines?: string[];
  buggyLineIndex?: number;
  fixOptions?: Array<{ id: string; label: string }>;
  correctFixId?: string;
  testCases?: Array<{ input: string; expected: string }>;
  // Sequence builder engine
  sequenceItems?: Array<{ id: string; label: string; detail: string }>;
  correctSequenceOrder?: string[];
  // Architecture / Drag & Drop board engine
  boardTitle?: string;
  boardSlots?: Array<{ id: string; label: string; acceptsTag?: string }>;
  paletteItems?: Array<{ id: string; label: string; tag: string; cost?: number; reliability?: number }>;
  correctSlotMap?: Record<string, string[]>;
  // SQL Sandbox engine
  sqlTables?: SqlTableData[];
  starterSql?: string;
  expectedSqlKeywords?: string[];
  expectedResultRowsCount?: number;
  expectedColumns?: string[];
  sampleSolutionSql?: string;
  // Scenario simulator engine
  scenarioContext?: string;
  artifactType?: 'email' | 'logs' | 'dataset' | 'metrics' | 'prompt' | 'flight' | 'ui_audit';
  artifactLines?: string[];
  metricsSnapshot?: Array<{ label: string; value: string; tone?: 'good' | 'warn' | 'bad' }>;
  decisionOptions?: Array<{ id: string; label: string; detail: string }>;
  correctOptionId?: string;
  // Optional multi-slider calibration (ML / Aerospace / Prompt)
  parameterQuestion?: {
    label: string;
    min: number;
    max: number;
    step: number;
    unit: string;
    idealMin: number;
    idealMax: number;
  };
}

export interface ArenaGameDef {
  slug: string;
  number: number;
  title: string;
  domain: GameDomain;
  engineType: GameEngineType;
  tagline: string;
  description: string;
  skillsTaught: string[];
  relatedRoleSlugs: string[];
  baseXp: number;
  baseCoins: number;
  isPublished: boolean;
  isCyberSimulation?: boolean;
  accentFrom: string;
  accentTo: string;
  challenges: GameChallengeDef[];
  isCustom?: boolean;
}

export interface ArenaPlayerProfile {
  ownerId: string;
  displayName: string;
  usernameKey?: string;
  isRegisteredPlayer?: boolean;
  avatarKey: string;
  xp: number;
  level: number;
  coins: number;
  currentStreak: number;
  longestStreak: number;
  lastPlayedDate: string | null;
  badges: string[];
  domainXp: Record<string, number>;
  completedGameSlugs: string[];
  participatedGameSlugs?: string[];
  clearedChallengeIds?: string[];
  updatedAt: string;
}

export interface GameLeaderboardEntry {
  rank: number;
  playerId: string;
  displayName: string;
  xp: number;
  level: number;
  coins: number;
  streak: number;
  completedCount: number;
  gamesParticipatedCount: number;
  gamesParticipatedTitles: string[];
  roundsClearedCount: number;
  totalAttempts: number;
  accuracy: number;
  isOnline: boolean;
  lastActiveAt: string;
  isMe: boolean;
}

export interface ArenaAttemptRecord {
  id: string;
  attemptToken: string;
  ownerId: string;
  playerName?: string;
  gameSlug: string;
  gameTitle: string;
  domain: string;
  challengeId: string;
  difficulty: GameDifficulty;
  mode: GameMode;
  isCorrect: boolean;
  scorePercent: number;
  xpAwarded: number;
  coinsAwarded: number;
  durationSeconds: number;
  createdAt: string;
}

export interface ArenaAchievementDef {
  id: string;
  title: string;
  description: string;
  icon: string;
  xpThreshold?: number;
  gamesCountThreshold?: number;
  streakThreshold?: number;
  domainRequired?: GameDomain;
}

export const GAME_DOMAINS: GameDomain[] = [
  'Software Engineering',
  'Data Science & Analytics',
  'AI & Generative AI',
  'Cybersecurity',
  'Cloud & DevOps',
  'UI/UX & Product Management',
  'Engineering',
];

export const ARENA_ACHIEVEMENTS: ArenaAchievementDef[] = [
  { id: 'first_win', title: 'First Spark', description: 'Complete your first verified learning challenge', icon: 'Zap', gamesCountThreshold: 1 },
  { id: 'five_games', title: 'Rising Challenger', description: 'Master 5 different career games', icon: 'Trophy', gamesCountThreshold: 5 },
  { id: 'xp_500', title: 'Neon Strategist', description: 'Reach 500 server-verified XP', icon: 'Star', xpThreshold: 500 },
  { id: 'xp_1500', title: 'Arena Grandmaster', description: 'Reach 1,500 server-verified XP', icon: 'Crown', xpThreshold: 1500 },
  { id: 'streak_3', title: 'Consistent Learner', description: 'Maintain a 3-day learning streak', icon: 'Flame', streakThreshold: 3 },
  { id: 'cyber_guardian', title: 'Lab Defender', description: 'Earn XP inside Cybersecurity simulations', icon: 'Shield', domainRequired: 'Cybersecurity' },
  { id: 'ai_builder', title: 'AI Tactician', description: 'Earn XP inside AI & Generative AI games', icon: 'Bot', domainRequired: 'AI & Generative AI' },
];
