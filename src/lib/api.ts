import type { AnalysisResult, ApiErrorResponse } from '../../shared/types';

export interface HealthStatus {
  ok: boolean;
  model: string;
  configured: boolean;
}

export class ClarioApiError extends Error {
  code: ApiErrorResponse['code'];
  retryable: boolean;

  constructor(payload: ApiErrorResponse) {
    super(payload.error);
    this.name = 'ClarioApiError';
    this.code = payload.code;
    this.retryable = payload.retryable;
  }
}

export async function fetchHealth(): Promise<HealthStatus> {
  const res = await fetch('/api/health');
  if (!res.ok) {
    return { ok: false, model: 'gemini-helium', configured: false };
  }
  return res.json() as Promise<HealthStatus>;
}

export async function analyzeClientRequest(clientRequest: string): Promise<AnalysisResult> {
  const res = await fetch('/api/analyze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ clientRequest }),
  });

  const data = await res.json();
  if (!res.ok) {
    throw new ClarioApiError(
      data as ApiErrorResponse
    );
  }
  return data as AnalysisResult;
}

export async function reconcileClientReply(
  currentAnalysis: AnalysisResult,
  clientReply: string
): Promise<AnalysisResult> {
  const res = await fetch('/api/reconcile', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ currentAnalysis, clientReply }),
  });

  const data = await res.json();
  if (!res.ok) {
    throw new ClarioApiError(
      data as ApiErrorResponse
    );
  }
  return data as AnalysisResult;
}
