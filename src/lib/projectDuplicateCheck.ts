import type { AcceleratorProject } from '../types/projectAccelerator';

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'into', 'your', 'using', 'based',
  'system', 'platform', 'application', 'app', 'tool', 'project', 'service', 'portal',
  'dashboard', 'management', 'tracker', 'analysis', 'engine', 'solution', 'build', 'smart',
  'digital', 'real', 'time', 'automated', 'intelligent', 'interactive', 'multi', 'users',
  'their', 'helps', 'over', 'under', 'across', 'without', 'through', 'provides', 'creates',
  'able', 'also', 'more', 'need', 'needs', 'make', 'data', 'track', 'tracks', 'help',
]);

export function normalizeText(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function tokenizeSemantic(input: string): Set<string> {
  const tokens = normalizeText(input)
    .split(' ')
    .filter((tok) => tok.length >= 3 && !STOP_WORDS.has(tok));
  return new Set(tokens);
}

export function jaccardSimilarity(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let intersection = 0;
  for (const item of a) {
    if (b.has(item)) intersection += 1;
  }
  const union = a.size + b.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

export interface DuplicateCandidate {
  roleSlug: string;
  title: string;
  problemStatement: string;
  proposedSolution?: string;
  expectedOutput: string;
}

export interface DuplicateCheckResult {
  isDuplicate: boolean;
  reason?: string;
  matchedProjectId?: string;
  matchedTitle?: string;
  titleSimilarity: number;
  semanticSimilarity: number;
}

/**
 * Checks a candidate project against existing projects for the same role
 * (plus exact normalized title collisions globally) using normalized title,
 * problem statement, proposed solution, and expected outcome similarity.
 */
export function checkProjectDuplicate(
  candidate: DuplicateCandidate,
  existingProjects: AcceleratorProject[],
  options: { titleThreshold?: number; semanticThreshold?: number } = {}
): DuplicateCheckResult {
  const titleThreshold = options.titleThreshold ?? 0.72;
  const semanticThreshold = options.semanticThreshold ?? 0.52;

  const candNormTitle = normalizeText(candidate.title);
  const candTitleTokens = tokenizeSemantic(candidate.title);
  const candSemanticTokens = tokenizeSemantic(
    `${candidate.title} ${candidate.problemStatement} ${candidate.proposedSolution || ''} ${candidate.expectedOutput}`
  );

  let maxTitleSim = 0;
  let maxSemanticSim = 0;
  let worstMatch: AcceleratorProject | null = null;
  let worstReason: string | undefined;

  for (const existing of existingProjects) {
    const existNormTitle = normalizeText(existing.title);
    if (candNormTitle === existNormTitle) {
      return {
        isDuplicate: true,
        reason: `Exact normalized title match with "${existing.title}" (${existing.roleName}).`,
        matchedProjectId: existing.id,
        matchedTitle: existing.title,
        titleSimilarity: 1,
        semanticSimilarity: 1,
      };
    }

    if (existing.roleSlug !== candidate.roleSlug) continue;

    const existTitleTokens = tokenizeSemantic(existing.title);
    const titleSim = jaccardSimilarity(candTitleTokens, existTitleTokens);

    const existSemanticTokens = tokenizeSemantic(
      `${existing.title} ${existing.problemStatement} ${existing.proposedSolution || existing.realWorldUseCase} ${existing.expectedOutput}`
    );
    const semSim = jaccardSimilarity(candSemanticTokens, existSemanticTokens);

    if (titleSim > maxTitleSim) {
      maxTitleSim = titleSim;
      if (titleSim >= titleThreshold) {
        worstMatch = existing;
        worstReason = `High title similarity (${Math.round(titleSim * 100)}%) with existing "${existing.title}".`;
      }
    }
    if (semSim > maxSemanticSim) {
      maxSemanticSim = semSim;
      if (semSim >= semanticThreshold && !worstReason) {
        worstMatch = existing;
        worstReason = `Substantial problem/solution overlap (${Math.round(semSim * 100)}%) with existing "${existing.title}".`;
      }
    }
  }

  return {
    isDuplicate: Boolean(worstReason),
    reason: worstReason,
    matchedProjectId: worstMatch?.id,
    matchedTitle: worstMatch?.title,
    titleSimilarity: Number(maxTitleSim.toFixed(3)),
    semanticSimilarity: Number(maxSemanticSim.toFixed(3)),
  };
}
