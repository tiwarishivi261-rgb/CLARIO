import type { FieldAnalysis, RequirementItem, VagueTermItem, VerificationStatus } from '../../shared/types.js';

export interface EvidenceCheckResult {
  verified: boolean;
  canonicalQuote: string | null;
}

/**
 * Normalizes whitespace for resilient matching while returning the exact
 * contiguous substring directly from the original source text.
 */
function normalizeWhitespace(input: string): string {
  return input.replace(/\s+/g, ' ').trim();
}

function stripOuterQuotes(quote: string): string {
  return quote.trim().replace(/^[""''`]+|[""''`]+$/g, '').trim();
}

/**
 * Verifies that `candidateQuote` actually exists as an exact contiguous phrase
 * inside `sourceText`. Returns the exact casing/characters from `sourceText`
 * when matched (strict first, then whitespace-normalized contiguous span).
 */
export function verifyEvidenceInSource(sourceText: string, candidateQuote: string | null | undefined): EvidenceCheckResult {
  if (!sourceText || !candidateQuote) {
    return { verified: false, canonicalQuote: null };
  }

  const cleaned = stripOuterQuotes(candidateQuote);
  if (cleaned.length < 2) {
    return { verified: false, canonicalQuote: null };
  }

  // 1. Direct exact contiguous match
  const directIdx = sourceText.indexOf(cleaned);
  if (directIdx !== -1) {
    return {
      verified: true,
      canonicalQuote: sourceText.slice(directIdx, directIdx + cleaned.length),
    };
  }

  // 2. Case-insensitive exact contiguous match (returns original source slice)
  const lowerSource = sourceText.toLowerCase();
  const lowerQuote = cleaned.toLowerCase();
  const ciIdx = lowerSource.indexOf(lowerQuote);
  if (ciIdx !== -1) {
    return {
      verified: true,
      canonicalQuote: sourceText.slice(ciIdx, ciIdx + cleaned.length),
    };
  }

  // 3. Whitespace-collapsed contiguous match mapped back to original source indices
  const sourceChars: string[] = [];
  const indexMap: number[] = [];
  let prevWasSpace = false;

  for (let i = 0; i < sourceText.length; i++) {
    const ch = sourceText[i];
    if (/\s/.test(ch)) {
      if (!prevWasSpace && sourceChars.length > 0) {
        sourceChars.push(' ');
        indexMap.push(i);
      }
      prevWasSpace = true;
    } else {
      sourceChars.push(ch);
      indexMap.push(i);
      prevWasSpace = false;
    }
  }

  const collapsedSource = sourceChars.join('');
  const collapsedQuote = normalizeWhitespace(cleaned);
  if (collapsedQuote.length < 2) {
    return { verified: false, canonicalQuote: null };
  }

  const normIdx = collapsedSource.toLowerCase().indexOf(collapsedQuote.toLowerCase());
  if (normIdx !== -1) {
    const startOrig = indexMap[normIdx];
    const endOrigIndex = indexMap[normIdx + collapsedQuote.length - 1];
    if (startOrig !== undefined && endOrigIndex !== undefined) {
      return {
        verified: true,
        canonicalQuote: sourceText.slice(startOrig, endOrigIndex + 1).trim(),
      };
    }
  }

  return { verified: false, canonicalQuote: null };
}

/**
 * Validates and sanitizes core field statuses against source evidence.
 * Rule: Never allow CONFIRMED status if evidence cannot be verified verbatim.
 */
export function validateCoreFields(sourceText: string, fields: FieldAnalysis[]): FieldAnalysis[] {
  return fields.map((field) => {
    if (field.status === 'MISSING' && (!field.value || !field.value.trim())) {
      return {
        ...field,
        value: null,
        evidence: null,
        evidenceVerified: false,
      };
    }

    const check = verifyEvidenceInSource(sourceText, field.evidence);
    if (check.verified) {
      return {
        ...field,
        evidence: check.canonicalQuote,
        evidenceVerified: true,
      };
    }

    // Evidence could not be verified verbatim!
    let adjustedStatus: VerificationStatus = field.status;
    let downgradedReason: string | undefined;

    if (field.status === 'CONFIRMED') {
      adjustedStatus = 'UNCLEAR';
      downgradedReason = 'Downgraded from Confirmed because the cited evidence quote could not be verified verbatim in the original request.';
    } else if (field.status === 'UNCLEAR') {
      downgradedReason = 'Cited phrase could not be matched verbatim in the original request.';
    }

    return {
      ...field,
      status: adjustedStatus,
      evidence: null,
      evidenceVerified: false,
      downgradedReason,
    };
  });
}

export function validateRequirements(sourceText: string, requirements: RequirementItem[]): RequirementItem[] {
  return requirements.map((req) => {
    if (req.status === 'MISSING') {
      return { ...req, evidence: null, evidenceVerified: false };
    }

    const check = verifyEvidenceInSource(sourceText, req.evidence);
    if (check.verified) {
      return {
        ...req,
        evidence: check.canonicalQuote,
        evidenceVerified: true,
      };
    }

    const downgraded = req.status === 'CONFIRMED';
    return {
      ...req,
      status: downgraded ? 'UNCLEAR' : req.status,
      evidence: null,
      evidenceVerified: false,
      downgradedReason: downgraded
        ? 'Downgraded from Confirmed because exact verbatim source evidence was not found.'
        : 'Source phrase could not be verified verbatim.',
    };
  });
}

export function validateVagueTerms(sourceText: string, terms: VagueTermItem[]): VagueTermItem[] {
  return terms.map((item) => {
    const check = verifyEvidenceInSource(sourceText, item.evidence || item.term);
    return {
      ...item,
      evidence: check.canonicalQuote ?? item.term,
      evidenceVerified: check.verified,
    };
  });
}
