import { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Eraser,
  Loader2,
  Sparkles,
} from 'lucide-react';
import type { AnalysisResult } from '../../../shared/types';
import { EvidenceQuote } from '../EvidenceQuote';
import { VerificationLabel } from '../StatusTag';
import { SAMPLE_REQUESTS } from '../../lib/sampleRequests';
import type { NavSection } from '../Sidebar';

interface AnalysisViewProps {
  draftText: string;
  onDraftChange: (value: string) => void;
  onAnalyze: (text: string) => Promise<void>;
  isLoading: boolean;
  error: string | null;
  analysis: AnalysisResult | null;
  onNavigate: (section: NavSection) => void;
}

export function AnalysisView({
  draftText,
  onDraftChange,
  onAnalyze,
  isLoading,
  error,
  analysis,
  onNavigate,
}: AnalysisViewProps) {
  const [filter, setFilter] = useState<'ALL' | 'CONFIRMED' | 'UNCLEAR' | 'MISSING'>('ALL');

  const charCount = draftText.trim().length;

  const filteredFields =
    analysis?.coreFields.filter((f) => filter === 'ALL' || f.status === filter) ?? [];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onAnalyze(draftText);
  };

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#291838]">
            Project Analysis
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-[#64467D]">
            Paste any vague client email, brief, or chat thread. CLARIO extracts 8 core
            project fields, individual requirements, missing details, and vague terms—verifying
            every quote verbatim against the original text.
          </p>
        </div>
      </header>

      {/* Input form */}
      <form onSubmit={handleSubmit} className="surface-card rounded-3xl p-6 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <label
            htmlFor="client-request-input"
            className="text-sm font-semibold text-[#321B46]"
          >
            Client Project Request
          </label>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-[#7D5E99]">Try an example:</span>
            {SAMPLE_REQUESTS.map((sample) => (
              <button
                key={sample.id}
                type="button"
                onClick={() => onDraftChange(sample.text)}
                className="font-semibold text-[#92479E] underline decoration-[#DDBCF2] underline-offset-2 transition hover:text-[#662674] whitespace-nowrap"
              >
                {sample.label}
              </button>
            ))}
          </div>
        </div>

        <textarea
          id="client-request-input"
          value={draftText}
          onChange={(e) => onDraftChange(e.target.value)}
          rows={7}
          placeholder="Paste the client's project request here — for example: 'We need a modern, attractive website for our bakery soon. Budget might be $2,500 or maybe $5,000 if it includes online cake orders...'"
          className="mt-3 w-full resize-y rounded-2xl border border-[#DFCCF4] bg-[#FFFDFF] px-4 py-3.5 text-sm leading-relaxed text-[#2F1A42] placeholder-[#A488BA] transition focus:border-[#B27FE0] focus:outline-none focus:ring-2 focus:ring-[#E7D4FA]"
        />

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="font-mono text-xs tabular-nums text-[#7F6298]">
            {charCount.toLocaleString()} characters
          </p>

          <div className="flex items-center gap-3">
            {draftText.length > 0 && (
              <button
                type="button"
                onClick={() => onDraftChange('')}
                disabled={isLoading}
                className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-medium text-[#6D4D88] transition hover:bg-[#F4ECFC] disabled:opacity-50"
              >
                <Eraser className="h-4 w-4" />
                <span>Clear</span>
              </button>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="btn-clario-primary inline-flex items-center gap-2 rounded-xl px-6 py-2.5 text-sm font-semibold whitespace-nowrap"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Analyzing Request…</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  <span>Analyse Request</span>
                </>
              )}
            </button>
          </div>
        </div>

        {isLoading && (
          <div className="mt-4 rounded-xl border border-[#E8D8F7] bg-[#FAF5FE] px-4 py-3 text-sm text-[#5B3B78]">
            Extracting requirements, validating verbatim evidence quotes, scanning for vague
            terms and conflicts, and generating prioritized questions…
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2.5 rounded-xl border border-[#F3C6D1] bg-[#FFF2F5] px-4 py-3 text-sm text-[#8F1D3A]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <p>{error}</p>
          </div>
        )}
      </form>

      {/* Extracted results */}
      {analysis && (
        <div className="space-y-8">
          {/* Summary header */}
          <section className="surface-card rounded-3xl p-6 sm:p-7">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 className="font-display text-2xl font-semibold text-[#2B193B]">
                  {analysis.title}
                </h2>
                <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#55386D]">
                  {analysis.projectSummary}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-[#795A93]">
                <span className="tabular-nums">
                  {analysis.stats.confirmedCount} Confirmed
                </span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">
                  {analysis.stats.unclearCount} Unclear
                </span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">
                  {analysis.stats.missingCount} Missing
                </span>
                {analysis.stats.unverifiedDowngradedCount > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-[#9F5C0A]">
                      {analysis.stats.unverifiedDowngradedCount} auto-downgraded
                    </span>
                  </>
                )}
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#EFE3FA] pt-5">
              {/* Filter segmented control */}
              <div
                role="tablist"
                aria-label="Filter core fields by status"
                className="inline-flex flex-wrap items-center gap-1 rounded-xl bg-[#F4ECFC] p-1"
              >
                {(['ALL', 'CONFIRMED', 'UNCLEAR', 'MISSING'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    role="tab"
                    aria-selected={filter === tab}
                    onClick={() => setFilter(tab)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition whitespace-nowrap ${
                      filter === tab
                        ? 'bg-white text-[#3B1E56] shadow-sm'
                        : 'text-[#6A4A87] hover:text-[#33184A]'
                    }`}
                  >
                    {tab === 'ALL'
                      ? 'All fields'
                      : tab.charAt(0) + tab.slice(1).toLowerCase()}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => onNavigate('evidence')}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#8E4899] hover:text-[#662674] whitespace-nowrap"
              >
                <span>Open Evidence Trace</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* 8 Core Fields */}
            <div className="mt-6 grid gap-4 md:grid-cols-2">
              {filteredFields.map((field) => (
                <article
                  key={field.key}
                  className="surface-card-soft flex flex-col gap-3 rounded-2xl p-4 sm:p-5"
                >
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="text-sm font-semibold text-[#2E1842]">{field.label}</h3>
                    <VerificationLabel status={field.status} />
                  </div>

                  <p className="text-sm leading-relaxed text-[#4A3061]">
                    {field.value ? (
                      field.value
                    ) : (
                      <span className="italic text-[#886B9F]">
                        Not stated by the client — To be confirmed.
                      </span>
                    )}
                  </p>

                  {field.evidence && (
                    <EvidenceQuote
                      quote={field.evidence}
                      verified={field.evidenceVerified}
                    />
                  )}

                  {field.downgradedReason && (
                    <p className="text-xs font-medium text-[#9F5C0A]">
                      {field.downgradedReason}
                    </p>
                  )}

                  {field.notes && !field.downgradedReason && (
                    <p className="text-xs text-[#73558C]">{field.notes}</p>
                  )}
                </article>
              ))}
            </div>
          </section>

          {/* Individual Requirements */}
          <section className="surface-card rounded-3xl p-6 sm:p-7">
            <h2 className="font-display text-2xl font-semibold text-[#2B193B]">
              Individual Project Requirements
            </h2>
            {analysis.requirements.length === 0 ? (
              <p className="mt-3 text-sm text-[#6E5088]">
                No separate feature requirements were extracted from this request.
              </p>
            ) : (
              <div className="mt-5 divide-y divide-[#F0E4FA]">
                {analysis.requirements.map((req) => (
                  <div key={req.id} className="space-y-2.5 py-4 first:pt-0 last:pb-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-baseline gap-2">
                        <h3 className="text-sm font-semibold text-[#2F1A42]">{req.title}</h3>
                        <span className="text-xs text-[#7E5F98]">
                          {req.category}
                          {req.source === 'RECONCILIATION' ? ' · Updated from reply' : ''}
                        </span>
                      </div>
                      <VerificationLabel status={req.status} />
                    </div>
                    <p className="text-sm text-[#513469]">{req.description}</p>
                    {req.evidence && (
                      <EvidenceQuote quote={req.evidence} verified={req.evidenceVerified} />
                    )}
                    {req.downgradedReason && (
                      <p className="text-xs font-medium text-[#9F5C0A]">
                        {req.downgradedReason}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Missing Info + Vague Terms side by side */}
          <div className="grid gap-6 lg:grid-cols-2">
            <section className="surface-card rounded-3xl p-6">
              <h2 className="font-display text-xl font-semibold text-[#2B193B]">
                Missing Information
              </h2>
              {analysis.missingInformation.length === 0 ? (
                <p className="mt-3 text-sm text-[#6E5088]">
                  All key project details appear to be addressed.
                </p>
              ) : (
                <ul className="mt-4 space-y-2.5 text-sm text-[#4E3366]">
                  {analysis.missingInformation.map((item, idx) => (
                    <li
                      key={`${item}-${idx}`}
                      className="flex items-start gap-2.5 border-b border-[#F3EAF9] pb-2.5 last:border-b-0 last:pb-0"
                    >
                      <span className="mt-1 font-mono text-xs tabular-nums text-[#9B7BB3]">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="surface-card rounded-3xl p-6">
              <h2 className="font-display text-xl font-semibold text-[#2B193B]">
                Detected Vague Terms
              </h2>
              {analysis.vagueTerms.length === 0 ? (
                <p className="mt-3 text-sm text-[#6E5088]">
                  No subjective or vague buzzwords were flagged.
                </p>
              ) : (
                <ul className="mt-4 divide-y divide-[#F3EAF9]">
                  {analysis.vagueTerms.map((term, idx) => (
                    <li key={`${term.term}-${idx}`} className="py-3 first:pt-0 last:pb-0">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <span className="font-mono text-sm font-medium text-[#8C3B88]">
                          “{term.term}”
                        </span>
                        <span className="text-[11px] font-medium text-[#81639A]">
                          {term.origin === 'HYBRID'
                            ? 'AI + rule match'
                            : term.origin === 'RULE'
                              ? 'Rule match'
                              : 'AI match'}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-[#5B3E73]">{term.whyVague}</p>
                      <p className="mt-1 text-xs font-medium text-[#7A4AA8]">
                        Ask: {term.suggestedClarification}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
