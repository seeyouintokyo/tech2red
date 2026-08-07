import '@testing-library/jest-dom/vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';

import { AppRoutes } from '../../src/app/routes';

describe('application shell', () => {
  it('shows the News to Card navigation', () => {
    render(
      <MemoryRouter initialEntries={['/news']}>
        <AppRoutes />
      </MemoryRouter>,
    );

    expect(screen.getByRole('link', { name: '资讯' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '信源' })).toBeInTheDocument();
  });
});
