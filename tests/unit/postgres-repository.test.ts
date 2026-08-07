import { describe, expect, it } from 'vitest';
import { createPostgresRepository } from '../../server/repositories/postgres';
import { repositoryContract } from './repository-contract';

describe('Postgres repository', () => {
  it('exports a Postgres repository factory', () => {
    expect(createPostgresRepository).toBeTypeOf('function');
  });

  const databaseUrl = process.env.TEST_DATABASE_URL;
  (databaseUrl ? it : it.skip)('satisfies the shared repository contract', async () => {
    const repository = await createPostgresRepository(databaseUrl!);
    await repositoryContract(repository);
    await repository.close();
  });
});
