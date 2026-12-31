import crypto from 'node:crypto';
import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';
import type {
  AnalysisResult,
  CoreFieldKey,
  FieldAnalysis,
  RequirementItem,
} from '../../shared/types.js';
import {
  ANALYSIS_JSON_SCHEMA,
  ANALYSIS_SYSTEM_INSTRUCTION,
  RECONCILE_JSON_SCHEMA,
  RECONCILE_SYSTEM_INSTRUCTION,
  buildAnalysisPrompt,
  buildReconcilePrompt,
} from './prompts.js';
import {
  validateCoreFields,
  validateRequirements,
  validateVagueTerms,
} from './evidenceValidator.js';
import { buildRadarFindings, mergeVagueTerms } from './radar.js';
import { validateQuestions } from './questionValidator.js';
import { computeSummaryStats, generateProjectBrief } from './briefGenerator.js';
import type { RawReconcilePayload } from './reconcileEngine.js';

const CORE_FIELD_DEFS: Array<{ key: CoreFieldKey; label: string }> = [
  { key: 'project_type', label: 'Project Type' },
  { key: 'budget', label: 'Budget' },
  { key: 'deadline', label: 'Deadline' },
  { key: 'target_platform', label: 'Target Platform' },
  { key: 'design_expectations', label: 'Design Expectations' },
  { key: 'deliverables', label: 'Deliverables' },
  { key: 'client_responsibilities', label: 'Client Responsibilities' },
  { key: 'technical_constraints', label: 'Technical Constraints' },
];

const DEFAULT_MODEL = 'gemini-helium';
const REQUEST_TIMEOUT_MS = 75_000;

export function getConfiguredModel(): string {
  const configured = process.env.GEMINI_MODEL?.trim();
  return configured && configured.length > 0 ? configured : DEFAULT_MODEL;
}

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    const err = new Error('GEMINI_API_KEY is not configured on the server.');
    (err as Error & { code?: string }).code = 'MISSING_API_KEY';
    throw err;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function cleanNullableString(val: unknown): string | null {
  if (typeof val !== 'string') return null;
  const trimmed = val.trim();
  if (!trimmed || trimmed.toLowerCase() === 'null' || trimmed.toLowerCase() === 'none') {
    return null;
  }
  return trimmed;
}

const RawAnalysisSchema = z.object({
  title: z.string().min(1).default('Untitled Client Request'),
  projectSummary: z.string().default(''),
  coreFields: z.array(
    z.object({
      key: z.enum([
        'project_type',
        'budget',
        'deadline',
        'target_platform',
        'design_expectations',
        'deliverables',
        'client_responsibilities',
        'technical_constraints',
      ]),
      label: z.string().optional(),
      value: z.string().nullable().optional(),
      status: z.enum(['CONFIRMED', 'UNCLEAR', 'MISSING']),
      evidence: z.string().nullable().optional(),
      notes: z.string().nullable().optional(),
    })
  ),
  requirements: z
    .array(
      z.object({
        title: z.string(),
        description: z.string(),
        category: z.string().default('General'),
        status: z.enum(['CONFIRMED', 'UNCLEAR', 'MISSING']),
        evidence: z.string().nullable().optional(),
      })
    )
    .default([]),
  missingInformation: z.array(z.string()).default([]),
  vagueTerms: z
    .array(
      z.object({
        term: z.string(),
        evidence: z.string().default(''),
        whyVague: z.string().default(''),
        suggestedClarification: z.string().default(''),
      })
    )
    .default([]),
  radarFindings: z
    .array(
      z.object({
        category: z.enum([
          'VAGUE_TERM',
          'MISSING_INFO',
          'CONFLICTING_BUDGET',
          'CONTRADICTORY_INSTRUCTION',
          'INCOMPLETE_TECHNICAL',
        ]),
        certainty: z.enum([
          'POTENTIAL_CONFLICT',
          'CONFIRMED_CONTRADICTION',
          'AMBIGUITY',
          'MISSING_GAP',
        ]),
        severity: z.enum(['High', 'Medium', 'Low']),
        title: z.string(),
        description: z.string(),
        evidence: z.array(z.string()).default([]),
        resolutionNeeded: z.string().default('Confirm with client before finalizing scope.'),
      })
    )
    .default([]),
  questions: z
    .array(
      z.object({
        question: z.string(),
        priority: z.enum(['High', 'Medium', 'Low']),
        reason: z.string(),
        targetField: z.string().nullable().optional(),
      })
    )
    .default([]),
});

const RawReconcileSchema = z.object({
  summary: z.string().default('Client follow-up reply analyzed.'),
  entries: z
    .array(
      z.object({
        targetLabel: z.string(),
        targetField: z
          .enum([
            'project_type',
            'budget',
            'deadline',
            'target_platform',
            'design_expectations',
            'deliverables',
            'client_responsibilities',
            'technical_constraints',
          ])
          .nullable()
          .optional()
          .or(z.literal('')),
        outcome: z.enum(['CLARIFIED', 'CONFLICT', 'UNCLEAR']),
        previousStatement: z.string().nullable().optional(),
        newStatement: z.string(),
        replyEvidence: z.string().nullable().optional(),
        explanation: z.string(),
        updatedValue: z.string().nullable().optional(),
        conflictStatementA: z.string().nullable().optional(),
        conflictStatementB: z.string().nullable().optional(),
      })
    )
    .default([]),
  resolvedQuestionTexts: z.array(z.string()).default([]),
  newFollowUpQuestions: z
    .array(
      z.object({
        question: z.string(),
        priority: z.enum(['High', 'Medium', 'Low']),
        reason: z.string(),
      })
    )
    .default([]),
});

function extractJsonString(rawText: string): string {
  const trimmed = rawText.trim();
  const fencedMatch = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  if (fencedMatch && fencedMatch[1]) {
    return fencedMatch[1].trim();
  }
  const firstBrace = trimmed.indexOf('{');
  const lastBrace = trimmed.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }
  return trimmed;
}

async function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      const err = new Error('The AI request timed out. Please try again.');
      (err as Error & { code?: string }).code = 'TIMEOUT';
      reject(err);
    }, ms);
  });

  try {
    return await Promise.race([promise, timeoutPromise]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function callGeminiStructured(
  systemInstruction: string,
  userPrompt: string,
  schema: Record<string, unknown>
): Promise<{ text: string; modelUsed: string }> {
  const ai = getAiClient();
  const model = getConfiguredModel();

  const maxAttempts = 2;
  let lastError: unknown;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const startMs = Date.now();
    try {
      const interaction = await withTimeout(
        ai.interactions.create({
          model,
          input: userPrompt,
          system_instruction: systemInstruction,
          store: false,
          generation_config: {
            thinking_level: 'low',
          },
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema,
          },
        }),
        REQUEST_TIMEOUT_MS
      );

      const text = interaction.output_text?.trim();
      if (!text) {
        const err = new Error('Gemini returned an empty response.');
        (err as Error & { code?: string }).code = 'INVALID_JSON';
        throw err;
      }

      console.log(`[CLARIO] Gemini (${model}) completed in ${Date.now() - startMs}ms`);
      return { text, modelUsed: model };
    } catch (error) {
      lastError = error;
      const errObj = error as Error & { code?: string };
      const msg = errObj?.message?.toLowerCase() ?? '';
      const isTimeout = errObj?.code === 'TIMEOUT' || msg.includes('timeout');
      const isTransient =
        !isTimeout &&
        (msg.includes('503') || msg.includes('overload') || msg.includes('unavailable'));

      console.error(
        `[CLARIO] Gemini attempt ${attempt} failed after ${Date.now() - startMs}ms:`,
        errObj?.code || errObj?.name || 'ERROR',
        isTimeout ? 'TIMEOUT' : errObj?.message?.slice(0, 160)
      );

      if (attempt < maxAttempts && isTransient) {
        await new Promise((r) => setTimeout(r, 900 * attempt));
        continue;
      }
      break;
    }
  }

  throw lastError;
}

export async function runProjectAnalysis(clientRequest: string): Promise<AnalysisResult> {
  const { text, modelUsed } = await callGeminiStructured(
    ANALYSIS_SYSTEM_INSTRUCTION,
    buildAnalysisPrompt(clientRequest),
    ANALYSIS_JSON_SCHEMA
  );

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(extractJsonString(text));
  } catch {
    const err = new Error('The AI response could not be parsed as valid JSON. Please try again.');
    (err as Error & { code?: string }).code = 'INVALID_JSON';
    throw err;
  }

  const parsedResult = RawAnalysisSchema.safeParse(parsedJson);
  if (!parsedResult.success) {
    const err = new Error('The AI response did not match the required analysis structure.');
    (err as Error & { code?: string }).code = 'INVALID_JSON';
    throw err;
  }

  const raw = parsedResult.data;

  // Ensure all 8 core fields exist cleanly in order
  const rawFieldMap = new Map(raw.coreFields.map((f) => [f.key, f]));
  const normalizedCoreFields: FieldAnalysis[] = CORE_FIELD_DEFS.map(({ key, label }) => {
    const found = rawFieldMap.get(key);
    if (!found) {
      return {
        key,
        label,
        value: null,
        status: 'MISSING',
        evidence: null,
        evidenceVerified: false,
      };
    }
    return {
      key,
      label: found.label?.trim() || label,
      value: cleanNullableString(found.value),
      status: found.status,
      evidence: cleanNullableString(found.evidence),
      evidenceVerified: false,
      notes: cleanNullableString(found.notes) ?? undefined,
    };
  });

  // Deterministic Evidence Validation
  const validatedCoreFields = validateCoreFields(clientRequest, normalizedCoreFields);

  const normalizedReqs: RequirementItem[] = raw.requirements.map((r) => ({
    id: `req-${crypto.randomUUID().slice(0, 8)}`,
    title: r.title.trim(),
    description: r.description.trim(),
    category: r.category.trim() || 'General',
    status: r.status,
    evidence: cleanNullableString(r.evidence),
    evidenceVerified: false,
    source: 'INITIAL',
  }));
  const validatedRequirements = validateRequirements(clientRequest, normalizedReqs);

  // Hybrid Vague Terms + Ambiguity & Conflict Radar
  const validatedAiVague = validateVagueTerms(
    clientRequest,
    raw.vagueTerms.map((t) => ({
      ...t,
      evidenceVerified: false,
      origin: 'AI' as const,
    }))
  );
  const vagueTerms = mergeVagueTerms(clientRequest, validatedAiVague);
  const radarFindings = buildRadarFindings(
    clientRequest,
    validatedCoreFields,
    raw.radarFindings
  );

  // Ensure missing information includes any MISSING core fields without duplicates
  const missingSet = new Set<string>(
    raw.missingInformation.map((m) => m.trim()).filter(Boolean)
  );
  for (const f of validatedCoreFields) {
    if (f.status === 'MISSING') {
      const alreadyMentioned = Array.from(missingSet).some((m) =>
        m.toLowerCase().includes(f.label.toLowerCase())
      );
      if (!alreadyMentioned) {
        missingSet.add(`${f.label} was not specified in the request.`);
      }
    }
  }
  const missingInformation = Array.from(missingSet);

  // Question deduplication & validation
  const questions = validateQuestions(raw.questions);

  const now = new Date().toISOString();
  const base: Omit<AnalysisResult, 'brief' | 'stats'> = {
    id: `clario-${crypto.randomUUID().slice(0, 10)}`,
    createdAt: now,
    updatedAt: now,
    title: raw.title.trim(),
    modelUsed,
    originalRequest: clientRequest,
    projectSummary: raw.projectSummary.trim() || 'Project scope extracted from the client request.',
    coreFields: validatedCoreFields,
    requirements: validatedRequirements,
    missingInformation,
    vagueTerms,
    radarFindings,
    questions,
    reconciliationHistory: [],
  };

  return {
    ...base,
    brief: generateProjectBrief(base),
    stats: computeSummaryStats(base),
  };
}

export async function runReconciliationAnalysis(
  current: AnalysisResult,
  clientReply: string
): Promise<RawReconcilePayload> {
  const prompt = buildReconcilePrompt({
    originalRequest: current.originalRequest,
    currentCoreFieldsJson: JSON.stringify(
      current.coreFields.map((f) => ({
        key: f.key,
        label: f.label,
        status: f.status,
        value: f.value,
        evidence: f.evidence,
      })),
      null,
      2
    ),
    currentRequirementsJson: JSON.stringify(
      current.requirements.map((r) => ({
        title: r.title,
        status: r.status,
        description: r.description,
        evidence: r.evidence,
      })),
      null,
      2
    ),
    pendingQuestionsJson: JSON.stringify(
      current.questions.filter((q) => !q.resolved).map((q) => ({
        question: q.question,
        priority: q.priority,
      })),
      null,
      2
    ),
    clientReply,
  });

  const { text } = await callGeminiStructured(
    RECONCILE_SYSTEM_INSTRUCTION,
    prompt,
    RECONCILE_JSON_SCHEMA
  );

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(extractJsonString(text));
  } catch {
    const err = new Error('The reconciliation response could not be parsed as JSON. Please try again.');
    (err as Error & { code?: string }).code = 'INVALID_JSON';
    throw err;
  }

  const parsedResult = RawReconcileSchema.safeParse(parsedJson);
  if (!parsedResult.success) {
    const err = new Error('The reconciliation response did not match the expected structure.');
    (err as Error & { code?: string }).code = 'INVALID_JSON';
    throw err;
  }

  const data = parsedResult.data;
  return {
    summary: data.summary,
    entries: data.entries.map((e) => ({
      targetLabel: e.targetLabel,
      targetField: e.targetField && e.targetField.length > 0 ? (e.targetField as CoreFieldKey) : null,
      outcome: e.outcome,
      previousStatement: cleanNullableString(e.previousStatement),
      newStatement: e.newStatement,
      replyEvidence: cleanNullableString(e.replyEvidence),
      explanation: e.explanation,
      updatedValue: cleanNullableString(e.updatedValue),
      conflictStatementA: cleanNullableString(e.conflictStatementA),
      conflictStatementB: cleanNullableString(e.conflictStatementB),
    })),
    resolvedQuestionTexts: data.resolvedQuestionTexts,
    newFollowUpQuestions: data.newFollowUpQuestions,
  };
}
