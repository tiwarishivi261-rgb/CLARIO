import {
  AlertTriangle,
  CheckCircle2,
  CircleDashed,
  HelpCircle,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import type {
  ConflictCertainty,
  QuestionPriority,
  ReconciliationOutcome,
  VerificationStatus,
} from '../../shared/types';

export function VerificationLabel({ status }: { status: VerificationStatus }) {
  if (status === 'CONFIRMED') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wide text-[#1D7348]">
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
        <span>Confirmed</span>
      </span>
    );
  }
  if (status === 'UNCLEAR') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wide text-[#9F5C0A]">
        <HelpCircle className="h-3.5 w-3.5 shrink-0" />
        <span>Unclear</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wide text-[#7E5D94]">
      <CircleDashed className="h-3.5 w-3.5 shrink-0" />
      <span>Missing</span>
    </span>
  );
}

export function OutcomeLabel({ outcome }: { outcome: ReconciliationOutcome }) {
  if (outcome === 'CLARIFIED') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wide text-[#1D7348]">
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
        <span>Clarified</span>
      </span>
    );
  }
  if (outcome === 'CONFLICT') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wide text-[#B42342]">
        <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
        <span>Conflict</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wide text-[#9F5C0A]">
      <HelpCircle className="h-3.5 w-3.5 shrink-0" />
      <span>Still Unclear</span>
    </span>
  );
}

export function CertaintyLabel({ certainty }: { certainty: ConflictCertainty }) {
  if (certainty === 'CONFIRMED_CONTRADICTION') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B42342]">
        <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
        <span>Confirmed contradiction</span>
      </span>
    );
  }
  if (certainty === 'POTENTIAL_CONFLICT') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#9F5C0A]">
        <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
        <span>Potential conflict</span>
      </span>
    );
  }
  if (certainty === 'AMBIGUITY') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#7A4AA8]">
        <Sparkles className="h-3.5 w-3.5 shrink-0" />
        <span>Ambiguity</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#7E5D94]">
      <CircleDashed className="h-3.5 w-3.5 shrink-0" />
      <span>Missing gap</span>
    </span>
  );
}

export function PriorityText({ priority }: { priority: QuestionPriority }) {
  const color =
    priority === 'High'
      ? 'text-[#B42342]'
      : priority === 'Medium'
        ? 'text-[#9F5C0A]'
        : 'text-[#6A4A8C]';
  return <span className={`text-xs font-semibold ${color}`}>{priority} priority</span>;
}
