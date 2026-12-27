import type { ResumeData } from '../types';

export interface AtsCheckItem {
  label: string;
  passed: boolean;
  points: number;
  maxPoints: number;
  note: string;
  fixHint?: string;
}

const ACTION_VERBS = [
  'built',
  'designed',
  'developed',
  'implemented',
  'reduced',
  'improved',
  'created',
  'deployed',
  'automated',
  'optimized',
  'led',
  'shipped',
  'engineered',
  'analyzed',
  'launched',
  'configured',
  'tested',
  'migrated',
  'architected',
  'streamlined',
];

export function evaluateAtsReadability(resume: ResumeData): {
  score: number;
  maxScore: number;
  grade: 'Excellent' | 'Strong' | 'Needs Polish' | 'Starter';
  checks: AtsCheckItem[];
  topFixes: string[];
} {
  const allBodyText = [
    resume.summary,
    resume.objective,
    ...resume.projects.map((p) => `${p.name} ${p.description} ${p.tech}`),
    ...resume.experience.map((e) => `${e.role} ${e.company} ${e.highlights}`),
    resume.achievements,
  ]
    .join(' ')
    .toLowerCase();

  const skillTokens = resume.skills
    .split(',')
    .map((s) => s.trim())
    .filter((s) => s.length > 1);

  const actionVerbHits = ACTION_VERBS.filter((v) => new RegExp(`\\b${v}\\b`, 'i').test(allBodyText)).length;
  const hasQuantifiedImpact = /\b\d+(%|\+|x|ms|s|k|m|gb|mb|hours?|days?|users?|students?|requests?)?\b/i.test(
    [
      ...resume.projects.map((p) => p.description),
      ...resume.experience.map((e) => e.highlights),
      resume.achievements,
    ].join(' ')
  );
  const roleWords = resume.roleCategory
    .toLowerCase()
    .split(/\s+/)
    .filter((w) => w.length >= 3);
  const roleAligned =
    roleWords.length === 0 ||
    roleWords.some((w) => `${resume.headline || ''} ${resume.summary} ${resume.skills}`.toLowerCase().includes(w));

  const contactOk = Boolean(resume.fullName.trim() && resume.email.trim() && resume.phone.trim());
  const linksOk = Boolean(resume.linkedin.trim() || resume.github.trim() || resume.portfolio.trim());
  const summaryOk = resume.summary.trim().length >= 60 || resume.objective.trim().length >= 60;
  const skillsOk = skillTokens.length >= 6;
  const projectsOk = resume.projects.some((p) => p.name.trim() && p.description.trim().length >= 35);
  const educationOk = resume.education.some((e) => e.institution.trim() && e.degree.trim());
  const expOrExtraOk =
    resume.experience.some((e) => e.role.trim() && e.highlights.trim().length >= 25) ||
    resume.certifications.trim().length >= 10 ||
    resume.achievements.trim().length >= 10;

  const checks: AtsCheckItem[] = [
    {
      label: 'Contact details complete',
      passed: contactOk,
      points: contactOk ? 12 : 0,
      maxPoints: 12,
      note: 'Name, email, and phone ensure automated parsing succeeds.',
      fixHint: 'Add your full name, valid email address, and phone number.',
    },
    {
      label: 'Proof links (GitHub / LinkedIn / Portfolio)',
      passed: linksOk,
      points: linksOk ? 8 : 0,
      maxPoints: 8,
      note: 'External links let recruiters inspect shipped work.',
      fixHint: 'Add at least one GitHub, LinkedIn, or portfolio URL.',
    },
    {
      label: 'Focused summary & target headline',
      passed: summaryOk && roleAligned,
      points: summaryOk && roleAligned ? 14 : summaryOk ? 9 : 0,
      maxPoints: 14,
      note: 'Include your target role wording in 2–3 concise sentences.',
      fixHint: 'Write a 2–3 line summary mentioning your target role keywords.',
    },
    {
      label: 'Structured technical skills (6+ tools)',
      passed: skillsOk,
      points: skillsOk ? 16 : Math.min(10, skillTokens.length * 2),
      maxPoints: 16,
      note: 'Comma-separated honest skills help keyword matching.',
      fixHint: 'List at least 6 real comma-separated technical skills.',
    },
    {
      label: 'Projects with concrete outcomes',
      passed: projectsOk,
      points: projectsOk ? 14 : 0,
      maxPoints: 14,
      note: 'Describe what you built, which stack, and the outcome.',
      fixHint: 'Expand at least one project description past 35 characters.',
    },
    {
      label: 'Action verbs used (3+ strong verbs)',
      passed: actionVerbHits >= 3,
      points: actionVerbHits >= 3 ? 10 : Math.min(6, actionVerbHits * 2),
      maxPoints: 10,
      note: 'Start bullets with verbs like Built, Reduced, Automated, Deployed.',
      fixHint: 'Start bullets with strong action verbs (Built, Designed, Optimized).',
    },
    {
      label: 'Quantified impact / metrics included',
      passed: hasQuantifiedImpact,
      points: hasQuantifiedImpact ? 8 : 0,
      maxPoints: 8,
      note: 'Real numbers (latency, users, %, time saved) improve scannability.',
      fixHint: 'Add honest numbers to a project, internship, or achievement.',
    },
    {
      label: 'Education entry included',
      passed: educationOk,
      points: educationOk ? 8 : 0,
      maxPoints: 8,
      note: 'Include degree, college, and expected graduation year.',
      fixHint: 'Fill in your college/university name and degree.',
    },
    {
      label: 'Experience, certifications, or achievements',
      passed: expOrExtraOk,
      points: expOrExtraOk ? 5 : 0,
      maxPoints: 5,
      note: 'Strengthens credibility for fresher and experienced screenings.',
      fixHint: 'Add an internship, certification, or hackathon achievement.',
    },
    {
      label: 'Standard ATS-readable template structure',
      passed: true,
      points: 5,
      maxPoints: 5,
      note: 'All DEVPATH templates preserve clean DOM text order for parsers.',
    },
  ];

  const score = checks.reduce((acc, c) => acc + c.points, 0);
  const maxScore = checks.reduce((acc, c) => acc + c.maxPoints, 0);
  const pct = Math.round((score / maxScore) * 100);
  const grade = pct >= 88 ? 'Excellent' : pct >= 72 ? 'Strong' : pct >= 50 ? 'Needs Polish' : 'Starter';
  const topFixes = checks
    .filter((c) => !c.passed && c.fixHint)
    .slice(0, 3)
    .map((c) => c.fixHint!);

  return { score, maxScore, grade, checks, topFixes };
}
