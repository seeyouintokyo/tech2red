import { Router } from 'express';
import type { Repository } from '../../repositories/types';
import { asyncRoute } from '../../http';
import { polishDraft } from '../ai/polish';

export function createDraftsRouter(repository: Repository) {
  const router = Router();
  router.get('/:id', asyncRoute(async (request, response) => {
    const draft = await repository.getDraft(String(request.params.id));
    return draft ? response.json(draft) : response.status(404).json({ error: { code: 'NOT_FOUND', message: '草稿不存在' } });
  }));
  router.post('/:id/ai-polish', asyncRoute(async (request, response) => {
    const draft = await repository.getDraft(String(request.params.id));
    if (!draft) return response.status(404).json({ error: { code: 'NOT_FOUND', message: '草稿不存在' } });
    return response.json(await polishDraft(draft, String(request.body?.style || '专业简洁')));
  }));
  return router;
}
