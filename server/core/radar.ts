import crypto from 'node:crypto';
import type {
  FieldAnalysis,
  QuestionPriority,
  RadarFinding,
  VagueTermItem,
} from '../../shared/types.js';
import { verifyEvidenceInSource } from './evidenceValidator.js';

const VAGUE_LEXICON: Array<{ word: string; why: string; clarification: string }> = [
  { word: 'modern', why: 'Subjective aesthetic label with many visual interpretations.', clarification: 'Share 2–3 reference sites or describe the specific layout/style you consider modern.' },
  { word: 'attractive', why: 'Personal taste varies widely across audiences and industries.', clarification: 'What visual tone, color palette, or brand references feel attractive to your target audience?' },
  { word: 'professional', why: 'Can mean corporate minimalism, editorial warmth, or high-contrast luxury.', clarification: 'Which industry competitors best represent the professional tone you want?' },
  { word: 'fast', why: 'Lacks a measurable performance target or hosting constraint.', clarification: 'Are there specific load-time targets (e.g., Core Web Vitals, sub-2s load) or expected traffic levels?' },
  { word: 'simple', why: 'Could describe visual minimalism, fewer features, or simplified workflows.', clarification: 'Which core user flows are essential for launch, and what can wait for later?' },
  { word: 'user-friendly', why: 'Unmeasurable without specifying target users, devices, or accessibility goals.', clarification: 'Who are the primary users and what accessibility standard (e.g., WCAG AA) is expected?' },
  { word: 'clean', why: 'Does not define whitespace density, typography style, or content hierarchy.', clarification: 'Do you prefer airy editorial spacing or a denser data-first layout?' },
  { word: 'affordable', why: 'Budget sensitivity varies dramatically without a numeric range.', clarification: 'What concrete budget range or ceiling is approved for this project?' },
  { word: 'asap', why: 'Implies urgency without a calendar date or milestone schedule.', clarification: 'What exact target launch date or hard external event drives the timeline?' },
  { word: 'soon', why: 'Relative timeframe cannot be scheduled or resourced reliably.', clarification: 'Which week or specific date do you expect delivery?' },
  { word: 'sleek', why: 'Ambiguous design direction with no defined typography or surface style.', clarification: 'Please share visual examples of interfaces you consider sleek.' },
  { word: 'intuitive', why: 'Qualitative usability goal without defined user journeys or testing criteria.', clarification: 'How will success be tested or measured (e.g., first-time user tasks, team review)?' },
  { word: 'scalable', why: 'Could mean 1,000 users or millions, dramatically affecting architecture cost.', clarification: 'What traffic, record count, or growth window should the architecture plan for?' },
  { word: 'seamless', why: 'Does not specify which integrations, APIs, or handoffs must connect.', clarification: 'Which specific third-party services need live integration?' },
  { word: 'flexible', why: 'Implies future changes without defining what must be configurable by your team.', clarification: 'Which sections, pricing rules, or content types do you need to edit yourself?' },
  { word: 'engaging', why: 'Could mean interactive animations, rich media, or conversion-focused copy.', clarification: 'Do you expect custom motion/video, interactive tools, or persuasive copywriting?' },
];

function extractSentenceSnippet(text: string, start: number, end: number): string {
  const windowStart = Math.max(0, start - 24);
  const windowEnd = Math.min(text.length, end + 24);
  const snippet = text.slice(windowStart, windowEnd).trim();
  return snippet.replace(/\s+/g, ' ');
}

/**
 * Deterministically scans text for vague words from the lexicon.
 */
export function detectDeterministicVagueTerms(sourceText: string): VagueTermItem[] {
  const found: VagueTermItem[] = [];
  const seen = new Set<string>();

  for (const entry of VAGUE_LEXICON) {
    const escaped = entry.word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`\\b${escaped}\\b`, 'i');
    const match = regex.exec(sourceText);
    if (match && !seen.has(entry.word.toLowerCase())) {
      seen.add(entry.word.toLowerCase());
      const exactMatch = sourceText.slice(match.index, match.index + match[0].length);
      found.push({
        term: entry.word,
        evidence: exactMatch,
        evidenceVerified: true,
        whyVague: entry.why,
        suggestedClarification: entry.clarification,
        origin: 'RULE',
      });
    }
  }

  return found;
}

/**
 * Deterministically detects multiple distinct monetary amounts that might indicate
 * conflicting or ambiguous budget expectations.
 */
function detectConflictingBudgets(sourceText: string): RadarFinding[] {
  const moneyRegex = /(?:\$|€|£|₹|USD\s*|EUR\s*|GBP\s*|INR\s*)\d{1,3}(?:,\d{3})*(?:\.\d{1,2})?(?:\s*[kKmM])?|\b\d{1,3}(?:,\d{3})+\s*(?:dollars|usd|euros|eur|pounds|gbp|inr|rupees|budget)\b|\b\d+\s*[kK]\s*(?:budget|dollars|usd)?\b/gi;
  const matches: Array<{ raw: string; value: number; index: number }> = [];

  let m: RegExpExecArray | null;
  while ((m = moneyRegex.exec(sourceText)) !== null) {
    const raw = m[0].trim();
    const numericStr = raw.replace(/[^0-9.]/g, '');
    let value = parseFloat(numericStr);
    if (!Number.isFinite(value) || value <= 0) continue;
    if (/k\b/i.test(raw)) value *= 1000;
    if (/m\b/i.test(raw)) value *= 1_000_000;
    matches.push({ raw, value, index: m.index });
  }

  // Deduplicate identical raw values
  const distinctValues = new Map<number, { raw: string; index: number }>();
  for (const item of matches) {
    if (!distinctValues.has(item.value)) {
      distinctValues.set(item.value, { raw: item.raw, index: item.index });
    }
  }

  if (distinctValues.size < 2) {
    return [];
  }

  const valuesList = Array.from(distinctValues.entries()).sort((a, b) => a[0] - b[0]);
  const evidenceQuotes = valuesList.map(([, v]) => v.raw);
  const ratio = valuesList[valuesList.length - 1][0] / valuesList[0][0];

  // Look for explicit range phrasing ("between X and Y" or "X - Y" or "X to Y")
  const hasRangeConnector = /\b(?:between|to|or|around|-|–)\b/i.test(sourceText);
  const isConfirmedContradiction = ratio >= 2 && !hasRangeConnector;

  return [
    {
      id: `rule-budget-${crypto.randomUUID().slice(0, 8)}`,
      category: 'CONFLICTING_BUDGET',
      certainty: isConfirmedContradiction ? 'CONFIRMED_CONTRADICTION' : 'POTENTIAL_CONFLICT',
      severity: 'High',
      title: 'Multiple budget figures mentioned',
      description: `The request references ${valuesList.length} different budget figures (${evidenceQuotes.join(', ')}). Clarify whether this represents a range, phased pricing, or conflicting estimates.`,
      evidence: evidenceQuotes,
      origin: 'RULE',
      resolutionNeeded: 'Confirm one approved budget cap or specify which figure applies to each phase.',
    },
  ];
}

/**
 * Deterministically checks for explicit contradiction markers inside a single request.
 */
function detectContradictionSignals(sourceText: string): RadarFinding[] {
  const findings: RadarFinding[] = [];
  const patterns: Array<{ regex: RegExp; title: string; desc: string }> = [
    {
      regex: /\b(?:only|strictly)\s+(?:light|white|pastel)\b[\s\S]{0,140}\b(?:dark\s+mode|dark\s+theme|black\s+background)\b/i,
      title: 'Light vs. dark visual direction tension',
      desc: 'The request references both bright/pastel/light styling and a dark theme. Confirm whether dark mode is an optional toggle or conflicting guidance.',
    },
    {
      regex: /\b(?:no\s+(?:backend|database|server)|static\s+(?:site|page))\b[\s\S]{0,160}\b(?:login|authentication|user\s+accounts?|payments?|checkout|dashboard\s+data)\b/i,
      title: 'Static scope conflicts with dynamic features',
      desc: 'The request mentions static/no-backend delivery alongside features that typically require a server or database (e.g., accounts, payments, or stored data).',
    },
    {
      regex: /\b(?:free|zero\s+budget|no\s+paid\s+tools)\b[\s\S]{0,140}\b(?:paid\s+api|enterprise|shopify\s+plus|custom\s+native\s+app)\b/i,
      title: 'Zero-cost constraint conflicts with tool expectations',
      desc: 'A free/zero-budget expectation appears alongside platforms or services that typically incur recurring licensing or usage fees.',
    },
  ];

  for (const p of patterns) {
    const match = p.regex.exec(sourceText);
    if (match) {
      findings.push({
        id: `rule-contra-${crypto.randomUUID().slice(0, 8)}`,
        category: 'CONTRADICTORY_INSTRUCTION',
        certainty: 'POTENTIAL_CONFLICT',
        severity: 'High',
        title: p.title,
        description: p.desc,
        evidence: [extractSentenceSnippet(sourceText, match.index, match.index + match[0].length)],
        origin: 'RULE',
        resolutionNeeded: 'Confirm which instruction takes priority or how both constraints should coexist.',
      });
    }
  }

  return findings;
}

/**
 * Generates deterministic missing-field gaps for critical fields.
 */
function detectMissingFieldFindings(coreFields: FieldAnalysis[]): RadarFinding[] {
  const highImpact = new Set(['budget', 'deadline', 'deliverables', 'target_platform']);
  const findings: RadarFinding[] = [];

  for (const field of coreFields) {
    if (field.status === 'MISSING') {
      const severity: QuestionPriority = highImpact.has(field.key) ? 'High' : 'Medium';
      findings.push({
        id: `rule-missing-${field.key}`,
        category: 'MISSING_INFO',
        certainty: 'MISSING_GAP',
        severity,
        title: `Missing ${field.label.toLowerCase()}`,
        description: `The client did not specify ${field.label.toLowerCase()}, leaving commitment scope incomplete.`,
        evidence: [],
        origin: 'RULE',
        resolutionNeeded: `Ask the client to provide ${field.label.toLowerCase()} before finalizing the proposal.`,
      });
    }
  }

  return findings;
}

/**
 * Merges deterministic vague terms with AI-detected vague terms without duplicates.
 */
export function mergeVagueTerms(sourceText: string, aiTerms: VagueTermItem[]): VagueTermItem[] {
  const ruleTerms = detectDeterministicVagueTerms(sourceText);
  const merged = new Map<string, VagueTermItem>();

  for (const t of ruleTerms) {
    merged.set(t.term.toLowerCase(), t);
  }

  for (const t of aiTerms) {
    const key = t.term.toLowerCase().trim();
    if (!key) continue;
    if (merged.has(key)) {
      const existing = merged.get(key)!;
      merged.set(key, {
        ...existing,
        whyVague: t.whyVague || existing.whyVague,
        suggestedClarification: t.suggestedClarification || existing.suggestedClarification,
        origin: 'HYBRID',
      });
    } else {
      merged.set(key, { ...t, origin: 'AI' });
    }
  }

  return Array.from(merged.values());
}

/**
 * Combines AI radar findings (with evidence validation) and deterministic Python-style
 * rules into a clean, deduplicated Ambiguity & Conflict Radar list.
 */
export function buildRadarFindings(
  sourceText: string,
  coreFields: FieldAnalysis[],
  aiFindings: Omit<RadarFinding, 'id' | 'origin'>[]
): RadarFinding[] {
  const ruleFindings: RadarFinding[] = [
    ...detectConflictingBudgets(sourceText),
    ...detectContradictionSignals(sourceText),
    ...detectMissingFieldFindings(coreFields),
  ];

  const validatedAiFindings: RadarFinding[] = aiFindings.map((item) => {
    const verifiedQuotes = (item.evidence || [])
      .map((quote) => verifyEvidenceInSource(sourceText, quote))
      .filter((r) => r.verified && r.canonicalQuote)
      .map((r) => r.canonicalQuote as string);

    // Prevent upgrading an AI finding to CONFIRMED_CONTRADICTION without at least 2 verified phrases or explicit proof
    let certainty = item.certainty;
    if (certainty === 'CONFIRMED_CONTRADICTION' && verifiedQuotes.length === 0) {
      certainty = 'POTENTIAL_CONFLICT';
    }

    return {
      ...item,
      id: `ai-radar-${crypto.randomUUID().slice(0, 8)}`,
      certainty,
      evidence: verifiedQuotes,
      origin: 'AI',
    };
  });

  // Deduplicate by normalized title + category overlap
  const combined: RadarFinding[] = [];
  const seenKeys = new Set<string>();

  const priorityRank: Record<QuestionPriority, number> = { High: 0, Medium: 1, Low: 2 };
  const certaintyRank = {
    CONFIRMED_CONTRADICTION: 0,
    POTENTIAL_CONFLICT: 1,
    INCOMPLETE_TECHNICAL: 2,
    AMBIGUITY: 3,
    MISSING_GAP: 4,
  } as const;

  for (const item of [...validatedAiFindings, ...ruleFindings]) {
    const key = `${item.category}:${item.title.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()}`;
    if (seenKeys.has(key)) continue;

    // Avoid duplicating missing_info for the same field label
    if (item.category === 'MISSING_INFO') {
      const dupMissing = combined.find(
        (existing) =>
          existing.category === 'MISSING_INFO' &&
          existing.title.toLowerCase().includes(item.title.toLowerCase().replace('missing ', '').trim())
      );
      if (dupMissing) continue;
    }

    seenKeys.add(key);
    combined.push(item);
  }

  combined.sort((a, b) => {
    const certDiff =
      (certaintyRank[a.certainty as keyof typeof certaintyRank] ?? 5) -
      (certaintyRank[b.certainty as keyof typeof certaintyRank] ?? 5);
    if (certDiff !== 0) return certDiff;
    return priorityRank[a.severity] - priorityRank[b.severity];
  });

  return combined;
}
