import { Router } from 'express';
import type { Repository } from '../../repositories/types';
import { draftFromItem } from '../drafts/from-item';
import { asyncRoute } from '../../http';

export function createItemsRouter(repository: Repository) {
  const router = Router();
  router.get('/', asyncRoute(async (_request, response) => response.json(await repository.listItems())));
  router.delete('/:id', asyncRoute(async (request, response) => (await repository.removeItem(Number(request.params.id))) ? response.status(204).end() : response.status(404).json({ error: { code: 'NOT_FOUND', message: '资讯不存在' } })));
  router.post('/:id/card-draft', asyncRoute(async (request, response) => {
    const item = await repository.getItem(Number(request.params.id));
    if (!item) return response.status(404).json({ error: { code: 'NOT_FOUND', message: '资讯不存在' } });
    return response.status(201).json(await repository.createDraft(draftFromItem(item)));
  }));
  return router;
}
