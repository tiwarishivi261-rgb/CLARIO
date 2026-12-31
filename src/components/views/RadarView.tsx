import { useState } from 'react';
import { ArrowRight, Radar } from 'lucide-react';
import type { AnalysisResult, ConflictCertainty, RadarCategory } from '../../../shared/types';
import { CertaintyLabel, PriorityText } from '../StatusTag';
import { EvidenceQuote } from '../EvidenceQuote';
import type { NavSection } from '../Sidebar';

interface RadarViewProps {
  analysis: AnalysisResult | null;
  onNavigate: (section: NavSection) => void;
}

const CATEGORY_LABELS: Record<RadarCategory, string> = {
  VAGUE_TERM: 'Vague language',
  MISSING_INFO: 'Missing detail',
  CONFLICTING_BUDGET: 'Conflicting budget',
  CONTRADICTORY_INSTRUCTION: 'Contradiction',
  INCOMPLETE_TECHNICAL: 'Technical gap',
};

export function RadarView({ analysis, onNavigate }: RadarViewProps) {
  const [filter, setFilter] = useState<'ALL' | ConflictCertainty>('ALL');

  if (!analysis) {
    return (
      <div className="surface-card flex flex-col items-center justify-center rounded-3xl px-6 py-16 text-center">
        <Radar className="h-10 w-10 text-[#B48CE0]" />
        <h2 className="mt-4 font-display text-2xl font-semibold text-[#2B193B]">
          Radar is awaiting a request
        </h2>
        <p className="mt-2 max-w-md text-sm text-[#664880]">
          Analyze a client request to scan for vague wording, missing scope, conflicting
          budgets, and contradictory instructions.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('analysis')}
          className="btn-clario-primary mt-6 inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold"
        >
          <span>Go to Project Analysis</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    );
  }

  const findings = analysis.radarFindings.filter(
    (f) => filter === 'ALL' || f.certainty === filter
  );

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#291838]">
            Ambiguity & Conflict Radar
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-[#64467D]">
            Combines Gemini analysis with deterministic rule checks to separate confirmed
            contradictions from potential conflicts, vague terms, and missing details.
          </p>
        </div>
      </header>

      {/* Summary strip */}
      <div className="surface-card grid grid-cols-2 divide-y divide-[#EFE3F9] rounded-2xl sm:grid-cols-4 sm:divide-x sm:divide-y-0">
        <div className="p-5">
          <p className="text-xs font-medium text-[#795A93]">Confirmed contradictions</p>
          <p className="mt-1 font-display text-3xl font-semibold tabular-nums text-[#B42342]">
            {analysis.stats.confirmedContradictionCount}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs font-medium text-[#795A93]">Potential conflicts</p>
          <p className="mt-1 font-display text-3xl font-semibold tabular-nums text-[#9F5C0A]">
            {analysis.stats.potentialConflictCount}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs font-medium text-[#795A93]">Vague words</p>
          <p className="mt-1 font-display text-3xl font-semibold tabular-nums text-[#7A4AA8]">
            {analysis.vagueTerms.length}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs font-medium text-[#795A93]">Total radar items</p>
          <p className="mt-1 font-display text-3xl font-semibold tabular-nums text-[#2E1842]">
            {analysis.radarFindings.length}
          </p>
        </div>
      </div>

      {/* Filter bar */}
      <div
        role="tablist"
        aria-label="Filter radar findings"
        className="inline-flex flex-wrap items-center gap-1 rounded-xl bg-white/80 p-1 shadow-sm ring-1 ring-[#E8D9F6]"
      >
        {(
          [
            ['ALL', 'All findings'],
            ['CONFIRMED_CONTRADICTION', 'Confirmed contradictions'],
            ['POTENTIAL_CONFLICT', 'Potential conflicts'],
            ['AMBIGUITY', 'Ambiguities'],
            ['MISSING_GAP', 'Missing gaps'],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={filter === key}
            onClick={() => setFilter(key)}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition whitespace-nowrap ${
              filter === key
                ? 'bg-[#F5E8FA] text-[#3B1E56]'
                : 'text-[#6A4A87] hover:text-[#33184A]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Findings list */}
      {findings.length === 0 ? (
        <div className="surface-card rounded-2xl p-8 text-center text-sm text-[#6B4B85]">
          No findings match this filter.
        </div>
      ) : (
        <div className="space-y-4">
          {findings.map((finding) => (
            <article key={finding.id} className="surface-card rounded-2xl p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2.5 text-xs">
                  <CertaintyLabel certainty={finding.certainty} />
                  <span aria-hidden="true" className="text-[#C7AEDF]">·</span>
                  <span className="font-medium text-[#70528A]">
                    {CATEGORY_LABELS[finding.category]}
                  </span>
                  <span aria-hidden="true" className="text-[#C7AEDF]">·</span>
                  <span className="text-[#806398]">
                    Detected by {finding.origin === 'RULE' ? 'deterministic rule' : 'AI review'}
                  </span>
                </div>
                <PriorityText priority={finding.severity} />
              </div>

              <h3 className="mt-3 font-display text-xl font-semibold text-[#2E1842]">
                {finding.title}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#54376C]">
                {finding.description}
              </p>

              {finding.evidence.length > 0 && (
                <div className="mt-4 grid gap-2.5 md:grid-cols-2">
                  {finding.evidence.map((ev, idx) => (
                    <EvidenceQuote
                      key={`${finding.id}-ev-${idx}`}
                      quote={ev}
                      verified={true}
                      label={`Source phrase ${idx + 1}`}
                    />
                  ))}
                </div>
              )}

              <p className="mt-4 border-t border-[#F1E6FA] pt-3 text-xs text-[#6B4B85]">
                <span className="font-semibold text-[#44285B]">Decision needed:</span>{' '}
                {finding.resolutionNeeded}
              </p>
            </article>
          ))}
        </div>
      )}

      {/* Vague words glossary table */}
      {analysis.vagueTerms.length > 0 && (
        <section className="surface-card overflow-hidden rounded-3xl">
          <div className="border-b border-[#EDE1F8] px-6 py-4">
            <h2 className="font-display text-xl font-semibold text-[#2B193B]">
              Vague Language Scanner
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#F2E9FA] text-xs font-semibold text-[#7A5B94]">
                  <th className="px-6 py-3">Term</th>
                  <th className="px-6 py-3">Why it’s vague</th>
                  <th className="px-6 py-3">Suggested clarification</th>
                  <th className="px-6 py-3">Source</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F5EEFB]">
                {analysis.vagueTerms.map((term, idx) => (
                  <tr key={`${term.term}-${idx}`} className="align-top transition hover:bg-[#FCF8FF]">
                    <td className="px-6 py-3.5 font-mono text-xs font-medium whitespace-nowrap text-[#8E3A8A]">
                      “{term.term}”
                    </td>
                    <td className="px-6 py-3.5 text-[#52356A]">{term.whyVague}</td>
                    <td className="px-6 py-3.5 text-[#3F2456]">{term.suggestedClarification}</td>
                    <td className="px-6 py-3.5 text-xs whitespace-nowrap text-[#7C5D95]">
                      {term.origin === 'HYBRID'
                        ? 'AI + Rule'
                        : term.origin === 'RULE'
                          ? 'Rule'
                          : 'AI'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
