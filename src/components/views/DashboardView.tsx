import {
  ArrowRight,
  CheckCircle2,
  FileText,
  GitCompareArrows,
  MessageSquareQuote,
  Radar,
  ScanSearch,
  Sparkles,
} from 'lucide-react';
import type { AnalysisResult } from '../../../shared/types';
import { EMPTY_ILLUSTRATION_URL } from '../PastelDecor';
import type { NavSection } from '../Sidebar';
import { VerificationLabel } from '../StatusTag';
import { SAMPLE_REQUESTS } from '../../lib/sampleRequests';

interface DashboardViewProps {
  analysis: AnalysisResult | null;
  history: AnalysisResult[];
  onNavigate: (section: NavSection) => void;
  onStartWithSample: (text: string) => void;
  onLoadHistory: (item: AnalysisResult) => void;
}

export function DashboardView({
  analysis,
  history,
  onNavigate,
  onStartWithSample,
  onLoadHistory,
}: DashboardViewProps) {
  const workflowCards: Array<{
    id: NavSection;
    title: string;
    desc: string;
    icon: typeof ScanSearch;
    metric?: string;
  }> = [
    {
      id: 'evidence',
      title: 'Evidence Trace',
      desc: 'Inspect exact verbatim phrases copied directly from the client request.',
      icon: ScanSearch,
      metric: analysis ? `${analysis.stats.verifiedEvidenceCount} verified` : undefined,
    },
    {
      id: 'radar',
      title: 'Ambiguity & Conflict Radar',
      desc: 'Surface vague words, missing scope, conflicting budgets, and contradictions.',
      icon: Radar,
      metric: analysis ? `${analysis.stats.radarIssueCount} flagged` : undefined,
    },
    {
      id: 'questions',
      title: 'Clarification Questions',
      desc: 'Prioritized, deduplicated questions ready to send to your client.',
      icon: MessageSquareQuote,
      metric: analysis ? `${analysis.stats.questionCount} open` : undefined,
    },
    {
      id: 'reconciliation',
      title: 'Client Reconciliation',
      desc: 'Paste follow-up replies to resolve gaps while preserving open conflicts.',
      icon: GitCompareArrows,
      metric: analysis ? `${analysis.reconciliationHistory.length} rounds` : undefined,
    },
    {
      id: 'brief',
      title: 'Project Brief',
      desc: 'Edit, copy, and download your verified 11-section brief as TXT or PDF.',
      icon: FileText,
      metric: analysis ? 'Ready to review' : undefined,
    },
  ];

  return (
    <div className="space-y-10">
      {/* Hero section — 2-column balanced split */}
      <section className="surface-card overflow-hidden rounded-3xl p-6 sm:p-9 lg:p-10">
        <div className="grid items-stretch gap-8 lg:grid-cols-12">
          <div className="flex flex-col justify-center lg:col-span-7">
            <h1 className="font-display text-4xl font-semibold tracking-tight text-[#291838] sm:text-5xl">
              CLARIO
            </h1>
            <p className="mt-2 font-display text-lg font-medium text-[#8B4D97] sm:text-xl">
              Clarity before commitment.
            </p>
            <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-[#573B6F]">
              Turn vague client emails, DMs, and discovery notes into structured,
              evidence-backed project briefs. Every confirmed detail is verified
              against the client’s exact words—nothing invented or assumed.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('analysis')}
                className="btn-clario-primary inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-semibold whitespace-nowrap"
              >
                <Sparkles className="h-4 w-4 shrink-0" />
                <span>{analysis ? 'Open Project Analysis' : 'Analyze a Request'}</span>
              </button>

              {analysis && (
                <button
                  type="button"
                  onClick={() => onNavigate('brief')}
                  className="inline-flex items-center gap-2 rounded-xl border border-[#DFCCF4] bg-white px-5 py-3 text-sm font-semibold text-[#543272] transition hover:bg-[#FAF4FE] whitespace-nowrap"
                >
                  <span>View Project Brief</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="relative h-full min-h-[220px] overflow-hidden rounded-2xl border border-[#ECE0F9] bg-[#FAF4FD]">
              <img
                src={EMPTY_ILLUSTRATION_URL}
                alt="Illustration of vague notes transforming into a structured project brief"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Active Analysis Snapshot or Starter Prompts */}
      {analysis ? (
        <section className="space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#2B193B]">
                {analysis.title}
              </h2>
              <p className="mt-1 text-xs text-[#795A93]">
                Updated {new Date(analysis.updatedAt).toLocaleString()}
                <span className="mx-2" aria-hidden="true">·</span>
                {analysis.reconciliationHistory.length} follow-up{' '}
                {analysis.reconciliationHistory.length === 1 ? 'round' : 'rounds'} reconciled
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('analysis')}
              className="text-sm font-semibold text-[#8E4899] hover:text-[#6B2D7A] whitespace-nowrap"
            >
              Edit or re-run analysis
            </button>
          </div>

          {/* 4-column unboxed stat strip */}
          <div className="surface-card grid grid-cols-2 divide-y divide-[#EFE3F9] rounded-2xl sm:grid-cols-4 sm:divide-x sm:divide-y-0">
            <div className="p-5">
              <p className="text-xs font-medium text-[#795A93]">Confirmed fields</p>
              <p className="mt-1 font-display text-3xl font-semibold tabular-nums text-[#1D7348]">
                {analysis.stats.confirmedCount}
              </p>
              <p className="mt-1 text-xs text-[#7C6192]">of 8 core project fields</p>
            </div>
            <div className="p-5">
              <p className="text-xs font-medium text-[#795A93]">Unclear or missing</p>
              <p className="mt-1 font-display text-3xl font-semibold tabular-nums text-[#9F5C0A]">
                {analysis.stats.unclearCount + analysis.stats.missingCount}
              </p>
              <p className="mt-1 text-xs text-[#7C6192]">
                {analysis.stats.unclearCount} unclear · {analysis.stats.missingCount} missing
              </p>
            </div>
            <div className="p-5">
              <p className="text-xs font-medium text-[#795A93]">Radar findings</p>
              <p className="mt-1 font-display text-3xl font-semibold tabular-nums text-[#B42342]">
                {analysis.stats.radarIssueCount}
              </p>
              <p className="mt-1 text-xs text-[#7C6192]">
                {analysis.stats.confirmedContradictionCount} contradictions ·{' '}
                {analysis.stats.potentialConflictCount} potential
              </p>
            </div>
            <div className="p-5">
              <p className="text-xs font-medium text-[#795A93]">Open questions</p>
              <p className="mt-1 font-display text-3xl font-semibold tabular-nums text-[#7342AF]">
                {analysis.stats.questionCount}
              </p>
              <p className="mt-1 text-xs text-[#7C6192]">
                {analysis.stats.highPriorityQuestionCount} high priority
              </p>
            </div>
          </div>

          {/* Core field preview table */}
          <div className="surface-card overflow-hidden rounded-2xl">
            <div className="border-b border-[#EDE1F8] px-6 py-4">
              <h3 className="text-sm font-semibold text-[#3C2252]">Core Scope Snapshot</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#F2E9FA] text-xs font-semibold text-[#7A5B94]">
                    <th className="px-6 py-3">Field</th>
                    <th className="px-6 py-3">Status</th>
                    <th className="px-6 py-3">Extracted Detail</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F5EEFB]">
                  {analysis.coreFields.map((field) => (
                    <tr key={field.key} className="transition hover:bg-[#FCF8FF]">
                      <td className="px-6 py-3 font-medium whitespace-nowrap text-[#321B46]">
                        {field.label}
                      </td>
                      <td className="px-6 py-3 whitespace-nowrap">
                        <VerificationLabel status={field.status} />
                      </td>
                      <td className="px-6 py-3 text-[#573B6F]">
                        {field.value ? (
                          field.value
                        ) : (
                          <span className="italic text-[#8C70A1]">To be confirmed</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      ) : (
        <section className="space-y-4">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#2B193B]">
              Try with a realistic client request
            </h2>
            <p className="mt-1 text-sm text-[#6B4B85]">
              Pick an example to fill the input box, then run a live AI analysis—nothing is pre-computed.
            </p>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {SAMPLE_REQUESTS.map((sample) => (
              <button
                key={sample.id}
                type="button"
                onClick={() => onStartWithSample(sample.text)}
                className="surface-card flex flex-col justify-between rounded-2xl p-5 text-left transition hover:-translate-y-0.5 hover:border-[#D3B6F2]"
              >
                <div>
                  <h3 className="font-display text-lg font-semibold text-[#2F1A42]">
                    {sample.label}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#62457A]">
                    {sample.summary}
                  </p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#96499D]">
                  <span>Use this request</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Workspace modules grid */}
      <section className="space-y-4">
        <h2 className="font-display text-2xl font-semibold text-[#2B193B]">
          Workflow Modules
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {workflowCards.map(({ id, title, desc, icon: Icon, metric }) => (
            <button
              key={id}
              type="button"
              onClick={() => onNavigate(id)}
              className="surface-card flex flex-col justify-between rounded-2xl p-5 text-left transition hover:-translate-y-0.5 hover:border-[#CEB2F0]"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#FBE7F2] to-[#EEE2FC] text-[#8E4899]">
                    <Icon className="h-4 w-4" />
                  </div>
                  {metric && (
                    <span className="font-mono text-xs font-medium tabular-nums text-[#7C5A99]">
                      {metric}
                    </span>
                  )}
                </div>
                <h3 className="mt-4 font-display text-lg font-semibold text-[#2F1A42]">
                  {title}
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-[#62457A]">{desc}</p>
              </div>
              <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#8A4E9C]">
                <span>Open</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Saved history list if multiple items exist */}
      {history.length > 1 && (
        <section className="space-y-3">
          <h2 className="font-display text-xl font-semibold text-[#2B193B]">
            Recent Analyses
          </h2>
          <div className="surface-card divide-y divide-[#F0E5FA] overflow-hidden rounded-2xl">
            {history.slice(0, 5).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onLoadHistory(item)}
                className="flex w-full items-center justify-between gap-4 px-5 py-3.5 text-left transition hover:bg-[#FCF8FF]"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-[#311A45]">{item.title}</p>
                  <p className="mt-0.5 text-xs text-[#7B5D95]">
                    {new Date(item.updatedAt).toLocaleDateString()} · {item.stats.confirmedCount}{' '}
                    confirmed · {item.stats.questionCount} open questions
                  </p>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[#8A4E9C]">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>Load</span>
                </span>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
