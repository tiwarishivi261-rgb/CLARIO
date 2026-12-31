import crypto from 'node:crypto';
import type {
  AnalysisResult,
  ClarificationQuestion,
  CoreFieldKey,
  FieldAnalysis,
  ReconciliationEntry,
  ReconciliationRound,
  RequirementItem,
} from '../../shared/types.js';
import { verifyEvidenceInSource } from './evidenceValidator.js';
import { validateQuestions } from './questionValidator.js';
import { generateProjectBrief, computeSummaryStats } from './briefGenerator.js';

export interface RawReconcilePayload {
  summary: string;
  entries: Array<{
    targetLabel: string;
    targetField?: CoreFieldKey | null;
    outcome: 'CLARIFIED' | 'CONFLICT' | 'UNCLEAR';
    previousStatement?: string | null;
    newStatement: string;
    replyEvidence: string | null;
    explanation: string;
    updatedValue?: string | null;
    conflictStatementA?: string | null;
    conflictStatementB?: string | null;
  }>;
  resolvedQuestionTexts: string[];
  newFollowUpQuestions: Array<{
    question: string;
    priority: 'High' | 'Medium' | 'Low';
    reason: string;
  }>;
}

/**
 * Reconciles a client's follow-up reply against the current AnalysisResult.
 * Strictly verifies replyEvidence ONLY against the new clientReplyText, preserves
 * unrelated requirements, never silently picks between unresolved contradictions,
 * and updates the brief deterministically.
 */
export function applyReconciliation(
  current: AnalysisResult,
  clientReplyText: string,
  raw: RawReconcilePayload
): AnalysisResult {
  const verifiedEntries: ReconciliationEntry[] = (raw.entries || []).map((entry) => {
    const evCheck = verifyEvidenceInSource(clientReplyText, entry.replyEvidence);
    let outcome = entry.outcome;
    let explanation = entry.explanation;

    // Never allow a CLARIFIED update unless the reply evidence is verified verbatim
    if (outcome === 'CLARIFIED' && !evCheck.verified) {
      outcome = 'UNCLEAR';
      explanation = `${explanation} (Held as Unclear because the supporting phrase could not be verified verbatim in the client reply.)`;
    }

    const base: ReconciliationEntry = {
      id: `rec-${crypto.randomUUID().slice(0, 8)}`,
      targetLabel: entry.targetLabel,
      targetField: entry.targetField || undefined,
      outcome,
      previousStatement: entry.previousStatement ?? null,
      newStatement: entry.newStatement,
      replyEvidence: evCheck.verified ? evCheck.canonicalQuote : null,
      replyEvidenceVerified: evCheck.verified,
      explanation,
      updatedValue: outcome === 'CLARIFIED' ? (entry.updatedValue || entry.newStatement) : null,
    };

    if (outcome === 'CONFLICT') {
      base.preservedConflict = {
        statementA: entry.conflictStatementA || entry.previousStatement || 'Earlier project instruction',
        statementB: entry.conflictStatementB || evCheck.canonicalQuote || entry.newStatement,
      };
    }

    return base;
  });

  const clarified = verifiedEntries.filter((e) => e.outcome === 'CLARIFIED');
  const conflicts = verifiedEntries.filter((e) => e.outcome === 'CONFLICT');
  const unclear = verifiedEntries.filter((e) => e.outcome === 'UNCLEAR');

  // Update ONLY core fields supported by verified CLARIFIED entries; mark CONFLICT fields UNCLEAR without picking one
  const updatedCoreFields: FieldAnalysis[] = current.coreFields.map((field) => {
    const clarifiedMatch = clarified.find(
      (c) =>
        c.targetField === field.key ||
        c.targetLabel.toLowerCase().trim() === field.label.toLowerCase().trim()
    );
    if (clarifiedMatch && clarifiedMatch.replyEvidenceVerified) {
      return {
        ...field,
        value: clarifiedMatch.updatedValue || clarifiedMatch.newStatement,
        status: 'CONFIRMED',
        evidence: clarifiedMatch.replyEvidence,
        evidenceVerified: true,
        downgradedReason: undefined,
        notes: `Updated via client reply: ${clarifiedMatch.explanation}`,
      };
    }

    const conflictMatch = conflicts.find(
      (c) =>
        c.targetField === field.key ||
        c.targetLabel.toLowerCase().trim() === field.label.toLowerCase().trim()
    );
    if (conflictMatch) {
      return {
        ...field,
        status: 'UNCLEAR',
        notes: `Unresolved conflict requires decision: ${conflictMatch.explanation}`,
      };
    }

    return field;
  });

  // Track clarified requirements without modifying unrelated items
  const updatedRequirements: RequirementItem[] = current.requirements.map((req) => {
    const clarifiedMatch = clarified.find(
      (c) =>
        !c.targetField &&
        (req.title.toLowerCase().includes(c.targetLabel.toLowerCase()) ||
          c.targetLabel.toLowerCase().includes(req.title.toLowerCase()))
    );
    if (clarifiedMatch && clarifiedMatch.replyEvidenceVerified) {
      return {
        ...req,
        description: clarifiedMatch.updatedValue || clarifiedMatch.newStatement,
        status: 'CONFIRMED',
        evidence: clarifiedMatch.replyEvidence,
        evidenceVerified: true,
        downgradedReason: undefined,
        source: 'RECONCILIATION',
      };
    }

    const conflictMatch = conflicts.find(
      (c) =>
        !c.targetField &&
        (req.title.toLowerCase().includes(c.targetLabel.toLowerCase()) ||
          c.targetLabel.toLowerCase().includes(req.title.toLowerCase()))
    );
    if (conflictMatch) {
      return {
        ...req,
        status: 'UNCLEAR',
      };
    }

    return req;
  });

  // Add newly confirmed requirements that didn't match an existing field or requirement
  for (const item of clarified) {
    if (item.targetField) continue;
    const matchedExisting = updatedRequirements.some(
      (req) =>
        req.title.toLowerCase().includes(item.targetLabel.toLowerCase()) ||
        item.targetLabel.toLowerCase().includes(req.title.toLowerCase())
    );
    if (!matchedExisting && item.replyEvidenceVerified) {
      updatedRequirements.push({
        id: `req-rec-${crypto.randomUUID().slice(0, 8)}`,
        title: item.targetLabel,
        description: item.updatedValue || item.newStatement,
        category: 'Reconciled Update',
        status: 'CONFIRMED',
        evidence: item.replyEvidence,
        evidenceVerified: true,
        source: 'RECONCILIATION',
      });
    }
  }

  // Remove missing items that were explicitly clarified
  const clarifiedLabels = new Set(clarified.map((c) => c.targetLabel.toLowerCase().trim()));
  const updatedMissing = current.missingInformation.filter((missing) => {
    const ml = missing.toLowerCase();
    for (const c of clarified) {
      if (ml.includes(c.targetLabel.toLowerCase().trim())) return false;
      if (c.targetField && ml.includes(c.targetField.replace('_', ' '))) return false;
    }
    return !clarifiedLabels.has(ml.trim());
  });

  // Mark answered questions resolved while preserving unresolved questions
  const resolvedSet = new Set(
    (raw.resolvedQuestionTexts || []).map((t) => t.toLowerCase().trim())
  );
  const existingUpdatedQuestions: ClarificationQuestion[] = current.questions.map((q) => {
    const ql = q.question.toLowerCase().trim();
    const matched =
      resolvedSet.has(ql) ||
      Array.from(resolvedSet).some((r) => r.length > 10 && (ql.includes(r) || r.includes(ql)));
    return matched ? { ...q, resolved: true } : q;
  });

  const newValidatedQuestions = validateQuestions(raw.newFollowUpQuestions || []);
  const combinedQuestions = validateQuestions([...existingUpdatedQuestions, ...newValidatedQuestions]);
  const preservedUnresolved = combinedQuestions.filter((q) => !q.resolved);

  // Add newly surfaced conflicts to radarFindings without erasing earlier unresolved conflicts
  const newRadarFindings = [
    ...current.radarFindings,
    ...conflicts.map((c) => ({
      id: `radar-rec-${crypto.randomUUID().slice(0, 8)}`,
      category: 'CONTRADICTORY_INSTRUCTION' as const,
      certainty: 'CONFIRMED_CONTRADICTION' as const,
      severity: 'High' as const,
      title: `Follow-up conflict: ${c.targetLabel}`,
      description: c.explanation,
      evidence: [
        c.preservedConflict?.statementA || '',
        c.preservedConflict?.statementB || '',
      ].filter(Boolean),
      origin: 'AI' as const,
      resolutionNeeded: 'Client must explicitly confirm which of the two conflicting statements governs.',
    })),
  ];

  const round: ReconciliationRound = {
    id: `round-${crypto.randomUUID().slice(0, 8)}`,
    timestamp: new Date().toISOString(),
    clientReplyText,
    summary: raw.summary,
    clarified,
    conflicts,
    unclear,
    preservedUnresolvedQuestions: preservedUnresolved,
  };

  const reconciliationHistory = [round, ...current.reconciliationHistory];

  const updatedPartial: AnalysisResult = {
    ...current,
    updatedAt: round.timestamp,
    coreFields: updatedCoreFields,
    requirements: updatedRequirements,
    missingInformation: updatedMissing,
    radarFindings: newRadarFindings,
    questions: combinedQuestions,
    reconciliationHistory,
  };

  const brief = generateProjectBrief(updatedPartial);
  const stats = computeSummaryStats(updatedPartial);

  return {
    ...updatedPartial,
    brief,
    stats,
  };
}
