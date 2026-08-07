import { Router } from 'express';
import type { Repository } from '../../repositories/types';
import { fetchAllSources } from './fetch-all';
import { asyncRoute } from '../../http';

export function createRssRouter(repository: Repository, fetchText?: (url: string) => Promise<string>) {
  const router = Router();
  router.post('/', asyncRoute(async (_request, response) => response.json(await fetchAllSources(repository, await repository.getRssSettings(), { fetchText }))));
  return router;
}
