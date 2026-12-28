import type { Express, Request, Response } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import type { GoogleGenAI } from '@google/genai';
import {
  ACCELERATOR_EXPANSION_PROJECTS,
  ACCELERATOR_ORIGINAL_PROJECTS,
  ACCELERATOR_PROJECTS,
  ACCELERATOR_ROLES,
  BUILTIN_CATEGORIES,
  buildCustomProjectObject,
} from '../src/data/projectAcceleratorCatalog';
import { checkProjectDuplicate } from '../src/lib/projectDuplicateCheck';
import { ALL_INDUSTRIES, PROJECT_LEVEL_ORDER } from '../src/types/projectAccelerator';
import {
  appendMentorMessage,
  getProjectStore,
  persistProjectStore,
  resetStudentProjectState,
  upsertStudentProjectState,
} from './projectStore';

interface AuthIdentity {
  uid: string;
  email: string;
  displayName: string;
  isAdmin: boolean;
}

const mentorLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 16,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many AI Mentor messages. Please wait a moment and try again.' },
});

const safeHttpUrl = z
  .string()
  .max(400)
  .refine(
    (val) => {
      if (!val.trim()) return true;
      try {
        const u = new URL(val.trim());
        return u.protocol === 'https:' || u.protocol === 'http:';
      } catch {
        return false;
      }
    },
    { message: 'Only http:// or https:// URLs are allowed.' }
  );

const statePatchSchema = z.object({
  status: z.enum(['not_started', 'in_progress', 'completed']).optional(),
  currentStageKey: z.enum(['understand', 'learn', 'plan', 'build', 'test', 'deploy', 'present']).optional(),
  nodeStates: z.record(z.string().max(64), z.enum(['pending', 'current', 'completed', 'blocked'])).optional(),
  nodeNotes: z.record(z.string().max(64), z.string().max(1000)).optional(),
  bookmarked: z.boolean().optional(),
  githubUrl: safeHttpUrl.optional(),
  liveUrl: safeHttpUrl.optional(),
  readmeNotes: z.string().max(4000).optional(),
  checklistDone: z.array(z.string().max(240)).max(120).optional(),
});

const recRequestSchema = z.object({
  roleSlug: z.string().min(2).max(80),
  completedSkills: z.array(z.string().max(80)).max(40).default([]),
  inProgressSkills: z.array(z.string().max(80)).max(40).default([]),
});

const mentorPostSchema = z.object({
  projectId: z.string().min(2).max(120),
  stageKey: z.enum(['understand', 'learn', 'plan', 'build', 'test', 'deploy', 'present']),
  message: z.string().min(2).max(2000),
  missingSkills: z.array(z.string().max(80)).max(16).optional().default([]),
});

const customRoleSchema = z.object({
  name: z.string().min(2).max(80),
  category: z.string().min(2).max(80),
  summary: z.string().min(10).max(320),
  languages: z.array(z.string().min(1).max(40)).min(1).max(8),
  industries: z.array(z.string().min(2).max(60)).min(1).max(10),
  tools: z
    .array(
      z.object({
        name: z.string().min(1).max(60),
        category: z.string().min(1).max(40),
        pricing: z.enum(['Free', 'Freemium', 'Paid']),
        officialUrl: z.string().url().refine((u) => u.startsWith('https://') || u.startsWith('http://')),
        purpose: z.string().min(4).max(160),
      })
    )
    .min(1)
    .max(12),
});

const customProjectSchema = z.object({
  roleSlug: z.string().min(2).max(80),
  level: z.enum(['Beginner', 'Intermediate', 'Advanced', 'Industry Level', 'Placement Pro']),
  title: z.string().min(4).max(120),
  problemStatement: z.string().min(10).max(500),
  realWorldUseCase: z.string().min(10).max(500),
  targetUsers: z.string().min(3).max(200),
  requiredSkills: z.array(z.string().min(1).max(60)).min(1).max(10),
  apisAndDatasets: z.array(z.string().min(1).max(100)).min(1).max(8),
  expectedOutput: z.string().min(6).max(300),
  industries: z.array(z.string().min(2).max(60)).max(10).default([]),
  interviewRelevance: z.string().min(6).max(320),
});

function slugifyId(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
}

export function registerProjectRoutes(
  app: Express,
  opts: {
    ai: GoogleGenAI | null;
    verifyAdminToken: (token: string) => { email: string } | null;
    tryVerifyFirebase: (req: Request) => Promise<{ uid: string; email?: string; emailVerified?: boolean } | null>;
    bootstrapAdminEmail: string;
    incrementAiCounter: () => void;
  }
) {
  const resolveAuth = async (req: Request): Promise<AuthIdentity | null> => {
    const header = req.headers.authorization;
    if (header && header.startsWith('Bearer ')) {
      const token = header.slice('Bearer '.length).trim();
      const customAdmin = opts.verifyAdminToken(token);
      if (customAdmin) {
        return {
          uid: `admin:${customAdmin.email}`,
          email: customAdmin.email,
          displayName: 'DEVLEARN Administrator',
          isAdmin: true,
        };
      }
    }
    const fb = await opts.tryVerifyFirebase(req);
    if (fb) {
      return {
        uid: fb.uid,
        email: fb.email || '',
        displayName: fb.email ? fb.email.split('@')[0] : 'Student',
        isAdmin: Boolean(fb.emailVerified && fb.email === opts.bootstrapAdminEmail),
      };
    }
    return null;
  };

  const getStudentId = async (req: Request): Promise<string | null> => {
    const user = await resolveAuth(req);
    if (user) return user.uid;
    const rawGuest =
      typeof req.headers['x-devlearn-student-id'] === 'string'
        ? req.headers['x-devlearn-student-id'].trim()
        : '';
    if (rawGuest && /^[a-zA-Z0-9_-]{8,80}$/.test(rawGuest)) {
      return `stu_${rawGuest}`;
    }
    return null;
  };

  const requireAdmin = async (req: Request, res: Response): Promise<AuthIdentity | null> => {
    const user = await resolveAuth(req);
    if (!user || !user.isAdmin) {
      res.status(403).json({ error: 'Administrator authentication required.' });
      return null;
    }
    return user;
  };

  const getMergedRoles = () => {
    const store = getProjectStore();
    return [...ACCELERATOR_ROLES, ...store.customRoles];
  };

  const getMergedProjects = () => {
    const store = getProjectStore();
    return [...ACCELERATOR_PROJECTS, ...store.customProjects];
  };

  // Public catalog extensions (custom domains, industries, roles, projects)
  app.get('/api/projects/catalog', (_req: Request, res: Response) => {
    const store = getProjectStore();
    return res.json({
      builtinRolesCount: ACCELERATOR_ROLES.length,
      builtinProjectsCount: ACCELERATOR_PROJECTS.length,
      originalProjectsCount: ACCELERATOR_ORIGINAL_PROJECTS.length,
      expansionProjectsCount: ACCELERATOR_EXPANSION_PROJECTS.length,
      categories: Array.from(new Set([...BUILTIN_CATEGORIES, ...store.customDomains])),
      industries: Array.from(new Set([...ALL_INDUSTRIES, ...store.customIndustries])),
      customDomains: store.customDomains,
      customIndustries: store.customIndustries,
      customRoles: store.customRoles,
      customProjects: store.customProjects,
    });
  });

  // Student project states & mentor history summary
  app.get('/api/projects/state', async (req: Request, res: Response) => {
    const userId = await getStudentId(req);
    if (!userId) {
      return res.json({ states: {}, mentorSummary: {} });
    }
    const store = getProjectStore();
    const states = store.studentStates[userId] || {};
    const histMap = store.mentorHistory[userId] || {};
    const mentorSummary: Record<string, { count: number; lastMessage: string; lastAt: string }> = {};
    for (const [pid, list] of Object.entries(histMap)) {
      if (list.length) {
        const last = list[list.length - 1];
        mentorSummary[pid] = {
          count: list.length,
          lastMessage: last.content.slice(0, 120),
          lastAt: last.createdAt,
        };
      }
    }
    return res.json({ states, mentorSummary });
  });

  app.post('/api/projects/state/:projectId', async (req: Request, res: Response) => {
    const userId = await getStudentId(req);
    if (!userId) {
      return res.status(400).json({ error: 'Student session identifier is missing.' });
    }
    const projectId = req.params.projectId.trim();
    if (!/^[a-zA-Z0-9_-]{3,120}$/.test(projectId)) {
      return res.status(400).json({ error: 'Invalid project identifier.' });
    }
    const parsed = statePatchSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid project progress payload.', details: parsed.error.flatten() });
    }
    const updated = upsertStudentProjectState(userId, projectId, parsed.data);
    return res.json({ state: updated });
  });

  app.post('/api/projects/state/:projectId/reset', async (req: Request, res: Response) => {
    const userId = await getStudentId(req);
    if (!userId) {
      return res.status(400).json({ error: 'Student session identifier is missing.' });
    }
    const projectId = req.params.projectId.trim();
    if (!/^[a-zA-Z0-9_-]{3,120}$/.test(projectId)) {
      return res.status(400).json({ error: 'Invalid project identifier.' });
    }
    const state = resetStudentProjectState(userId, projectId);
    return res.json({ state });
  });

  // Deterministic 5-project recommendation engine with caching (strictly 1 per tier)
  app.post('/api/projects/recommendations', async (req: Request, res: Response) => {
    const parsed = recRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid recommendation request.' });
    }
    const { roleSlug, completedSkills, inProgressSkills } = parsed.data;
    const allRoles = getMergedRoles();
    const role = allRoles.find((r) => r.slug === roleSlug);
    if (!role) {
      return res.status(404).json({ error: 'Selected career role was not found.' });
    }

    const userId = (await getStudentId(req)) || 'anon';
    const skillsKey = [...completedSkills].map((s) => s.toLowerCase()).sort().join(',');
    const cacheKey = `${userId}|${roleSlug}|${skillsKey}`;
    const store = getProjectStore();

    const pool = getMergedProjects().filter((p) => p.roleSlug === roleSlug && p.reviewStatus !== 'archived');
    const originalPool = pool.filter((p) => p.projectGroup !== 'real_world_expansion');
    const expansionPool = pool.filter((p) => p.projectGroup === 'real_world_expansion');

    const selectedIds: string[] = [];
    // Keep original 5 tiered projects cleanly separated and intact
    for (const level of PROJECT_LEVEL_ORDER) {
      const candidates = originalPool.filter((p) => p.level === level);
      if (candidates.length > 0 && !selectedIds.includes(candidates[0].id)) {
        selectedIds.push(candidates[0].id);
      }
    }
    if (selectedIds.length < 5) {
      for (const item of originalPool) {
        if (selectedIds.length >= 5) break;
        if (!selectedIds.includes(item.id)) selectedIds.push(item.id);
      }
    }

    const expansionIds = expansionPool.slice(0, 5).map((p) => p.id);
    const chosen = [...selectedIds, ...expansionIds]
      .map((id) => pool.find((p) => p.id === id))
      .filter((p): p is NonNullable<typeof p> => Boolean(p));

    const completedSet = completedSkills.map((s) => s.toLowerCase());
    const inProgSet = inProgressSkills.map((s) => s.toLowerCase());
    const readinessScores = chosen.map((p) => {
      const total = Math.max(1, p.requiredSkills.length);
      let hits = 0;
      for (const sk of p.requiredSkills) {
        const norm = sk.toLowerCase();
        if (completedSet.some((c) => c.includes(norm) || norm.includes(c))) hits += 1;
        else if (inProgSet.some((c) => c.includes(norm) || norm.includes(c))) hits += 0.45;
      }
      return Math.min(100, Math.round((hits / total) * 100));
    });
    const readinessAvg =
      readinessScores.length > 0
        ? Math.round(readinessScores.reduce((a, b) => a + b, 0) / readinessScores.length)
        : 0;

    store.recommendationsCache[cacheKey] = {
      roleSlug,
      projectIds: selectedIds,
      readinessAvg,
      updatedAt: new Date().toISOString(),
    };
    persistProjectStore();

    return res.json({
      roleSlug,
      roleName: role.name,
      count: selectedIds.length + expansionIds.length,
      originalCount: selectedIds.length,
      expansionCount: expansionIds.length,
      projectIds: selectedIds,
      originalIds: selectedIds,
      expansionIds,
      readinessAvg,
      cached: false,
      note: 'Five original career projects plus five additional real-world expansion projects returned in separated groups.',
    });
  });

  // AI Project Mentor — strictly scoped to selected project + current stage
  app.get('/api/projects/ai-mentor/:projectId', async (req: Request, res: Response) => {
    const userId = await getStudentId(req);
    const projectId = req.params.projectId.trim();
    if (!userId || !/^[a-zA-Z0-9_-]{3,120}$/.test(projectId)) {
      return res.json({ messages: [] });
    }
    const store = getProjectStore();
    return res.json({
      messages: store.mentorHistory[userId]?.[projectId] || [],
    });
  });

  app.post('/api/projects/ai-mentor', mentorLimiter, async (req: Request, res: Response) => {
    const parsed = mentorPostSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Please enter a valid mentor question (2–2000 characters).' });
    }
    const userId = await getStudentId(req);
    if (!userId) {
      return res.status(400).json({ error: 'Student session identifier is missing.' });
    }

    const { projectId, stageKey, message, missingSkills } = parsed.data;
    const project = getMergedProjects().find((p) => p.id === projectId);
    if (!project) {
      return res.status(404).json({ error: 'Selected project was not found.' });
    }

    const stage = project.stages.find((s) => s.stageKey === stageKey) || project.stages[0];

    // Record user turn immediately
    const userMsg = appendMentorMessage(userId, projectId, {
      projectId,
      stageKey,
      role: 'user',
      content: message.trim(),
    });

    if (!opts.ai) {
      return res.status(503).json({
        error: 'Gemini API key (GEMINI_API_KEY) is not configured on the server yet. Add it in Settings > Secrets to enable the live AI Project Mentor.',
        userMessage: userMsg,
      });
    }

    const systemInstruction = `You are the DEVLEARN 5X AI Project Mentor.
Active Project: "${project.title}"
Target Career Role: ${project.roleName} (${project.category})
Difficulty Level: ${project.level} (${project.projectType})
Current Stage: Stage ${stage.stageNumber} — ${stage.title}
Required Skills: ${project.requiredSkills.join(', ')}
Student Missing Skills: ${missingSkills.length ? missingSkills.join(', ') : 'None flagged'}
Languages & Tools: ${project.programmingLanguages.join(', ')} | ${project.tools.slice(0, 6).map((t) => t.name).join(', ')}
Problem Statement: ${project.problemStatement}
Expected Output: ${project.expectedOutput}

Strict Rules:
1. Answer ONLY questions related to this active project, its concepts, architecture, code, testing, deployment, README, or interview/viva preparation. If the prompt is unrelated (e.g., gossip, unrelated homework, politics, random trivia), politely decline and steer back to "${project.title}".
2. Prioritize understanding over blind copying: explain the WHY first, provide concise focused snippets when helpful, and add a quick checkpoint question so the student verifies understanding.
3. Never invent external URLs, fake GitHub links, or fake statistics, and never promise guaranteed placements.
4. Keep responses crisp, structured with clear markdown headings or bullets, and actionable for Stage ${stage.stageNumber} (${stage.title}).`;

    const store = getProjectStore();
    const recent = (store.mentorHistory[userId]?.[projectId] || []).slice(-8, -1);
    const historyBlock = recent.length
      ? `Recent conversation context:\n${recent.map((m) => `${m.role === 'user' ? 'Student' : 'Mentor'}: ${m.content.slice(0, 500)}`).join('\n')}\n\n`
      : '';

    try {
      opts.incrementAiCounter();
      const interaction = await opts.ai.interactions.create({
        model: 'gemini-helium',
        system_instruction: systemInstruction,
        input: `${historyBlock}Student question (Stage: ${stage.title}): ${message.trim()}`,
        generation_config: { thinking_level: 'low' },
        store: false,
      });
      const replyText =
        interaction.output_text ||
        (interaction.steps || [])
          .filter((s) => s.type === 'model_output')
          .flatMap((s) => s.content || [])
          .filter((c): c is { type: 'text'; text: string } => c.type === 'text' && 'text' in c && Boolean(c.text))
          .map((c) => c.text)
          .join('\n') ||
        'I could not generate guidance for that prompt. Please rephrase your question about this project.';

      const assistantMsg = appendMentorMessage(userId, projectId, {
        projectId,
        stageKey,
        role: 'assistant',
        content: replyText,
      });

      return res.json({
        userMessage: userMsg,
        assistantMessage: assistantMsg,
        disclaimer: 'AI guidance is educational and does not guarantee placements. Verify external docs and security settings before production use.',
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to reach AI Mentor right now.';
      return res.status(502).json({ error: msg, userMessage: userMsg });
    }
  });

  // =========================================================================
  // ADMIN PROJECT CATALOG MANAGEMENT (no source-code edits required)
  // =========================================================================
  app.post('/api/admin/projects/domain', async (req: Request, res: Response) => {
    const admin = await requireAdmin(req, res);
    if (!admin) return;
    const parsed = z.object({ name: z.string().min(2).max(80) }).safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Enter a valid domain name.' });
    const name = parsed.data.name.trim();
    const store = getProjectStore();
    if (!store.customDomains.includes(name) && !BUILTIN_CATEGORIES.includes(name)) {
      store.customDomains.push(name);
      persistProjectStore();
    }
    return res.json({ customDomains: store.customDomains });
  });

  app.post('/api/admin/projects/industry', async (req: Request, res: Response) => {
    const admin = await requireAdmin(req, res);
    if (!admin) return;
    const parsed = z.object({ name: z.string().min(2).max(80) }).safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Enter a valid industry name.' });
    const name = parsed.data.name.trim();
    const store = getProjectStore();
    if (!store.customIndustries.includes(name) && !(ALL_INDUSTRIES as readonly string[]).includes(name)) {
      store.customIndustries.push(name);
      persistProjectStore();
    }
    return res.json({ customIndustries: store.customIndustries });
  });

  app.post('/api/admin/projects/role', async (req: Request, res: Response) => {
    const admin = await requireAdmin(req, res);
    if (!admin) return;
    const parsed = customRoleSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Please complete all role fields accurately.', details: parsed.error.flatten() });
    }
    const slug = slugifyId(parsed.data.name);
    const store = getProjectStore();
    if (getMergedRoles().some((r) => r.slug === slug)) {
      return res.status(409).json({ error: `A career role with slug "${slug}" already exists.` });
    }
    const role = {
      slug,
      name: parsed.data.name.trim(),
      category: parsed.data.category.trim(),
      summary: parsed.data.summary.trim(),
      devlearnCareerId: slug,
      languages: parsed.data.languages,
      industries: parsed.data.industries,
      iconKey: 'sparkles',
      tools: parsed.data.tools,
      isCustom: true,
    };
    store.customRoles.push(role);
    persistProjectStore();
    return res.status(201).json({ role });
  });

  app.delete('/api/admin/projects/role/:slug', async (req: Request, res: Response) => {
    const admin = await requireAdmin(req, res);
    if (!admin) return;
    const slug = req.params.slug.trim();
    const store = getProjectStore();
    const before = store.customRoles.length;
    store.customRoles = store.customRoles.filter((r) => r.slug !== slug);
    if (store.customRoles.length === before) {
      return res.status(404).json({ error: 'Custom role not found (built-in roles cannot be deleted).' });
    }
    store.customProjects = store.customProjects.filter((p) => p.roleSlug !== slug);
    persistProjectStore();
    return res.json({ deleted: slug });
  });

  app.post('/api/admin/projects/project', async (req: Request, res: Response) => {
    const admin = await requireAdmin(req, res);
    if (!admin) return;
    const parsed = customProjectSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Please complete all project fields.', details: parsed.error.flatten() });
    }
    const role = getMergedRoles().find((r) => r.slug === parsed.data.roleSlug);
    if (!role) {
      return res.status(404).json({ error: 'Target career role not found.' });
    }
    const dupCheck = checkProjectDuplicate(
      {
        roleSlug: role.slug,
        title: parsed.data.title.trim(),
        problemStatement: parsed.data.problemStatement.trim(),
        proposedSolution: parsed.data.realWorldUseCase.trim(),
        expectedOutput: parsed.data.expectedOutput.trim(),
      },
      getMergedProjects()
    );
    if (dupCheck.isDuplicate) {
      return res.status(409).json({
        error: dupCheck.reason || 'A very similar project already exists for this role.',
        duplicateCheck: dupCheck,
      });
    }
    const id = `cproj_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const project = buildCustomProjectObject({
      id,
      role,
      level: parsed.data.level,
      title: parsed.data.title.trim(),
      problemStatement: parsed.data.problemStatement.trim(),
      realWorldUseCase: parsed.data.realWorldUseCase.trim(),
      targetUsers: parsed.data.targetUsers.trim(),
      requiredSkills: parsed.data.requiredSkills,
      apisAndDatasets: parsed.data.apisAndDatasets,
      expectedOutput: parsed.data.expectedOutput.trim(),
      industries: parsed.data.industries,
      interviewRelevance: parsed.data.interviewRelevance.trim(),
      isCustom: true,
    });
    project.projectGroup = 'real_world_expansion';
    project.expansionBatch = 2;
    project.originalProject = false;
    project.projectVersion = 2;
    const store = getProjectStore();
    store.customProjects.push(project);
    persistProjectStore();
    return res.status(201).json({ project });
  });

  app.delete('/api/admin/projects/project/:id', async (req: Request, res: Response) => {
    const admin = await requireAdmin(req, res);
    if (!admin) return;
    const id = req.params.id.trim();
    const store = getProjectStore();
    const before = store.customProjects.length;
    store.customProjects = store.customProjects.filter((p) => p.id !== id);
    if (store.customProjects.length === before) {
      return res.status(404).json({ error: 'Custom project not found.' });
    }
    persistProjectStore();
    return res.json({ deleted: id });
  });
}
