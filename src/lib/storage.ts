import type { AnalysisResult } from '../../shared/types';

const CURRENT_KEY = 'clario_active_analysis_v1';
const HISTORY_KEY = 'clario_history_v1';
const MAX_HISTORY = 12;

export function loadActiveAnalysis(): AnalysisResult | null {
  try {
    const raw = localStorage.getItem(CURRENT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AnalysisResult;
    if (!parsed || typeof parsed.originalRequest !== 'string' || !Array.isArray(parsed.coreFields)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveActiveAnalysis(analysis: AnalysisResult | null): void {
  try {
    if (!analysis) {
      localStorage.removeItem(CURRENT_KEY);
      return;
    }
    localStorage.setItem(CURRENT_KEY, JSON.stringify(analysis));
    const history = loadHistory();
    const filtered = history.filter((item) => item.id !== analysis.id);
    const updated = [analysis, ...filtered].slice(0, MAX_HISTORY);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota issues safely
  }
}

export function loadHistory(): AnalysisResult[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as AnalysisResult[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function deleteHistoryItem(id: string): AnalysisResult[] {
  try {
    const updated = loadHistory().filter((item) => item.id !== id);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
    return updated;
  } catch {
    return [];
  }
}
