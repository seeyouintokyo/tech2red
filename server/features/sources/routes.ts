import { Router } from 'express';
import { z } from 'zod';
import type { Repository } from '../../repositories/types';
import { asyncRoute } from '../../http';

const sourceSchema = z.object({
  name: z.string().trim().min(1).max(120),
  type: z.enum(['rss', 'rsshub']),
  source: z.string().trim().min(1).max(2048),
  enabled: z.boolean().default(true),
  pullLimit: z.number().int().min(1).max(100).default(20),
}).superRefine((value, context) => {
  if (value.type === 'rss') {
    try { const url = new URL(value.source); if (!['http:', 'https:'].includes(url.protocol)) throw new Error(); }
    catch { context.addIssue({ code: 'custom', path: ['source'], message: 'RSS 信源必须是 HTTP/HTTPS URL' }); }
  }
});

export function createSourcesRouter(repository: Repository) {
  const router = Router();
  router.get('/', asyncRoute(async (_request, response) => response.json(await repository.listSources())));
  router.post('/', asyncRoute(async (request, response) => response.status(201).json(await repository.createSource(sourceSchema.parse(request.body)))));
  router.put('/:id', asyncRoute(async (request, response) => {
    const source = await repository.updateSource(Number(request.params.id), sourceSchema.parse(request.body));
    return source ? response.json(source) : response.status(404).json({ error: { code: 'NOT_FOUND', message: '信源不存在' } });
  }));
  router.delete('/:id', asyncRoute(async (request, response) => (await repository.deleteSource(Number(request.params.id))) ? response.status(204).end() : response.status(404).json({ error: { code: 'NOT_FOUND', message: '信源不存在' } })));
  return router;
}
