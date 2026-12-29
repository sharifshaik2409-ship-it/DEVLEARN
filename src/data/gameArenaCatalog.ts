import type { ArenaGameDef } from '../types/gameArena';
import { GAMES_PART_1 } from './gameCatalogPart1';
import { GAMES_PART_2 } from './gameCatalogPart2';
import { expandGameTo90Rounds } from './gameRoundExpansion';

export const BUILTIN_ARENA_GAMES: ArenaGameDef[] = [...GAMES_PART_1, ...GAMES_PART_2].map((g) =>
  expandGameTo90Rounds(g)
);

export function getPublicGameSummary(game: ArenaGameDef) {
  const beginnerCount = game.challenges.filter((c) => c.difficulty === 'Beginner').length;
  const intermediateCount = game.challenges.filter((c) => c.difficulty === 'Intermediate').length;
  const advancedCount = game.challenges.filter((c) => c.difficulty === 'Advanced').length;
  return {
    slug: game.slug,
    number: game.number,
    title: game.title,
    domain: game.domain,
    engineType: game.engineType,
    tagline: game.tagline,
    description: game.description,
    skillsTaught: game.skillsTaught,
    relatedRoleSlugs: game.relatedRoleSlugs,
    baseXp: game.baseXp,
    baseCoins: game.baseCoins,
    isPublished: game.isPublished,
    isCyberSimulation: game.isCyberSimulation,
    accentFrom: game.accentFrom,
    accentTo: game.accentTo,
    isCustom: game.isCustom,
    challengeCount: game.challenges.length,
    totalRounds: game.challenges.length,
    beginnerCount,
    intermediateCount,
    advancedCount,
    difficulties: Array.from(new Set(game.challenges.map((c) => c.difficulty))),
  };
}

export function stripChallengeAnswers(game: ArenaGameDef) {
  return {
    ...game,
    challenges: game.challenges.map((c, idx) => ({
      id: c.id,
      roundNumber: c.roundNumber ?? idx + 1,
      difficulty: c.difficulty,
      title: c.title,
      briefing: c.briefing,
      // Only send a gentle starting prompt; progressive hints unlock via AI Coach endpoint
      hint: c.hint,
      xpReward: c.xpReward,
      coinsReward: c.coinsReward,
      codeLines: c.codeLines,
      fixOptions: c.fixOptions,
      testCases: c.testCases,
      sequenceItems: c.sequenceItems,
      boardTitle: c.boardTitle,
      boardSlots: c.boardSlots,
      paletteItems: c.paletteItems,
      sqlTables: c.sqlTables,
      starterSql: c.starterSql,
      scenarioContext: c.scenarioContext,
      artifactType: c.artifactType,
      artifactLines: c.artifactLines,
      metricsSnapshot: c.metricsSnapshot,
      decisionOptions: c.decisionOptions,
      parameterQuestion: c.parameterQuestion
        ? {
            label: c.parameterQuestion.label,
            min: c.parameterQuestion.min,
            max: c.parameterQuestion.max,
            step: c.parameterQuestion.step,
            unit: c.parameterQuestion.unit,
          }
        : undefined,
    })),
  };
}
