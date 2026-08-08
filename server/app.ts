import express, { type ErrorRequestHandler } from 'express';
import { ZodError } from 'zod';
import type { Repository } from './repositories/types';
import { getRepository } from './repositories';
import { createSourcesRouter } from './features/sources/routes';
import { createRssRouter } from './features/rss/routes';
import { createItemsRouter } from './features/items/routes';
import { createDraftsRouter } from './features/drafts/routes';
import { createSettingsRouter } from './features/settings/routes';

interface AppDependencies { repository?: Repository; fetchText?: (url: string) => Promise<string> }

export function createApp(dependencies: AppDependencies = {}) {
  const repository = dependencies.repository ?? getRepository();
  const app = express();
  app.use(express.json({ limit: '256kb' }));
  app.get('/api/health', (_request, response) => response.json({ ok: true, ai: { mode: process.env.AI_MODE === 'mock' ? 'mock' : 'openai-compatible', configured: process.env.AI_MODE === 'mock' || Boolean(process.env.LLM_BASE_URL && process.env.LLM_API_KEY && process.env.LLM_MODEL), model: process.env.LLM_MODEL || null } }));
  app.use('/api/sources', createSourcesRouter(repository));
  app.use('/api/fetch', createRssRouter(repository, dependencies.fetchText));
  app.use('/api/items', createItemsRouter(repository));
  app.use('/api/drafts', createDraftsRouter(repository));
  app.use('/api/settings', createSettingsRouter(repository));
  app.use('/api', (_request, response) => response.status(404).json({ error: { code: 'NOT_FOUND', message: '接口不存在' } }));
  const errors: ErrorRequestHandler = (error, _request, response, _next) => {
    if (error instanceof ZodError) return response.status(400).json({ error: { code: 'VALIDATION_ERROR', message: error.issues[0]?.message ?? '请求参数错误' } });
    console.error(error);
    return response.status(500).json({ error: { code: 'INTERNAL_ERROR', message: error instanceof Error ? error.message : '服务器错误' } });
  };
  app.use(errors);
  return app;
}
