import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import {
  getConfiguredModel,
  runProjectAnalysis,
  runReconciliationAnalysis,
} from './server/core/geminiEngine.js';
import { applyReconciliation } from './server/core/reconcileEngine.js';
import type { AnalysisResult, ApiErrorResponse } from './shared/types.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MAX_TEXT_LENGTH = 25_000;

const AnalyzeRequestSchema = z.object({
  clientRequest: z.string().trim(),
});

const ReconcileRequestSchema = z.object({
  clientReply: z.string().trim(),
  currentAnalysis: z.record(z.string(), z.unknown()),
});

function mapError(error: unknown): { status: number; payload: ApiErrorResponse } {
  const errObj = error as Error & { code?: string; status?: number };
  const msg = errObj?.message || 'An unexpected error occurred while processing the request.';
  const lower = msg.toLowerCase();

  if (errObj?.code === 'MISSING_API_KEY') {
    return {
      status: 503,
      payload: {
        error: 'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets.',
        code: 'MISSING_API_KEY',
        retryable: false,
      },
    };
  }
  if (errObj?.code === 'TIMEOUT') {
    return {
      status: 504,
      payload: {
        error: 'The AI analysis timed out due to slow response. Please try again.',
        code: 'TIMEOUT',
        retryable: true,
      },
    };
  }
  if (errObj?.code === 'INVALID_JSON') {
    return {
      status: 502,
      payload: {
        error: msg,
        code: 'INVALID_JSON',
        retryable: true,
      },
    };
  }
  if (
    lower.includes('401') ||
    lower.includes('403') ||
    lower.includes('api_key_invalid') ||
    lower.includes('permission_denied')
  ) {
    return {
      status: 403,
      payload: {
        error: 'The configured Gemini API key was rejected. Please verify it in Settings > Secrets.',
        code: 'AUTH_ERROR',
        retryable: false,
      },
    };
  }
  if (lower.includes('429') || lower.includes('resource_exhausted') || lower.includes('quota')) {
    return {
      status: 429,
      payload: {
        error: 'API quota limit reached or model temporarily overloaded. Please wait briefly and try again.',
        code: 'QUOTA_EXCEEDED',
        retryable: true,
      },
    };
  }

  return {
    status: 500,
    payload: {
      error: 'Unable to complete AI analysis right now. Please try again.',
      code: 'MODEL_ERROR',
      retryable: true,
    },
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Basic security headers appropriate for AI Studio iframe preview
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    next();
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      model: getConfiguredModel(),
      configured: Boolean(process.env.GEMINI_API_KEY?.trim()),
    });
  });

  app.post('/api/analyze', async (req: Request, res: Response) => {
    const parsed = AnalyzeRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'Please provide a valid client project request.',
        code: 'INVALID_REQUEST',
        retryable: false,
      } satisfies ApiErrorResponse);
      return;
    }

    const { clientRequest } = parsed.data;
    if (clientRequest.length === 0) {
      res.status(400).json({
        error: 'Please paste a client project request before analyzing.',
        code: 'EMPTY_INPUT',
        retryable: false,
      } satisfies ApiErrorResponse);
      return;
    }
    if (clientRequest.length < 15) {
      res.status(400).json({
        error: 'Please paste a slightly longer request (at least 15 characters) so CLARIO can extract meaningful requirements.',
        code: 'EMPTY_INPUT',
        retryable: false,
      } satisfies ApiErrorResponse);
      return;
    }
    if (clientRequest.length > MAX_TEXT_LENGTH) {
      res.status(400).json({
        error: `Request text exceeds the ${MAX_TEXT_LENGTH.toLocaleString()} character limit.`,
        code: 'INPUT_TOO_LONG',
        retryable: false,
      } satisfies ApiErrorResponse);
      return;
    }

    try {
      const analysis = await runProjectAnalysis(clientRequest);
      res.json(analysis);
    } catch (error) {
      const mapped = mapError(error);
      console.error('[CLARIO] /api/analyze failed:', mapped.payload.code);
      res.status(mapped.status).json(mapped.payload);
    }
  });

  app.post('/api/reconcile', async (req: Request, res: Response) => {
    const parsed = ReconcileRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'Please provide both the current analysis and a client follow-up reply.',
        code: 'INVALID_REQUEST',
        retryable: false,
      } satisfies ApiErrorResponse);
      return;
    }

    const { clientReply, currentAnalysis } = parsed.data;
    if (clientReply.length === 0) {
      res.status(400).json({
        error: 'Please paste the client’s follow-up reply before reconciling.',
        code: 'EMPTY_INPUT',
        retryable: false,
      } satisfies ApiErrorResponse);
      return;
    }
    if (clientReply.length > MAX_TEXT_LENGTH) {
      res.status(400).json({
        error: `Reply text exceeds the ${MAX_TEXT_LENGTH.toLocaleString()} character limit.`,
        code: 'INPUT_TOO_LONG',
        retryable: false,
      } satisfies ApiErrorResponse);
      return;
    }

    const current = currentAnalysis as unknown as AnalysisResult;
    if (!current || typeof current.originalRequest !== 'string' || !Array.isArray(current.coreFields)) {
      res.status(400).json({
        error: 'Missing valid base project analysis. Please analyze a request first.',
        code: 'INVALID_REQUEST',
        retryable: false,
      } satisfies ApiErrorResponse);
      return;
    }

    try {
      const rawReconcile = await runReconciliationAnalysis(current, clientReply);
      const updated = applyReconciliation(current, clientReply, rawReconcile);
      res.json(updated);
    } catch (error) {
      const mapped = mapError(error);
      console.error('[CLARIO] /api/reconcile failed:', mapped.payload.code);
      res.status(mapped.status).json(mapped.payload);
    }
  });

  const isProd = process.env.NODE_ENV === 'production';
  const distDir = path.resolve(__dirname, 'dist');

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CLARIO server running on http://localhost:${PORT} (model: ${getConfiguredModel()})`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start CLARIO server:', err);
  process.exit(1);
});
