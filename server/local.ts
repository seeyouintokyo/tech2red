import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import express from 'express';
import { createApp } from './app';

const app = createApp();
if (process.env.E2E_FIXTURE_FEED === '1') {
  app.get('/test-feed.xml', (_request, response) => response.type('application/rss+xml').send(readFileSync(join(process.cwd(), 'tests/fixtures/feed.xml'), 'utf8')));
}

const distDirectory = join(process.cwd(), 'dist');
if (existsSync(distDirectory)) {
  app.use(express.static(distDirectory));
  app.get('*', (_request, response) => response.sendFile(join(distDirectory, 'index.html')));
}

const port = Number(process.env.PORT ?? 3001);
app.listen(port, () => console.log(`News to Card: http://localhost:${port}`));
