import { useState } from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  MessageSquareQuote,
} from 'lucide-react';
import type { AnalysisResult, QuestionPriority } from '../../../shared/types';
import { PriorityText } from '../StatusTag';
import { copyToClipboard } from '../../lib/exportBrief';
import type { NavSection } from '../Sidebar';

interface QuestionsViewProps {
  analysis: AnalysisResult | null;
  onToggleResolved: (questionId: string) => void;
  onNavigate: (section: NavSection) => void;
  onNotify: (msg: string) => void;
}

export function QuestionsView({
  analysis,
  onToggleResolved,
  onNavigate,
  onNotify,
}: QuestionsViewProps) {
  const [priorityFilter, setPriorityFilter] = useState<'ALL' | QuestionPriority>('ALL');
  const [showResolved, setShowResolved] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedAll, setCopiedAll] = useState(false);

  if (!analysis) {
    return (
      <div className="surface-card flex flex-col items-center justify-center rounded-3xl px-6 py-16 text-center">
        <MessageSquareQuote className="h-10 w-10 text-[#B48CE0]" />
        <h2 className="mt-4 font-display text-2xl font-semibold text-[#2B193B]">
          No clarification questions yet
        </h2>
        <p className="mt-2 max-w-md text-sm text-[#664880]">
          Run a Project Analysis to generate prioritized, non-duplicate client questions
          grounded in missing and unclear scope.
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

  const openQuestions = analysis.questions.filter((q) => !q.resolved);
  const filtered = analysis.questions.filter((q) => {
    if (!showResolved && q.resolved) return false;
    if (priorityFilter !== 'ALL' && q.priority !== priorityFilter) return false;
    return true;
  });

  const handleCopyOne = async (id: string, text: string) => {
    const ok = await copyToClipboard(text);
    if (ok) {
      setCopiedId(id);
      onNotify('Question copied to clipboard.');
      window.setTimeout(() => setCopiedId(null), 1600);
    }
  };

  const handleCopyAll = async () => {
    const targetList = filtered.length > 0 ? filtered : openQuestions;
    const message = [
      `Hi! Thanks for sharing the details for "${analysis.title}". Before we finalize scope and timeline, could you please clarify a few quick questions?`,
      '',
      ...targetList.map((q, idx) => `${idx + 1}. [${q.priority}] ${q.question}\n   Why this matters: ${q.reason}`),
      '',
      'Once we have your answers, I will send over a confirmed project brief and next steps.',
    ].join('\n');

    const ok = await copyToClipboard(message);
    if (ok) {
      setCopiedAll(true);
      onNotify(`Copied ${targetList.length} questions as a client email draft.`);
      window.setTimeout(() => setCopiedAll(false), 1800);
    }
  };

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#291838]">
            Clarification Questions
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-[#64467D]">
            Deduplicated questions prioritized by scope, budget, and delivery impact. Copy
            individual questions or paste the entire list directly into your client email.
          </p>
        </div>

        <button
          type="button"
          onClick={handleCopyAll}
          disabled={openQuestions.length === 0 && filtered.length === 0}
          className="btn-clario-primary inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold whitespace-nowrap"
        >
          {copiedAll ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
          <span>{copiedAll ? 'Copied Message' : 'Copy Client Email'}</span>
        </button>
      </header>

      {/* Filter & visibility bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Filter questions by priority"
          className="inline-flex items-center gap-1 rounded-xl bg-white/80 p-1 shadow-sm ring-1 ring-[#E8D9F6]"
        >
          {(['ALL', 'High', 'Medium', 'Low'] as const).map((level) => (
            <button
              key={level}
              type="button"
              role="tab"
              aria-selected={priorityFilter === level}
              onClick={() => setPriorityFilter(level)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition whitespace-nowrap ${
                priorityFilter === level
                  ? 'bg-[#F5E8FA] text-[#3B1E56]'
                  : 'text-[#6A4A87] hover:text-[#33184A]'
              }`}
            >
              {level === 'ALL' ? 'All priorities' : level}
            </button>
          ))}
        </div>

        <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[#5D4076]">
          <input
            type="checkbox"
            checked={showResolved}
            onChange={(e) => setShowResolved(e.target.checked)}
            className="h-4 w-4 rounded border-[#CEB2F0] accent-[#9D5BB6]"
          />
          <span>Show resolved questions</span>
        </label>
      </div>

      {/* Question list */}
      {filtered.length === 0 ? (
        <div className="surface-card rounded-2xl p-10 text-center text-sm text-[#6B4B85]">
          {openQuestions.length === 0
            ? 'All clarification questions have been resolved. Your project brief is ready for final review.'
            : 'No questions match the current filter.'}
        </div>
      ) : (
        <div className="space-y-3.5">
          {filtered.map((q, idx) => (
            <article
              key={q.id}
              className={`surface-card rounded-2xl p-5 sm:p-6 transition ${
                q.resolved ? 'opacity-65' : ''
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-mono tabular-nums text-[#8F70A8]">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span aria-hidden="true" className="text-[#C7AEDF]">·</span>
                    <PriorityText priority={q.priority} />
                    {q.resolved && (
                      <>
                        <span aria-hidden="true" className="text-[#C7AEDF]">·</span>
                        <span className="inline-flex items-center gap-1 font-semibold text-[#1D7348]">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>Resolved</span>
                        </span>
                      </>
                    )}
                  </div>

                  <h3
                    className={`mt-2 text-base font-semibold leading-snug text-[#2B173D] ${
                      q.resolved ? 'line-through' : ''
                    }`}
                  >
                    {q.question}
                  </h3>
                  <p className="mt-1.5 text-sm text-[#604278]">
                    <span className="font-semibold text-[#44285C]">Why it matters:</span>{' '}
                    {q.reason}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleCopyOne(q.id, q.question)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2CEF5] bg-white px-3 py-1.5 text-xs font-semibold text-[#5C3A7A] transition hover:bg-[#FAF4FE] whitespace-nowrap"
                  >
                    {copiedId === q.id ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[#1D7348]" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => onToggleResolved(q.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-[#7A4A88] transition hover:bg-[#F3E9FC] whitespace-nowrap"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>{q.resolved ? 'Reopen' : 'Mark resolved'}</span>
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
