import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

import { createSqliteRepository } from './sqlite';
import { createPostgresRepository } from './postgres';
import type { Repository } from './types';

let repository: Repository | undefined;

export function getRepository(): Repository {
  if (!repository) {
    if (process.env.DATABASE_URL) {
      repository = createPostgresRepository(process.env.DATABASE_URL);
      return repository;
    }
    const dataDirectory = process.env.DATA_DIR ?? join(process.cwd(), 'data');
    mkdirSync(dataDirectory, { recursive: true });
    repository = createSqliteRepository(join(dataDirectory, 'app.db'), { seedDefaults: process.env.SEED_DEFAULT_SOURCES !== '0' });
  }
  return repository;
}

export type { Repository } from './types';
