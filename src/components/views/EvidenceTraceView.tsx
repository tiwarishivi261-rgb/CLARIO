import { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, ScanSearch } from 'lucide-react';
import type { AnalysisResult } from '../../../shared/types';
import { VerificationLabel } from '../StatusTag';
import { EvidenceQuote } from '../EvidenceQuote';
import type { NavSection } from '../Sidebar';

interface EvidenceTraceViewProps {
  analysis: AnalysisResult | null;
  onNavigate: (section: NavSection) => void;
}

interface HighlightSegment {
  text: string;
  highlighted: boolean;
  label?: string;
}

/**
 * Splits original client request into safe text spans highlighting every
 * verified verbatim evidence phrase without using raw HTML injection.
 */
function buildHighlightedSpans(
  sourceText: string,
  quotes: Array<{ quote: string; label: string }>
): HighlightSegment[] {
  const ranges: Array<{ start: number; end: number; label: string }> = [];
  const lowerSource = sourceText.toLowerCase();

  for (const item of quotes) {
    const q = item.quote.trim();
    if (q.length < 2) continue;
    const idx = lowerSource.indexOf(q.toLowerCase());
    if (idx !== -1) {
      ranges.push({ start: idx, end: idx + q.length, label: item.label });
    }
  }

  ranges.sort((a, b) => a.start - b.start || b.end - a.end);

  const merged: Array<{ start: number; end: number; label: string }> = [];
  for (const r of ranges) {
    const last = merged[merged.length - 1];
    if (!last || r.start >= last.end) {
      merged.push(r);
    } else if (r.end > last.end) {
      last.end = r.end;
      last.label = `${last.label}, ${r.label}`;
    }
  }

  const segments: HighlightSegment[] = [];
  let cursor = 0;
  for (const r of merged) {
    if (r.start > cursor) {
      segments.push({ text: sourceText.slice(cursor, r.start), highlighted: false });
    }
    segments.push({
      text: sourceText.slice(r.start, r.end),
      highlighted: true,
      label: r.label,
    });
    cursor = r.end;
  }
  if (cursor < sourceText.length) {
    segments.push({ text: sourceText.slice(cursor), highlighted: false });
  }
  return segments;
}

export function EvidenceTraceView({ analysis, onNavigate }: EvidenceTraceViewProps) {
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'CONFIRMED' | 'UNCLEAR' | 'MISSING'>('ALL');
  const [selectedQuote, setSelectedQuote] = useState<string | null>(null);

  const allTraceRows = useMemo(() => {
    if (!analysis) return [];
    const fromCore = analysis.coreFields.map((f) => ({
      id: `core-${f.key}`,
      group: 'Core Field',
      title: f.label,
      detail: f.value || 'To be confirmed',
      status: f.status,
      evidence: f.evidence,
      verified: f.evidenceVerified,
      downgradedReason: f.downgradedReason,
    }));
    const fromReqs = analysis.requirements.map((r) => ({
      id: r.id,
      group: r.source === 'RECONCILIATION' ? 'Reconciled Update' : 'Requirement',
      title: r.title,
      detail: r.description,
      status: r.status,
      evidence: r.evidence,
      verified: r.evidenceVerified,
      downgradedReason: r.downgradedReason,
    }));
    return [...fromCore, ...fromReqs];
  }, [analysis]);

  const highlightedSpans = useMemo(() => {
    if (!analysis) return [];
    const quotes = allTraceRows
      .filter((r) => r.evidence && r.verified)
      .map((r) => ({ quote: r.evidence as string, label: r.title }));
    return buildHighlightedSpans(analysis.originalRequest, quotes);
  }, [analysis, allTraceRows]);

  if (!analysis) {
    return (
      <div className="surface-card flex flex-col items-center justify-center rounded-3xl px-6 py-16 text-center">
        <ScanSearch className="h-10 w-10 text-[#B48CE0]" />
        <h2 className="mt-4 font-display text-2xl font-semibold text-[#2B193B]">
          No evidence trace yet
        </h2>
        <p className="mt-2 max-w-md text-sm text-[#664880]">
          Run a Project Analysis first to trace every Confirmed and Unclear item back to its
          exact verbatim phrase in the client’s message.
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

  const filteredRows = allTraceRows.filter(
    (r) => statusFilter === 'ALL' || r.status === statusFilter
  );

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#291838]">
            Evidence Trace
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-[#64467D]">
            Every Confirmed or Unclear item must cite the shortest exact contiguous phrase from
            the client’s original message. Unverified quotes are automatically downgraded from
            Confirmed.
          </p>
        </div>

        <div className="flex items-center gap-3 text-xs font-medium text-[#6C4D87]">
          <span className="inline-flex items-center gap-1.5 text-[#1D7348]">
            <CheckCircle2 className="h-4 w-4" />
            <span className="tabular-nums">{analysis.stats.verifiedEvidenceCount} verified quotes</span>
          </span>
          {analysis.stats.unverifiedDowngradedCount > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums text-[#9F5C0A]">
                {analysis.stats.unverifiedDowngradedCount} downgraded
              </span>
            </>
          )}
        </div>
      </header>

      {/* Highlighted Original Request */}
      <section className="surface-card rounded-3xl p-6 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-xl font-semibold text-[#2B193B]">
            Source Request with Verified Highlights
          </h2>
          {selectedQuote && (
            <button
              type="button"
              onClick={() => setSelectedQuote(null)}
              className="text-xs font-semibold text-[#8E4899] hover:underline"
            >
              Clear focus
            </button>
          )}
        </div>

        <div className="mt-4 rounded-2xl border border-[#EBDDF8] bg-[#FFFDFE] p-5 text-[14.5px] leading-8 text-[#362049] whitespace-pre-wrap">
          {highlightedSpans.map((seg, idx) => {
            if (!seg.highlighted) {
              return <span key={idx}>{seg.text}</span>;
            }
            const isSelected =
              selectedQuote &&
              seg.text.toLowerCase().includes(selectedQuote.toLowerCase());
            return (
              <mark
                key={idx}
                title={`Evidence for: ${seg.label}`}
                className={`rounded px-1 py-0.5 transition ${
                  isSelected
                    ? 'bg-[#E99BC3]/65 text-[#271036] ring-2 ring-[#C55B94]'
                    : 'bg-[#EADCFB] text-[#35184F]'
                }`}
              >
                {seg.text}
              </mark>
            );
          })}
        </div>
      </section>

      {/* Evidence trace table */}
      <section className="surface-card overflow-hidden rounded-3xl">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EDE1F8] px-6 py-4">
          <h2 className="text-sm font-semibold text-[#321B46]">
            Requirement-to-Quote Matrix
          </h2>

          <div
            role="tablist"
            aria-label="Filter trace rows by status"
            className="inline-flex items-center gap-1 rounded-xl bg-[#F4ECFC] p-1"
          >
            {(['ALL', 'CONFIRMED', 'UNCLEAR', 'MISSING'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={statusFilter === tab}
                onClick={() => setStatusFilter(tab)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition whitespace-nowrap ${
                  statusFilter === tab
                    ? 'bg-white text-[#3B1E56] shadow-sm'
                    : 'text-[#6A4A87] hover:text-[#33184A]'
                }`}
              >
                {tab === 'ALL' ? 'All' : tab.charAt(0) + tab.slice(1).toLowerCase()}
              </button>
            ))}
          </div>
        </div>

        <div className="divide-y divide-[#F1E6FA]">
          {filteredRows.map((row) => (
            <div
              key={row.id}
              onClick={() => row.evidence && setSelectedQuote(row.evidence)}
              className={`grid gap-4 px-6 py-5 transition md:grid-cols-12 ${
                row.evidence ? 'cursor-pointer hover:bg-[#FCF8FF]' : ''
              }`}
            >
              <div className="md:col-span-5">
                <div className="flex flex-wrap items-center gap-2">
                  <VerificationLabel status={row.status} />
                  <span className="text-xs text-[#83669C]">· {row.group}</span>
                </div>
                <h3 className="mt-1.5 text-sm font-semibold text-[#2E1842]">{row.title}</h3>
                <p className="mt-1 text-sm text-[#573B6F]">{row.detail}</p>
                {row.downgradedReason && (
                  <p className="mt-1.5 text-xs font-medium text-[#9F5C0A]">
                    {row.downgradedReason}
                  </p>
                )}
              </div>

              <div className="md:col-span-7">
                <EvidenceQuote
                  quote={row.evidence}
                  verified={row.verified}
                  label="Shortest exact source phrase"
                />
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
