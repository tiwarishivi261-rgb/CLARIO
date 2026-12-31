import {
  FileText,
  GitCompareArrows,
  Home,
  MessageSquareQuote,
  Radar,
  ScanSearch,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type { AnalysisResult } from '../../shared/types';
import { LOGO_IMAGE_URL } from './PastelDecor';

export type NavSection =
  | 'dashboard'
  | 'analysis'
  | 'evidence'
  | 'radar'
  | 'questions'
  | 'reconciliation'
  | 'brief';

interface SidebarProps {
  activeSection: NavSection;
  onSelect: (section: NavSection) => void;
  analysis: AnalysisResult | null;
  history: AnalysisResult[];
  onLoadHistory: (item: AnalysisResult) => void;
  onDeleteHistory: (id: string) => void;
  onNewProject: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: Array<{
  id: NavSection;
  label: string;
  icon: typeof Home;
}> = [
  { id: 'dashboard', label: 'Dashboard', icon: Home },
  { id: 'analysis', label: 'Project Analysis', icon: Sparkles },
  { id: 'evidence', label: 'Evidence Trace', icon: ScanSearch },
  { id: 'radar', label: 'Ambiguity Radar', icon: Radar },
  { id: 'questions', label: 'Clarifications', icon: MessageSquareQuote },
  { id: 'reconciliation', label: 'Reconciliation', icon: GitCompareArrows },
  { id: 'brief', label: 'Project Brief', icon: FileText },
];

export function Sidebar({
  activeSection,
  onSelect,
  analysis,
  history,
  onLoadHistory,
  onDeleteHistory,
  onNewProject,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const getCount = (id: NavSection): number | null => {
    if (!analysis) return null;
    if (id === 'radar') return analysis.stats.radarIssueCount;
    if (id === 'questions') return analysis.stats.questionCount;
    if (id === 'evidence') return analysis.stats.verifiedEvidenceCount;
    if (id === 'reconciliation') return analysis.reconciliationHistory.length;
    return null;
  };

  const navContent = (
    <div className="flex h-full flex-col">
      {/* Brand header */}
      <div className="flex items-center justify-between border-b border-[#EBDDF8] px-5 py-5">
        <button
          type="button"
          onClick={() => {
            onSelect('dashboard');
            onCloseMobile();
          }}
          className="flex items-center gap-3 text-left"
        >
          <div className="h-9 w-9 shrink-0 overflow-hidden rounded-xl border border-[#E5D6F8] bg-white shadow-sm">
            <img
              src={LOGO_IMAGE_URL}
              alt="CLARIO logo"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          </div>
          <span className="font-display text-xl font-semibold tracking-[0.04em] text-[#2B193B]">
            CLARIO
          </span>
        </button>

        <button
          type="button"
          onClick={onCloseMobile}
          className="rounded-lg p-1.5 text-[#6D4D88] hover:bg-[#F3E9FC] lg:hidden"
          aria-label="Close navigation"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Primary action */}
      <div className="px-4 pt-4">
        <button
          type="button"
          onClick={() => {
            onNewProject();
            onCloseMobile();
          }}
          className="btn-clario-primary flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold whitespace-nowrap"
        >
          <Sparkles className="h-4 w-4 shrink-0" />
          <span>New Analysis</span>
        </button>
      </div>

      {/* Navigation items */}
      <nav aria-label="Workspace sections" className="mt-5 flex-1 space-y-1 overflow-y-auto px-3">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const isActive = activeSection === id;
          const count = getCount(id);
          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                onSelect(id);
                onCloseMobile();
              }}
              className={`flex w-full items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                isActive
                  ? 'bg-gradient-to-r from-[#FBE9F3] to-[#F0E5FC] text-[#421F61] shadow-[inset_0_0_0_1px_rgba(192,154,232,0.45)]'
                  : 'text-[#5C4173] hover:bg-[#F7F0FC] hover:text-[#2E1940]'
              }`}
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    isActive ? 'text-[#B44A87]' : 'text-[#8D6CA9]'
                  }`}
                />
                <span className="truncate whitespace-nowrap">{label}</span>
              </span>
              {count !== null && count > 0 && (
                <span className="font-mono text-[11px] font-medium tabular-nums text-[#7C5A99]">
                  {count}
                </span>
              )}
            </button>
          );
        })}

        {/* Saved History */}
        {history.length > 0 && (
          <div className="mt-7 border-t border-[#EBDDF8] pt-5">
            <p className="px-3 text-[11px] font-semibold tracking-wide text-[#84669E]">
              Recent Requests
            </p>
            <div className="mt-2 space-y-1">
              {history.slice(0, 6).map((item) => {
                const isCurrent = analysis?.id === item.id;
                return (
                  <div
                    key={item.id}
                    className={`group flex items-center justify-between gap-1 rounded-lg px-2.5 py-2 text-xs transition ${
                      isCurrent
                        ? 'bg-[#F4ECFC] font-semibold text-[#3C1E57]'
                        : 'text-[#65497C] hover:bg-[#F9F4FD]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onLoadHistory(item);
                        onCloseMobile();
                      }}
                      className="min-w-0 flex-1 truncate text-left"
                      title={item.title}
                    >
                      {item.title}
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteHistory(item.id);
                      }}
                      aria-label={`Delete ${item.title}`}
                      className="rounded p-1 text-[#9E80B6] opacity-70 transition hover:bg-[#FCE8F0] hover:text-[#B42342] hover:opacity-100"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </nav>

      {/* Quiet footer */}
      <div className="border-t border-[#EBDDF8] px-5 py-4 text-xs text-[#7E6196]">
        <p className="font-medium text-[#5A3975]">Clarity before commitment.</p>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="hidden lg:sticky lg:top-0 lg:block lg:h-screen lg:w-64 lg:shrink-0 lg:border-r lg:border-[#E8D9F6] lg:bg-white/75 lg:backdrop-blur-md">
        {navContent}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#2A163A]/25 backdrop-blur-[2px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 h-full w-72 max-w-[85vw] border-r border-[#E8D9F6] bg-[#FFFBFD] shadow-2xl">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
}
