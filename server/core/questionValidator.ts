import crypto from 'node:crypto';
import type { ClarificationQuestion, QuestionPriority } from '../../shared/types.js';

const GENERIC_BLACKLIST = [
  'can you tell me more about your project',
  'could you provide more details',
  'any other requirements',
  'anything else we should know',
  'what is your vision',
  'do you have any questions',
];

function normalizeForCompare(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\b(the|a|an|is|are|do|does|you|your|we|our|for|to|of|in|on|what|which|could|would|can|please|will|be|that|this|with|by)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function jaccardSimilarity(a: string, b: string): number {
  const setA = new Set(a.split(' ').filter((w) => w.length > 2));
  const setB = new Set(b.split(' ').filter((w) => w.length > 2));
  if (setA.size === 0 || setB.size === 0) return 0;

  let intersection = 0;
  for (const w of setA) {
    if (setB.has(w)) intersection++;
  }
  const union = setA.size + setB.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

const PRIORITY_RANK: Record<QuestionPriority, number> = {
  High: 0,
  Medium: 1,
  Low: 2,
};

/**
 * Deduplicates, strips generic filler questions, ensures every question has a
 * concrete priority & reason, and sorts High -> Medium -> Low.
 */
export function validateQuestions(
  rawQuestions: Array<{
    id?: string;
    question: string;
    priority: QuestionPriority;
    reason: string;
    targetField?: string | null;
    resolved?: boolean;
  }>
): ClarificationQuestion[] {
  const accepted: ClarificationQuestion[] = [];
  const acceptedNormalized: string[] = [];

  for (const item of rawQuestions) {
    const qText = (item.question || '').trim();
    const rText = (item.reason || '').trim();

    if (qText.length < 12) continue;

    const lowerQ = qText.toLowerCase();
    if (GENERIC_BLACKLIST.some((phrase) => lowerQ.includes(phrase) && qText.length < 55)) {
      continue;
    }

    const norm = normalizeForCompare(qText);
    if (!norm) continue;

    const isDuplicate = acceptedNormalized.some(
      (existingNorm) => existingNorm === norm || jaccardSimilarity(existingNorm, norm) >= 0.72
    );
    if (isDuplicate) continue;

    const normalizedQuestion = qText.endsWith('?') ? qText : `${qText}?`;
    const priority: QuestionPriority =
      item.priority === 'High' || item.priority === 'Medium' || item.priority === 'Low'
        ? item.priority
        : 'Medium';

    accepted.push({
      id: item.id || `q-${crypto.randomUUID().slice(0, 8)}`,
      question: normalizedQuestion,
      priority,
      reason: rText || 'Clarifying this detail reduces ambiguity in project scope, timeline, or cost.',
      targetField: item.targetField || undefined,
      resolved: Boolean(item.resolved),
    });
    acceptedNormalized.push(norm);
  }

  accepted.sort((a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]);
  return accepted;
}
