import { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  GitCompareArrows,
  HelpCircle,
  Loader2,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import type { AnalysisResult, ReconciliationEntry } from '../../../shared/types';
import { EvidenceQuote } from '../EvidenceQuote';
import { OutcomeLabel } from '../StatusTag';
import { SAMPLE_REQUESTS } from '../../lib/sampleRequests';
import type { NavSection } from '../Sidebar';

interface ReconciliationViewProps {
  analysis: AnalysisResult | null;
  onReconcile: (replyText: string) => Promise<void>;
  isLoading: boolean;
  error: string | null;
  onNavigate: (section: NavSection) => void;
}

function ReconciliationCard({ entry }: { entry: ReconciliationEntry }) {
  return (
    <article className="surface-card-soft space-y-3 rounded-2xl p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="text-sm font-semibold text-[#2E1842]">{entry.targetLabel}</h4>
        <OutcomeLabel outcome={entry.outcome} />
      </div>

      {entry.outcome === 'CONFLICT' && entry.preservedConflict ? (
        <div className="grid gap-3 md:grid-cols-2">
          <div className="rounded-xl border border-[#F0C8D2] bg-[#FFF5F7] p-3.5">
            <p className="text-[11px] font-semibold text-[#9F2442]">Statement A (preserved)</p>
            <p className="mt-1 text-sm text-[#4A1726]">“{entry.preservedConflict.statementA}”</p>
          </div>
          <div className="rounded-xl border border-[#F0C8D2] bg-[#FFF5F7] p-3.5">
            <p className="text-[11px] font-semibold text-[#9F2442]">Statement B (preserved)</p>
            <p className="mt-1 text-sm text-[#4A1726]">“{entry.preservedConflict.statementB}”</p>
          </div>
        </div>
      ) : (
        <div className="space-y-1.5 text-sm text-[#4C3163]">
          {entry.previousStatement && (
            <p className="text-xs text-[#7E6098]">
              <span className="font-semibold">Previous:</span> {entry.previousStatement}
            </p>
          )}
          <p>
            <span className="font-semibold text-[#3B2152]">Client reply update:</span>{' '}
            {entry.updatedValue || entry.newStatement}
          </p>
        </div>
      )}

      <p className="text-xs leading-relaxed text-[#5E4077]">{entry.explanation}</p>

      <EvidenceQuote
        quote={entry.replyEvidence}
        verified={entry.replyEvidenceVerified}
        label="Exact quote from client follow-up reply"
      />
    </article>
  );
}

export function ReconciliationView({
  analysis,
  onReconcile,
  isLoading,
  error,
  onNavigate,
}: ReconciliationViewProps) {
  const [replyText, setReplyText] = useState('');

  if (!analysis) {
    return (
      <div className="surface-card flex flex-col items-center justify-center rounded-3xl px-6 py-16 text-center">
        <GitCompareArrows className="h-10 w-10 text-[#B48CE0]" />
        <h2 className="mt-4 font-display text-2xl font-semibold text-[#2B193B]">
          Analyze a request first
        </h2>
        <p className="mt-2 max-w-md text-sm text-[#664880]">
          Once you have an initial project analysis, paste the client’s follow-up reply here
          to reconcile updates, surface new conflicts, and update the Project Brief.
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onReconcile(replyText);
    setReplyText('');
  };

  const matchingSample = SAMPLE_REQUESTS.find((s) =>
    analysis.originalRequest.slice(0, 60).toLowerCase().includes(s.text.slice(0, 40).toLowerCase())
  );

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#291838]">
            Client Response Reconciliation
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-[#64467D]">
            Paste a follow-up reply to compare it against earlier requirements. Explicit
            changes of mind are marked Clarified, while unresolved contradictions preserve both
            statements without silently choosing one.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('brief')}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#8E4899] hover:text-[#662674] whitespace-nowrap"
        >
          <span>Review updated brief</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </header>

      {/* Reply input form */}
      <form onSubmit={handleSubmit} className="surface-card rounded-3xl p-6 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label
            htmlFor="client-reply-input"
            className="text-sm font-semibold text-[#321B46]"
          >
            Client Follow-Up Reply
          </label>

          {matchingSample && (
            <button
              type="button"
              onClick={() => setReplyText(matchingSample.suggestedFollowUp)}
              className="text-xs font-semibold text-[#92479E] underline decoration-[#DDBCF2] underline-offset-2 hover:text-[#662674]"
            >
              Insert sample follow-up reply
            </button>
          )}
        </div>

        <textarea
          id="client-reply-input"
          value={replyText}
          onChange={(e) => setReplyText(e.target.value)}
          rows={6}
          placeholder="Example: 'Our confirmed budget ceiling is $4,200. Use a pastel theme. Actually, use a dark theme instead for the hero section. Still deciding on the exact launch date...'"
          className="mt-3 w-full resize-y rounded-2xl border border-[#DFCCF4] bg-[#FFFDFF] px-4 py-3.5 text-sm leading-relaxed text-[#2F1A42] placeholder-[#A488BA] transition focus:border-[#B27FE0] focus:outline-none focus:ring-2 focus:ring-[#E7D4FA]"
        />

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-[#795A93]">
            Unrelated requirements and unanswered questions remain preserved.
          </p>

          <button
            type="submit"
            disabled={isLoading || replyText.trim().length < 5}
            className="btn-clario-primary inline-flex items-center gap-2 rounded-xl px-6 py-2.5 text-sm font-semibold whitespace-nowrap"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Reconciling Reply…</span>
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                <span>Reconcile Reply</span>
              </>
            )}
          </button>
        </div>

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

      {/* History of Reconciliation Rounds */}
      {analysis.reconciliationHistory.length === 0 ? (
        <div className="surface-card rounded-2xl p-8 text-center text-sm text-[#6B4B85]">
          No follow-up replies have been reconciled yet. Paste a client reply above to see
          Clarified, Conflicting, and Unclear outcomes separated clearly.
        </div>
      ) : (
        <div className="space-y-8">
          {analysis.reconciliationHistory.map((round, rIdx) => (
            <section key={round.id} className="surface-card rounded-3xl p-6 sm:p-7">
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#EFE3FA] pb-4">
                <div>
                  <h2 className="font-display text-xl font-semibold text-[#2B193B]">
                    Reconciliation Round {analysis.reconciliationHistory.length - rIdx}
                  </h2>
                  <p className="mt-1 text-sm text-[#5C3E74]">{round.summary}</p>
                </div>
                <span className="text-xs text-[#7E6098]">
                  {new Date(round.timestamp).toLocaleString()}
                </span>
              </div>

              {/* 3 separated outcome buckets */}
              <div className="mt-6 space-y-6">
                {/* Conflicts */}
                <div>
                  <h3 className="flex items-center gap-2 text-sm font-semibold text-[#B42342]">
                    <ShieldAlert className="h-4 w-4" />
                    <span>Conflicting Requirements ({round.conflicts.length})</span>
                  </h3>
                  {round.conflicts.length === 0 ? (
                    <p className="mt-2 text-xs text-[#7B5D95]">
                      No unresolved contradictions detected in this reply.
                    </p>
                  ) : (
                    <div className="mt-3 space-y-3">
                      {round.conflicts.map((entry) => (
                        <ReconciliationCard key={entry.id} entry={entry} />
                      ))}
                    </div>
                  )}
                </div>

                {/* Clarified / Resolved */}
                <div>
                  <h3 className="flex items-center gap-2 text-sm font-semibold text-[#1D7348]">
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Resolved / Clarified ({round.clarified.length})</span>
                  </h3>
                  {round.clarified.length === 0 ? (
                    <p className="mt-2 text-xs text-[#7B5D95]">
                      No items reached confirmed resolution in this reply.
                    </p>
                  ) : (
                    <div className="mt-3 space-y-3">
                      {round.clarified.map((entry) => (
                        <ReconciliationCard key={entry.id} entry={entry} />
                      ))}
                    </div>
                  )}
                </div>

                {/* Still Unclear */}
                <div>
                  <h3 className="flex items-center gap-2 text-sm font-semibold text-[#9F5C0A]">
                    <HelpCircle className="h-4 w-4" />
                    <span>Still Unclear ({round.unclear.length})</span>
                  </h3>
                  {round.unclear.length === 0 ? (
                    <p className="mt-2 text-xs text-[#7B5D95]">
                      No partially answered items were held back as unclear.
                    </p>
                  ) : (
                    <div className="mt-3 space-y-3">
                      {round.unclear.map((entry) => (
                        <ReconciliationCard key={entry.id} entry={entry} />
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
