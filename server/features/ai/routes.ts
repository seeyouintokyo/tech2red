import { Router } from 'express';
import { z } from 'zod';
import { getAiConfig, setAiConfig } from './config';

const schema = z.object({ baseUrl: z.string().trim().url(), apiKey: z.string().trim().min(1), model: z.string().trim().min(1) });

export function createAiSettingsRouter() {
  const router = Router();
  router.get('/', (_request, response) => { const config = getAiConfig(); response.json({ baseUrl: config.baseUrl, model: config.model, configured: Boolean(config.baseUrl && config.apiKey && config.model) }); });
  router.put('/', (request, response) => { const config = schema.parse(request.body); setAiConfig(config); response.json({ baseUrl: config.baseUrl, model: config.model, configured: true }); });
  return router;
}
