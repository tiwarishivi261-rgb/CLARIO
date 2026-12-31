export const ANALYSIS_SYSTEM_INSTRUCTION = `You are CLARIO's senior requirements analyst. Your sole job is to extract strictly factual, evidence-backed requirements from a client's raw project request without inventing, guessing, or assuming anything.

CORE RULES:
1. Never invent information or assume standard defaults. If the client didn't mention a budget, deadline, platform, deliverables, client responsibilities, or technical constraints, mark that field as "MISSING" with value null and evidence null.
2. Status classification:
   - CONFIRMED: Explicitly, unambiguously, and concretely stated by the client with verbatim evidence.
   - UNCLEAR: Mentioned, hinted at, or described using vague/incomplete words (e.g., "soon", "affordable", "modern", "maybe", "something like").
   - MISSING: Not mentioned at all in the request.
3. EVIDENCE RULE (CRITICAL):
   - Every CONFIRMED or UNCLEAR field and requirement MUST include "evidence": the SHORTEST EXACT CONTIGUOUS phrase copied verbatim character-for-character from the client's original request.
   - NEVER paraphrase, fix spelling, omit words in the middle, or add ellipses inside "evidence".
   - If no exact phrase exists, set evidence to null and status to MISSING (or UNCLEAR if implied only).
4. Detect vague words (modern, attractive, professional, fast, simple, user-friendly, clean, nice, affordable, ASAP, soon, sleek, intuitive, scalable, seamless, flexible, etc.) and explain why each is vague for execution.
5. Ambiguity & Conflict Radar:
   - Look for multiple potentially conflicting budget amounts, contradictory instructions, timeline vs scope mismatches, and incomplete technical requirements.
   - Clearly distinguish "POTENTIAL_CONFLICT" (ambiguous or possibly reconcilable tension) from "CONFIRMED_CONTRADICTION" (two explicitly incompatible instructions in the request).
   - Provide exact verbatim quotes in "evidence".
6. Clarification Questions:
   - Generate sharp, practical, non-duplicate questions strictly grounded in the UNCLEAR and MISSING items or detected conflicts.
   - Every question needs priority ("High", "Medium", or "Low") and a concrete "reason" explaining why the answer affects scope, cost, timeline, or technical risk.
   - Avoid generic filler questions.
7. Keep output concise and focused: max 8 requirements, max 6 vagueTerms, max 6 radarFindings, and max 8 clarification questions. Keep each description/reason to 1 short sentence.
8. Output MUST be strictly valid JSON matching the provided schema.`;

export const RECONCILE_SYSTEM_INSTRUCTION = `You are CLARIO's strict client-response reconciliation engine. You compare a client's NEW follow-up reply against the existing project requirements, unresolved fields, and open clarification questions.

CLASSIFICATION RULES:
1. CLARIFIED:
   - The client clearly answers a missing/unclear item, OR explicitly replaces/changes their mind about an earlier instruction.
   - CRITICAL EXAMPLE: "Use a pastel theme. Actually, use a dark theme instead." -> CLARIFIED (the client explicitly replaced the earlier choice; set updatedValue to the new decision).
2. CONFLICT:
   - The client gives instructions that are directly incompatible with an earlier confirmed requirement OR self-contradictory in the reply WITHOUT clearly resolving which one wins.
   - CRITICAL EXAMPLE: "Use both pastel and dark themes for the same element." -> CONFLICT.
   - NEVER silently choose between unresolved contradictory instructions! Populate preservedConflict with BOTH exact statements and explain why they conflict.
3. UNCLEAR:
   - The reply touches on a topic but does not supply enough concrete information to decide scope, cost, or implementation.

STRICT SAFETY RULES:
- Use ONLY the SHORTEST EXACT CONTIGUOUS verbatim phrase copied from the client's NEW FOLLOW-UP REPLY for "replyEvidence". Never paraphrase or alter casing/spelling.
- NEVER modify unrelated requirements. Only emit entries for items actually addressed by the follow-up reply.
- If a topic is NOT mentioned in the follow-up reply, do NOT include it in your arrays.
- Keep explanations concise, neutral, and practical for a freelancer or team lead.
- Output MUST be strictly valid JSON matching the provided schema.`;

export function buildAnalysisPrompt(clientRequest: string): string {
  return `Analyze the following raw client project request. Return strictly valid JSON matching the required schema.

Required coreFields keys (include all 8 exactly once):
- project_type ("Project Type")
- budget ("Budget")
- deadline ("Deadline")
- target_platform ("Target Platform")
- design_expectations ("Design Expectations")
- deliverables ("Deliverables")
- client_responsibilities ("Client Responsibilities")
- technical_constraints ("Technical Constraints")

CLIENT REQUEST START
<<<
${clientRequest}
>>>
CLIENT REQUEST END`;
}

export function buildReconcilePrompt(params: {
  originalRequest: string;
  currentCoreFieldsJson: string;
  currentRequirementsJson: string;
  pendingQuestionsJson: string;
  clientReply: string;
}): string {
  return `Compare the CLIENT FOLLOW-UP REPLY against the existing project state below.
Only emit entries for fields or requirements that the follow-up reply actually addresses. Copy exact verbatim quotes from the FOLLOW-UP REPLY only into "replyEvidence".

ORIGINAL REQUEST:
<<<
${params.originalRequest}
>>>

CURRENT CORE FIELDS (JSON):
${params.currentCoreFieldsJson}

CURRENT REQUIREMENTS (JSON):
${params.currentRequirementsJson}

PENDING CLARIFICATION QUESTIONS (JSON):
${params.pendingQuestionsJson}

CLIENT FOLLOW-UP REPLY (source for replyEvidence):
<<<
${params.clientReply}
>>>`;
}

export const ANALYSIS_JSON_SCHEMA = {
  type: 'object',
  properties: {
    title: {
      type: 'string',
      description: 'Short plain-language title summarizing the project request (3 to 7 words).',
    },
    projectSummary: {
      type: 'string',
      description: 'Concise factual 2-3 sentence overview using only verified client statements.',
    },
    coreFields: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          key: {
            type: 'string',
            enum: [
              'project_type',
              'budget',
              'deadline',
              'target_platform',
              'design_expectations',
              'deliverables',
              'client_responsibilities',
              'technical_constraints',
            ],
          },
          label: { type: 'string' },
          value: { type: 'string', description: 'Extracted value, or empty string if missing.' },
          status: { type: 'string', enum: ['CONFIRMED', 'UNCLEAR', 'MISSING'] },
          evidence: { type: 'string', description: 'Shortest exact contiguous quote from request, or empty string if missing.' },
          notes: { type: 'string', description: 'Optional brief note, or empty string.' },
        },
        required: ['key', 'label', 'value', 'status', 'evidence'],
      },
    },
    requirements: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          description: { type: 'string' },
          category: { type: 'string' },
          status: { type: 'string', enum: ['CONFIRMED', 'UNCLEAR', 'MISSING'] },
          evidence: { type: 'string', description: 'Shortest exact contiguous quote, or empty string if missing.' },
        },
        required: ['title', 'description', 'category', 'status', 'evidence'],
      },
    },
    missingInformation: {
      type: 'array',
      items: { type: 'string' },
    },
    vagueTerms: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          term: { type: 'string' },
          evidence: { type: 'string' },
          whyVague: { type: 'string' },
          suggestedClarification: { type: 'string' },
        },
        required: ['term', 'evidence', 'whyVague', 'suggestedClarification'],
      },
    },
    radarFindings: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          category: {
            type: 'string',
            enum: [
              'VAGUE_TERM',
              'MISSING_INFO',
              'CONFLICTING_BUDGET',
              'CONTRADICTORY_INSTRUCTION',
              'INCOMPLETE_TECHNICAL',
            ],
          },
          certainty: {
            type: 'string',
            enum: ['POTENTIAL_CONFLICT', 'CONFIRMED_CONTRADICTION', 'AMBIGUITY', 'MISSING_GAP'],
          },
          severity: { type: 'string', enum: ['High', 'Medium', 'Low'] },
          title: { type: 'string' },
          description: { type: 'string' },
          evidence: { type: 'array', items: { type: 'string' } },
          resolutionNeeded: { type: 'string' },
        },
        required: ['category', 'certainty', 'severity', 'title', 'description', 'evidence', 'resolutionNeeded'],
      },
    },
    questions: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          question: { type: 'string' },
          priority: { type: 'string', enum: ['High', 'Medium', 'Low'] },
          reason: { type: 'string' },
          targetField: { type: 'string', description: 'Related core field key, or empty string.' },
        },
        required: ['question', 'priority', 'reason'],
      },
    },
  },
  required: [
    'title',
    'projectSummary',
    'coreFields',
    'requirements',
    'missingInformation',
    'vagueTerms',
    'radarFindings',
    'questions',
  ],
};

export const RECONCILE_JSON_SCHEMA = {
  type: 'object',
  properties: {
    summary: {
      type: 'string',
      description: 'Concise factual summary of what the client reply resolved, left unclear, or contradicted.',
    },
    entries: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          targetLabel: { type: 'string' },
          targetField: {
            type: 'string',
            description: 'One of project_type, budget, deadline, target_platform, design_expectations, deliverables, client_responsibilities, technical_constraints, or empty string.',
          },
          outcome: { type: 'string', enum: ['CLARIFIED', 'CONFLICT', 'UNCLEAR'] },
          previousStatement: { type: 'string', description: 'Earlier statement, or empty string.' },
          newStatement: { type: 'string' },
          replyEvidence: { type: 'string', description: 'Shortest exact contiguous quote from the client FOLLOW-UP REPLY, or empty string.' },
          explanation: { type: 'string' },
          updatedValue: { type: 'string', description: 'Replacement value if CLARIFIED, else empty string.' },
          conflictStatementA: { type: 'string', description: 'First conflicting quote/statement if CONFLICT, else empty string.' },
          conflictStatementB: { type: 'string', description: 'Second conflicting quote/statement if CONFLICT, else empty string.' },
        },
        required: ['targetLabel', 'outcome', 'newStatement', 'replyEvidence', 'explanation'],
      },
    },
    resolvedQuestionTexts: {
      type: 'array',
      items: { type: 'string' },
      description: 'Exact text of existing pending questions that are now clearly answered by the reply.',
    },
    newFollowUpQuestions: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          question: { type: 'string' },
          priority: { type: 'string', enum: ['High', 'Medium', 'Low'] },
          reason: { type: 'string' },
        },
        required: ['question', 'priority', 'reason'],
      },
    },
  },
  required: ['summary', 'entries', 'resolvedQuestionTexts', 'newFollowUpQuestions'],
};
