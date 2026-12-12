import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { ContentDetail } from '../components/content/ContentDetail.tsx';
import { CONTENT_ROUTE } from '../utils/content.utils.ts';
import { ContentPage } from './ContentPage.tsx';

const contents = [
  {
    id: 1,
    title: 'First page',
    body: 'First line\nSecond line',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-02T00:00:00.000Z',
  },
  {
    id: 2,
    title: 'Latest page',
    body: 'Latest body',
    createdAt: '2026-01-02T00:00:00.000Z',
    updatedAt: '2026-01-03T00:00:00.000Z',
  },
];

function renderContentPage(initialEntry: string, response = contents) {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue({
      ok: true,
      json: async () => response,
    }),
  );

  const router = createMemoryRouter(
    [
      {
        path: '/',
        element: <ContentPage />,
        children: [
          {
            index: true,
            element: <p role="status">ページがありません。</p>,
          },
          {
            path: CONTENT_ROUTE,
            element: <ContentDetail />,
          },
          {
            path: '*',
            element: <p>ページを選択しています…</p>,
          },
        ],
      },
    ],
    { initialEntries: [initialEntry] },
  );
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );

  return router;
}

describe('ContentPage', () => {
  it('redirects the root URL to the latest updated content', async () => {
    const router = renderContentPage('/');

    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/content/2');
    });
    expect(
      await screen.findByRole('heading', { name: 'Latest page' }),
    ).toBeVisible();
  });

  it('corrects an invalid ID and notifies the user', async () => {
    const router = renderContentPage('/content/999');

    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/content/2');
    });
    expect(
      await screen.findByText(
        '指定されたページが見つからないため、最新更新ページを表示しています。',
      ),
    ).toBeVisible();
  });

  it('keeps the root route as a list view after mobile back navigation', async () => {
    const router = renderContentPage('/content/1');

    await screen.findByRole('heading', { name: 'First page' });
    fireEvent.click(screen.getByRole('link', { name: '一覧に戻る' }));

    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/');
    });
    expect(screen.getByRole('link', { name: 'First page' })).toBeVisible();
  });

  it('provides compact sidebar collapse and expand controls', async () => {
    renderContentPage('/content/1');

    await screen.findByRole('heading', { name: 'First page' });
    const collapseButton = screen.getByRole('button', {
      name: 'サイドバーを折りたたむ',
    });

    expect(collapseButton).toHaveAttribute('title', 'サイドバーを折りたたむ');
    fireEvent.click(collapseButton);

    const expandButton = screen.getByRole('button', {
      name: 'サイドバーを再表示',
    });
    expect(expandButton).toHaveAttribute('title', 'サイドバーを再表示');
    fireEvent.click(expandButton);
    expect(
      screen.getByRole('button', { name: 'サイドバーを折りたたむ' }),
    ).toBeVisible();
  });

  it('shows the empty state when an invalid ID is requested without content', async () => {
    renderContentPage('/content/999', []);

    expect(await screen.findByText('コンテンツがありません。')).toBeVisible();
    expect(
      screen.queryByText(
        '指定されたページが見つからないため、最新更新ページを表示しています。',
      ),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText('ページを選択してください。'),
    ).not.toBeInTheDocument();
  });
});
