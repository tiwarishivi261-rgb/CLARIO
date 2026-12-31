import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Check,
  Copy,
  Download,
  Edit3,
  Eye,
  FileText,
  RotateCcw,
} from 'lucide-react';
import type { AnalysisResult } from '../../../shared/types';
import {
  copyToClipboard,
  downloadBriefAsPdf,
  downloadBriefAsTxt,
} from '../../lib/exportBrief';
import type { NavSection } from '../Sidebar';

interface BriefViewProps {
  analysis: AnalysisResult | null;
  onUpdateBriefText: (newText: string) => void;
  onResetBriefText: () => void;
  onNavigate: (section: NavSection) => void;
  onNotify: (msg: string) => void;
}

export function BriefView({
  analysis,
  onUpdateBriefText,
  onResetBriefText,
  onNavigate,
  onNotify,
}: BriefViewProps) {
  const [mode, setMode] = useState<'preview' | 'edit'>('preview');
  const [copied, setCopied] = useState(false);
  const [editableText, setEditableText] = useState(analysis?.brief.markdownText ?? '');

  useEffect(() => {
    setEditableText(analysis?.brief.markdownText ?? '');
  }, [analysis?.brief.markdownText, analysis?.id]);

  if (!analysis) {
    return (
      <div className="surface-card flex flex-col items-center justify-center rounded-3xl px-6 py-16 text-center">
        <FileText className="h-10 w-10 text-[#B48CE0]" />
        <h2 className="mt-4 font-display text-2xl font-semibold text-[#2B193B]">
          No project brief generated yet
        </h2>
        <p className="mt-2 max-w-md text-sm text-[#664880]">
          Analyze a client request to generate an 11-section verified project brief you can
          edit, copy, and download as TXT or PDF.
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

  const { brief } = analysis;

  const handleCopy = async () => {
    const ok = await copyToClipboard(editableText);
    if (ok) {
      setCopied(true);
      onNotify('Project brief copied to clipboard.');
      window.setTimeout(() => setCopied(false), 1800);
    }
  };

  const handleDownloadTxt = () => {
    downloadBriefAsTxt(analysis.title, editableText);
    onNotify('Downloaded project brief as TXT.');
  };

  const handleDownloadPdf = () => {
    downloadBriefAsPdf(analysis.title, editableText);
    onNotify('Downloaded project brief as PDF.');
  };

  const handleSaveEdit = (val: string) => {
    setEditableText(val);
    onUpdateBriefText(val);
  };

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#291838]">
            Project Brief
          </h1>
          <p className="mt-1.5 text-sm text-[#64467D]">
            Verified brief for <span className="font-semibold text-[#3C1E57]">{analysis.title}</span>.
            Unavailable details remain marked “To be confirmed”.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div
            role="tablist"
            aria-label="Brief display mode"
            className="inline-flex items-center gap-1 rounded-xl bg-white/85 p-1 ring-1 ring-[#E7D8F6]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'preview'}
              onClick={() => setMode('preview')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition whitespace-nowrap ${
                mode === 'preview' ? 'bg-[#F5E8FA] text-[#3B1E56]' : 'text-[#6A4A87]'
              }`}
            >
              <Eye className="h-3.5 w-3.5" />
              <span>Preview</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'edit'}
              onClick={() => setMode('edit')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition whitespace-nowrap ${
                mode === 'edit' ? 'bg-[#F5E8FA] text-[#3B1E56]' : 'text-[#6A4A87]'
              }`}
            >
              <Edit3 className="h-3.5 w-3.5" />
              <span>Edit</span>
            </button>
          </div>

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#DFCCF4] bg-white px-4 py-2 text-xs font-semibold text-[#543272] transition hover:bg-[#FAF4FE] whitespace-nowrap"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-[#1D7348]" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadTxt}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#DFCCF4] bg-white px-4 py-2 text-xs font-semibold text-[#543272] transition hover:bg-[#FAF4FE] whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            <span>TXT</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadPdf}
            className="btn-clario-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Download PDF</span>
          </button>
        </div>
      </header>

      {mode === 'edit' ? (
        <section className="surface-card rounded-3xl p-6 sm:p-7">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="brief-editor" className="text-sm font-semibold text-[#321B46]">
              Editable Brief Text
            </label>
            <button
              type="button"
              onClick={() => {
                onResetBriefText();
                onNotify('Brief regenerated from verified analysis data.');
              }}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#8E4899] hover:underline"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Rebuild from analysis</span>
            </button>
          </div>
          <textarea
            id="brief-editor"
            value={editableText}
            onChange={(e) => handleSaveEdit(e.target.value)}
            rows={26}
            className="w-full rounded-2xl border border-[#DFCCF4] bg-[#FFFDFF] p-4 font-mono text-xs leading-relaxed text-[#2F1A42] focus:border-[#B27FE0] focus:outline-none focus:ring-2 focus:ring-[#E7D4FA]"
          />
        </section>
      ) : (
        <article className="surface-card space-y-8 rounded-3xl p-6 sm:p-10">
          {/* Document Header */}
          <div className="border-b border-[#ECDEF7] pb-6">
            <p className="text-xs font-semibold tracking-wide text-[#8E4899]">
              CLARIO · Verified Project Brief
            </p>
            <h2 className="mt-2 font-display text-3xl font-semibold text-[#291838]">
              {analysis.title}
            </h2>
            <p className="mt-1 text-xs text-[#7B5D95]">
              Updated {new Date(brief.updatedAt).toLocaleString()}
            </p>
          </div>

          {/* 1. Overview */}
          <section>
            <h3 className="font-display text-lg font-semibold text-[#3B1E56]">
              1. Project Overview
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#4C3163]">
              {brief.projectOverview || 'To be confirmed'}
            </p>
          </section>

          {/* 2 & 3. Confirmed + Unclear */}
          <div className="grid gap-8 lg:grid-cols-2">
            <section>
              <h3 className="font-display text-lg font-semibold text-[#1D7348]">
                2. Confirmed Requirements
              </h3>
              {brief.confirmedRequirements.length === 0 ? (
                <p className="mt-2 text-sm italic text-[#7B5D95]">To be confirmed</p>
              ) : (
                <ul className="mt-3 space-y-3 text-sm text-[#4A3061]">
                  {brief.confirmedRequirements.map((item, idx) => (
                    <li key={idx} className="border-b border-[#F3EAF9] pb-2.5 last:border-b-0">
                      <span className="font-semibold text-[#2E1842]">{item.label}:</span>{' '}
                      <span>{item.detail}</span>
                      {item.evidence && (
                        <p className="mt-1 font-mono text-[11px] text-[#7D5E99]">
                          Source: “{item.evidence}”
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section>
              <h3 className="font-display text-lg font-semibold text-[#9F5C0A]">
                3. Unclear Requirements
              </h3>
              {brief.unclearRequirements.length === 0 ? (
                <p className="mt-2 text-sm text-[#7B5D95]">None flagged.</p>
              ) : (
                <ul className="mt-3 space-y-3 text-sm text-[#4A3061]">
                  {brief.unclearRequirements.map((item, idx) => (
                    <li key={idx} className="border-b border-[#F3EAF9] pb-2.5 last:border-b-0">
                      <span className="font-semibold text-[#2E1842]">{item.label}:</span>{' '}
                      <span>{item.detail}</span>
                      {item.evidence && (
                        <p className="mt-1 font-mono text-[11px] text-[#7D5E99]">
                          Source: “{item.evidence}”
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          {/* 4. Missing Information */}
          <section>
            <h3 className="font-display text-lg font-semibold text-[#3B1E56]">
              4. Missing Information
            </h3>
            {brief.missingInformation.length === 0 ? (
              <p className="mt-2 text-sm text-[#7B5D95]">None identified.</p>
            ) : (
              <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-[#4C3163]">
                {brief.missingInformation.map((m, idx) => (
                  <li key={idx}>{m}</li>
                ))}
              </ul>
            )}
          </section>

          {/* 5 & 6. Budget & Deadline */}
          <div className="grid gap-6 rounded-2xl border border-[#ECE0F9] bg-[#FCF9FF] p-5 sm:grid-cols-2">
            <section>
              <h3 className="font-display text-base font-semibold text-[#3B1E56]">
                5. Project Budget
              </h3>
              <p className="mt-1.5 text-sm font-medium text-[#2F1A42]">{brief.budget}</p>
            </section>
            <section>
              <h3 className="font-display text-base font-semibold text-[#3B1E56]">
                6. Deadline
              </h3>
              <p className="mt-1.5 text-sm font-medium text-[#2F1A42]">{brief.deadline}</p>
            </section>
          </div>

          {/* 7, 8, 9. Deliverables, Client Responsibilities, Technical Constraints */}
          <div className="grid gap-8 md:grid-cols-3">
            <section>
              <h3 className="font-display text-base font-semibold text-[#3B1E56]">
                7. Deliverables
              </h3>
              <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-[#4C3163]">
                {brief.deliverables.map((d, idx) => (
                  <li key={idx}>{d}</li>
                ))}
              </ul>
            </section>
            <section>
              <h3 className="font-display text-base font-semibold text-[#3B1E56]">
                8. Client Responsibilities
              </h3>
              <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-[#4C3163]">
                {brief.clientResponsibilities.map((c, idx) => (
                  <li key={idx}>{c}</li>
                ))}
              </ul>
            </section>
            <section>
              <h3 className="font-display text-base font-semibold text-[#3B1E56]">
                9. Technical Constraints
              </h3>
              <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-[#4C3163]">
                {brief.technicalConstraints.map((t, idx) => (
                  <li key={idx}>{t}</li>
                ))}
              </ul>
            </section>
          </div>

          {/* 10. Pending Clarification Questions */}
          <section>
            <h3 className="font-display text-lg font-semibold text-[#3B1E56]">
              10. Pending Clarification Questions
            </h3>
            {brief.pendingQuestions.length === 0 ? (
              <p className="mt-2 text-sm text-[#7B5D95]">No pending clarification questions.</p>
            ) : (
              <ol className="mt-2 list-decimal space-y-2 pl-5 text-sm text-[#4C3163]">
                {brief.pendingQuestions.map((q) => (
                  <li key={q.id}>
                    <span className="font-semibold text-[#2E1842]">[{q.priority}]</span>{' '}
                    {q.question}
                  </li>
                ))}
              </ol>
            )}
          </section>

          {/* 11. Conflicts Requiring Client Decisions */}
          <section>
            <h3 className="font-display text-lg font-semibold text-[#B42342]">
              11. Conflicts Requiring Client Decisions
            </h3>
            {brief.conflictsRequiringDecision.length === 0 ? (
              <p className="mt-2 text-sm text-[#7B5D95]">
                No unresolved conflicts currently flagged.
              </p>
            ) : (
              <div className="mt-3 space-y-3">
                {brief.conflictsRequiringDecision.map((c, idx) => (
                  <div
                    key={idx}
                    className="rounded-2xl border border-[#F2CAD4] bg-[#FFF6F8] p-4 text-sm"
                  >
                    <p className="font-semibold text-[#7F1D37]">{c.title}</p>
                    <p className="mt-1.5 text-[#541C2C]">
                      <span className="font-semibold">A:</span> “{c.statementA}”
                    </p>
                    <p className="mt-1 text-[#541C2C]">
                      <span className="font-semibold">B:</span> “{c.statementB}”
                    </p>
                    <p className="mt-1.5 text-xs text-[#7E3449]">{c.explanation}</p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </article>
      )}
    </div>
  );
}
