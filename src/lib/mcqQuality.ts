export interface UnifiedMcqItem {
  id: string;
  question: string;
  topic: string;
  subtopic: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
  solutionSteps: string[];
  wrongOptionNotes?: [string, string, string, string];
  formulaOrRule?: string;
  correctedText?: string;
  source?: string;
}

export interface McqQualityIssue {
  id: string;
  reason: string;
}

export interface McqBankQualityReport {
  total: number;
  uniqueIds: number;
  uniqueQuestions: number;
  duplicateIds: number;
  duplicateQuestions: number;
  flaggedLengthBias: number;
  longestIsCorrectCount: number;
  longestIsCorrectPct: number;
  answerDistribution: { A: number; B: number; C: number; D: number };
  issues: McqQualityIssue[];
}

export function seededShuffle<T>(items: T[], seedStr: string): T[] {
  const arr = [...items];
  let h = 2166136261;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const rand = () => {
    h += 0x6d2b79f5;
    let t = h;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function shuffleOptionsKeepingKey(
  item: UnifiedMcqItem,
  seedKey: string
): UnifiedMcqItem {
  const tagged = item.options.map((text, idx) => ({
    text,
    isCorrect: idx === item.correctIndex,
    note: item.wrongOptionNotes ? item.wrongOptionNotes[idx] : undefined,
  }));
  const shuffled = seededShuffle(tagged, `${item.id}:${seedKey}`);
  const newCorrectIdx = shuffled.findIndex((x) => x.isCorrect) as 0 | 1 | 2 | 3;
  return {
    ...item,
    options: [shuffled[0].text, shuffled[1].text, shuffled[2].text, shuffled[3].text],
    correctIndex: newCorrectIdx >= 0 ? newCorrectIdx : 0,
    ...(item.wrongOptionNotes
      ? {
          wrongOptionNotes: [
            shuffled[0].note || '',
            shuffled[1].note || '',
            shuffled[2].note || '',
            shuffled[3].note || '',
          ],
        }
      : {}),
  };
}

export function validateMcqItem(item: UnifiedMcqItem): string[] {
  const errs: string[] = [];
  if (!Array.isArray(item.options) || item.options.length !== 4) {
    errs.push('Must have exactly 4 options');
    return errs;
  }
  const normalized = item.options.map((o) => o.trim().toLowerCase());
  if (new Set(normalized).size !== 4) {
    errs.push('Duplicate option text found');
  }
  if (item.correctIndex < 0 || item.correctIndex > 3) {
    errs.push('Invalid correctIndex');
  }
  const lengths = item.options.map((o) => o.trim().length);
  const maxLen = Math.max(...lengths);
  const minLen = Math.min(...lengths);
  // Skip tiny numeric tokens like "9" vs "12" (both <= 10 chars)
  if (maxLen > 12 && minLen > 0 && maxLen / minLen > 1.45) {
    errs.push(`Length imbalance (${minLen} vs ${maxLen} chars)`);
  }
  return errs;
}

export function auditMcqBank(items: UnifiedMcqItem[]): McqBankQualityReport {
  const idSet = new Set<string>();
  const qSet = new Set<string>();
  const issues: McqQualityIssue[] = [];
  const answerDistribution = { A: 0, B: 0, C: 0, D: 0 };
  const letters: Array<'A' | 'B' | 'C' | 'D'> = ['A', 'B', 'C', 'D'];
  let longestIsCorrectCount = 0;
  let flaggedLengthBias = 0;

  for (const item of items) {
    if (idSet.has(item.id)) issues.push({ id: item.id, reason: 'Duplicate ID' });
    idSet.add(item.id);

    const qKey = item.question.trim().toLowerCase().replace(/\s+/g, ' ');
    if (qSet.has(qKey)) issues.push({ id: item.id, reason: 'Duplicate question text' });
    qSet.add(qKey);

    const itemErrs = validateMcqItem(item);
    for (const r of itemErrs) {
      if (r.includes('Length imbalance')) flaggedLengthBias += 1;
      issues.push({ id: item.id, reason: r });
    }

    answerDistribution[letters[item.correctIndex]] += 1;

    const lens = item.options.map((o) => o.trim().length);
    const maxLen = Math.max(...lens);
    const minLen = Math.min(...lens);
    if (maxLen !== minLen && lens[item.correctIndex] === maxLen) {
      longestIsCorrectCount += 1;
    }
  }

  return {
    total: items.length,
    uniqueIds: idSet.size,
    uniqueQuestions: qSet.size,
    duplicateIds: items.length - idSet.size,
    duplicateQuestions: items.length - qSet.size,
    flaggedLengthBias,
    longestIsCorrectCount,
    longestIsCorrectPct: items.length ? Math.round((longestIsCorrectCount / items.length) * 100) : 0,
    answerDistribution,
    issues: issues.slice(0, 40),
  };
}
