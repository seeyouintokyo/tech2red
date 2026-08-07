import { Router } from 'express';
import { z } from 'zod';
import type { Repository } from '../../repositories/types';
import { asyncRoute } from '../../http';

const settingsSchema = z.object({
  rssHubBaseUrl: z.string().trim().url().refine((value) => ['http:', 'https:'].includes(new URL(value).protocol), '仅支持 HTTP/HTTPS'),
  blockedKeywords: z.array(z.string()).max(100).transform((values) => [...new Set(values.map((value) => value.trim()).filter(Boolean))]),
});

export function createSettingsRouter(repository: Repository) {
  const router = Router();
  router.get('/rss', asyncRoute(async (_request, response) => response.json(await repository.getRssSettings())));
  router.put('/rss', asyncRoute(async (request, response) => response.json(await repository.saveRssSettings(settingsSchema.parse(request.body)))));
  return router;
}
