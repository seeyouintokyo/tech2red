import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

import { createSqliteRepository } from './sqlite';
import type { Repository } from './types';

let repository: Repository | undefined;

export function getRepository(): Repository {
  if (!repository) {
    const dataDirectory = process.env.DATA_DIR ?? join(process.cwd(), 'data');
    mkdirSync(dataDirectory, { recursive: true });
    repository = createSqliteRepository(join(dataDirectory, 'app.db'));
  }
  return repository;
}

export type { Repository } from './types';
