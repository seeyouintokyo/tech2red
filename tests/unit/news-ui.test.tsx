import '@testing-library/jest-dom/vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { FetchSummary } from '../../src/features/news/FetchSummary';
import { NewsPage } from '../../src/features/news/NewsPage';
import { SettingsPage } from '../../src/features/news/SettingsPage';
import * as api from '../../src/features/news/api';

vi.mock('../../src/features/news/api', () => ({
  listItems: vi.fn(), createDraft: vi.fn(), removeItem: vi.fn(), fetchNews: vi.fn(),
  getRssSettings: vi.fn(), saveRssSettings: vi.fn(), listSources: vi.fn(), createSource: vi.fn(), updateSource: vi.fn(), deleteSource: vi.fn(),
}));

function Location() { return <output>{useLocation().pathname}</output>; }

beforeEach(() => vi.clearAllMocks());

describe('news interface', () => {
  it('creates a draft from 做卡片 and navigates without an AINews control', async () => {
    vi.mocked(api.listItems).mockResolvedValue([{ id: 7, sourceId: 1, sourceName: 'Source', guid: 'g', title: 'Agent News', summary: 'Summary', link: 'https://example.com', pubDate: null, createdAt: '' }]);
    vi.mocked(api.createDraft).mockResolvedValue({ id: 'draft-7' });
    render(<MemoryRouter initialEntries={['/news']}><Routes><Route path="/news" element={<><NewsPage /><Location /></>} /><Route path="/cards/:id" element={<Location />} /></Routes></MemoryRouter>);
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: '做卡片' }));
    expect(api.createDraft).toHaveBeenCalledWith(7);
    expect(await screen.findByText('/cards/draft-7')).toBeInTheDocument();
    expect(screen.queryByText('AINews')).not.toBeInTheDocument();
  });

  it('shows failed sources in a fetch summary', () => {
    render(<FetchSummary summary={{ sources: 2, failed: 1, added: 3, skipped: 1, failures: [{ sourceId: 2, sourceName: 'Broken feed', message: 'timeout' }] }} />);
    expect(screen.getByText(/Broken feed/)).toBeInTheDocument();
    expect(screen.getByText(/timeout/)).toBeInTheDocument();
  });

  it('marks advanced settings as under development without deleting the route', async () => {
    render(<SettingsPage />);
    expect(screen.getByText('更多功能开发中')).toBeInTheDocument();
    expect(screen.getByText(/原有设置逻辑已保留/)).toBeInTheDocument();
    expect(screen.getByLabelText('Base URL')).toBeInTheDocument();
    expect(screen.getByLabelText('API Key')).toBeInTheDocument();
    expect(screen.getByLabelText('模型名称')).toBeInTheDocument();
    expect(screen.queryByText(/mock/i)).not.toBeInTheDocument();
  });
});
