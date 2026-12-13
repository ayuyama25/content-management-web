import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  act,
  fireEvent,
  render,
  renderHook,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { StrictMode } from 'react';
import type { ReactNode } from 'react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ContentDetail } from '../components/content/ContentDetail.tsx';
import { useContentEditor } from '../hooks/useContentEditor.ts';
import { contentsQueryKey } from '../lib/queryKeys.ts';
import type { ContentResponse } from '../types/content.types.ts';
import { CONTENT_ROUTE, NEW_CONTENT_ROUTE } from '../utils/content.utils.ts';
import { ContentPage } from './ContentPage.tsx';

const contents: ContentResponse[] = [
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

const threeContents: ContentResponse[] = [
  ...contents,
  {
    id: 3,
    title: 'Newest page',
    body: 'Newest body',
    createdAt: '2026-01-03T00:00:00.000Z',
    updatedAt: '2026-01-04T00:00:00.000Z',
  },
];

function renderContentPage(
  initialEntry: string,
  response = contents,
  strictMode = false,
  postFailure: 'unknown' | 'unknown-refresh-fails' | undefined = undefined,
  deleteFailure:
    | 'clear'
    | 'unknown'
    | 'unknown-deleted'
    | 'unknown-refresh-fails'
    | undefined = undefined,
) {
  let serverContents = [...response];
  let postResultUnknown = false;
  let deleteResultUnknown = false;
  vi.stubGlobal(
    'fetch',
    vi.fn().mockImplementation(async (input, init) => {
      if (init?.method === 'POST') {
        if (postFailure?.startsWith('unknown')) {
          postResultUnknown = true;
          throw new TypeError('Network failure');
        }
        const payload = JSON.parse(String(init.body)) as {
          title: string;
          body: string;
        };
        const createdContent: ContentResponse = {
          id: 3,
          ...payload,
          createdAt: '2026-01-05T00:00:00.000Z',
          updatedAt: '2026-01-05T00:00:00.000Z',
        };
        serverContents = [...serverContents, createdContent];
        return { ok: true, json: async () => createdContent };
      }

      if (init?.method === 'PUT') {
        const payload = JSON.parse(String(init.body)) as {
          title: string;
          body: string;
        };
        const contentId = Number(String(input).match(/\/content\/(\d+)$/)?.[1]);
        const currentContent = serverContents.find(
          (content) => content.id === contentId,
        );
        if (currentContent) {
          serverContents = serverContents.map((content) =>
            content.id === currentContent.id
              ? {
                  ...content,
                  ...payload,
                  updatedAt: '2026-01-04T00:00:00.000Z',
                }
              : content,
          );
          return {
            ok: true,
            json: async () =>
              serverContents.find((content) => content.id === contentId),
          };
        }
      }

      if (init?.method === 'DELETE') {
        if (deleteFailure === 'clear') {
          return { ok: false, status: 403, json: async () => ({}) };
        }
        if (deleteFailure?.startsWith('unknown')) {
          deleteResultUnknown = true;
          const contentId = Number(
            String(input).match(/\/content\/(\d+)$/)?.[1],
          );
          if (deleteFailure === 'unknown-deleted') {
            serverContents = serverContents.filter(
              (content) => content.id !== contentId,
            );
          }
          if (deleteFailure !== 'unknown-refresh-fails') {
            throw new TypeError('Delete network failure');
          }
          throw new TypeError('Delete refresh failure');
        }

        const contentId = Number(String(input).match(/\/content\/(\d+)$/)?.[1]);
        serverContents = serverContents.filter(
          (content) => content.id !== contentId,
        );
        return {
          ok: true,
          status: 204,
          json: async () => {
            throw new Error('204 responses must not be parsed as JSON');
          },
        };
      }

      if (postResultUnknown && postFailure === 'unknown-refresh-fails') {
        throw new TypeError('Refresh failed');
      }
      if (deleteResultUnknown && deleteFailure === 'unknown-refresh-fails') {
        throw new TypeError('Delete refresh failed');
      }

      return { ok: true, json: async () => serverContents };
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
            path: NEW_CONTENT_ROUTE,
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

  const app = (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  );
  render(strictMode ? <StrictMode>{app}</StrictMode> : app);

  return router;
}

describe('ContentPage', () => {
  it('creates a new content with both fields and switches to view mode', async () => {
    const router = renderContentPage('/content/1', contents, true);

    await screen.findByRole('heading', { name: 'First page' });
    fireEvent.click(
      within(
        screen.getByRole('navigation', { name: 'コンテンツ一覧' }),
      ).getByRole('button', { name: 'Edit' }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'New Page' }));

    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/content/new');
    });
    const titleInput = await screen.findByRole('textbox', { name: 'タイトル' });
    const bodyInput = screen.getByRole('textbox', { name: '本文' });
    expect(titleInput).toHaveFocus();
    expect(titleInput).toHaveAttribute('placeholder', 'タイトルを入力');
    expect(bodyInput).toHaveAttribute('placeholder', '本文を入力');
    expect(screen.getByRole('link', { name: '新しいページ' })).toBeVisible();

    fireEvent.change(titleInput, { target: { value: 'Created page' } });
    fireEvent.change(bodyInput, {
      target: { value: 'Created body content' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/content/3');
    });
    expect(
      await screen.findByRole('heading', { name: 'Created page' }),
    ).toBeVisible();
    expect(screen.getByText('Created body content')).toBeVisible();
    expect(await screen.findByText('保存しました')).toBeVisible();
    expect(
      screen.queryByRole('button', { name: '編集を続ける' }),
    ).not.toBeInTheDocument();
    expect(
      within(
        screen.getByRole('navigation', { name: 'コンテンツ一覧' }),
      ).getByRole('button', { name: 'Edit' }),
    ).toBeEnabled();
    await waitFor(() =>
      expect(
        screen.getByRole('link', { name: 'First page' }),
      ).not.toHaveAttribute('aria-disabled', 'true'),
    );
    fireEvent.click(screen.getByRole('link', { name: 'First page' }));
    expect(
      await screen.findByRole('heading', { name: 'First page' }),
    ).toBeVisible();
    expect(
      screen.queryByRole('button', { name: '編集を続ける' }),
    ).not.toBeInTheDocument();
    const cleanEvent = new Event('beforeunload', { cancelable: true });
    fireEvent(window, cleanEvent);
    expect(cleanEvent.defaultPrevented).toBe(false);
  });

  it('moves focus from title to body and then the creation actions with Tab', async () => {
    const user = userEvent.setup();
    renderContentPage('/content/1');

    await screen.findByRole('heading', { name: 'First page' });
    fireEvent.click(
      within(
        screen.getByRole('navigation', { name: 'コンテンツ一覧' }),
      ).getByRole('button', { name: 'Edit' }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'New Page' }));

    const titleInput = await screen.findByRole('textbox', { name: 'タイトル' });
    const bodyInput = screen.getByRole('textbox', { name: '本文' });
    expect(titleInput).toHaveFocus();
    await user.tab();
    expect(bodyInput).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus();
  });

  it('switches the sidebar into and out of list editing mode', async () => {
    renderContentPage('/content/1');

    const titleRegion = await screen.findByRole('region', { name: 'タイトル' });
    fireEvent.click(within(titleRegion).getByRole('button', { name: 'Edit' }));
    fireEvent.change(within(titleRegion).getByRole('textbox'), {
      target: { value: 'Draft before list edit' },
    });

    const navigation = screen.getByRole('navigation', {
      name: 'コンテンツ一覧',
    });
    fireEvent.click(within(navigation).getByRole('button', { name: 'Edit' }));
    fireEvent.click(screen.getByRole('button', { name: '変更を破棄' }));
    expect(
      screen.queryByDisplayValue('Draft before list edit'),
    ).not.toBeInTheDocument();
    expect(
      within(navigation).getByRole('button', { name: 'New Page' }),
    ).toBeVisible();

    fireEvent.click(within(navigation).getByRole('button', { name: 'Done' }));
    expect(
      within(navigation).getByRole('button', { name: 'Edit' }),
    ).toBeVisible();
  });

  it('cancels a draft and restores the page selected before creation', async () => {
    const router = renderContentPage('/content/1');

    await screen.findByRole('heading', { name: 'First page' });
    fireEvent.click(
      within(
        screen.getByRole('navigation', { name: 'コンテンツ一覧' }),
      ).getByRole('button', { name: 'Edit' }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'New Page' }));
    await screen.findByRole('textbox', { name: 'タイトル' });
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/content/1');
    });
    expect(
      await screen.findByRole('heading', { name: 'First page' }),
    ).toBeVisible();
    expect(
      screen.queryByRole('button', { name: '編集を続ける' }),
    ).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('link', { name: 'Latest page' }));
    expect(
      await screen.findByRole('heading', { name: 'Latest page' }),
    ).toBeVisible();
    expect(
      screen.queryByRole('button', { name: '編集を続ける' }),
    ).not.toBeInTheDocument();
  });

  it('confirms before discarding changed draft input', async () => {
    const router = renderContentPage('/content/1');

    await screen.findByRole('heading', { name: 'First page' });
    fireEvent.click(
      within(
        screen.getByRole('navigation', { name: 'コンテンツ一覧' }),
      ).getByRole('button', { name: 'Edit' }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'New Page' }));
    const titleInput = await screen.findByRole('textbox', { name: 'タイトル' });
    fireEvent.change(titleInput, { target: { value: 'Draft title' } });
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(screen.getByRole('button', { name: '作成を続ける' })).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: '作成を続ける' }));
    expect(titleInput).toHaveValue('Draft title');

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    fireEvent.click(screen.getByRole('button', { name: '作成を取り消す' }));
    await waitFor(() =>
      expect(router.state.location.pathname).toBe('/content/1'),
    );
    fireEvent.click(screen.getByRole('link', { name: 'Latest page' }));
    expect(
      await screen.findByRole('heading', { name: 'Latest page' }),
    ).toBeVisible();
    expect(
      screen.queryByRole('button', { name: '編集を続ける' }),
    ).not.toBeInTheDocument();
    const cleanEvent = new Event('beforeunload', { cancelable: true });
    fireEvent(window, cleanEvent);
    expect(cleanEvent.defaultPrevented).toBe(false);
  });

  it('protects draft input when returning to the page selected before creation', async () => {
    const router = renderContentPage('/content/1');

    await screen.findByRole('heading', { name: 'First page' });
    fireEvent.click(
      within(
        screen.getByRole('navigation', { name: 'コンテンツ一覧' }),
      ).getByRole('button', { name: 'Edit' }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'New Page' }));
    const titleInput = await screen.findByRole('textbox', { name: 'タイトル' });
    fireEvent.change(titleInput, { target: { value: 'Draft before return' } });

    fireEvent.click(screen.getByRole('link', { name: 'First page' }));
    expect(screen.getByRole('button', { name: '編集を続ける' })).toBeVisible();
    expect(router.state.location.pathname).toBe('/content/new');
    expect(titleInput).toHaveValue('Draft before return');

    fireEvent.click(screen.getByRole('button', { name: '変更を破棄' }));
    await waitFor(() =>
      expect(router.state.location.pathname).toBe('/content/1'),
    );
    expect(
      await screen.findByRole('heading', { name: 'First page' }),
    ).toBeVisible();
  });

  it('does not prompt when leaving an unchanged creation session', async () => {
    const router = renderContentPage('/content/1');

    await screen.findByRole('heading', { name: 'First page' });
    fireEvent.click(
      within(
        screen.getByRole('navigation', { name: 'コンテンツ一覧' }),
      ).getByRole('button', { name: 'Edit' }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'New Page' }));
    await screen.findByRole('textbox', { name: 'タイトル' });

    fireEvent.click(screen.getByRole('link', { name: 'Latest page' }));
    expect(
      await screen.findByRole('heading', { name: 'Latest page' }),
    ).toBeVisible();
    expect(
      screen.queryByRole('button', { name: '編集を続ける' }),
    ).not.toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/content/2');
  });

  it('protects draft input when selecting a different page during creation', async () => {
    const router = renderContentPage('/content/1');

    await screen.findByRole('heading', { name: 'First page' });
    fireEvent.click(
      within(
        screen.getByRole('navigation', { name: 'コンテンツ一覧' }),
      ).getByRole('button', { name: 'Edit' }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'New Page' }));
    const titleInput = await screen.findByRole('textbox', { name: 'タイトル' });
    fireEvent.change(titleInput, { target: { value: 'Draft before switch' } });

    fireEvent.click(screen.getByRole('link', { name: 'Latest page' }));
    expect(screen.getByRole('button', { name: '編集を続ける' })).toBeVisible();
    expect(router.state.location.pathname).toBe('/content/new');
    expect(titleInput).toHaveValue('Draft before switch');

    fireEvent.click(screen.getByRole('button', { name: '変更を破棄' }));
    expect(
      await screen.findByRole('heading', { name: 'Latest page' }),
    ).toBeVisible();
  });

  it('redirects a direct new-content URL when there is no draft session', async () => {
    const router = renderContentPage('/content/new');

    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/content/2');
    });
  });

  it('deletes a selected page after confirmation and selects the next page', async () => {
    const router = renderContentPage('/content/1');

    await screen.findByRole('heading', { name: 'First page' });
    fireEvent.click(
      within(
        screen.getByRole('navigation', { name: 'コンテンツ一覧' }),
      ).getByRole('button', { name: 'Edit' }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'First pageを削除' }));

    expect(
      screen.getByRole('heading', { name: 'ページを削除しますか？' }),
    ).toBeVisible();
    expect(
      screen
        .getByRole('heading', { name: 'ページを削除しますか？' })
        .closest('dialog'),
    ).toHaveAttribute('aria-describedby', 'confirm-dialog-message');
    const fetchMock = vi.mocked(fetch);
    expect(
      fetchMock.mock.calls.filter(([, init]) => init?.method === 'DELETE'),
    ).toHaveLength(0);
    fireEvent.click(screen.getByRole('button', { name: '削除' }));

    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/content/2');
    });
    expect(
      fetchMock.mock.calls.filter(([, init]) => init?.method === 'DELETE'),
    ).toHaveLength(1);
    expect(
      await screen.findByRole('heading', { name: 'Latest page' }),
    ).toBeVisible();
    expect(screen.getByRole('button', { name: 'Done' })).toBeVisible();
    expect(await screen.findByText('削除しました')).toBeVisible();
  });

  it('keeps the deletion target selection without showing an invalid ID notice', async () => {
    const router = renderContentPage('/content/1', threeContents);

    await screen.findByRole('heading', { name: 'First page' });
    fireEvent.click(
      within(
        screen.getByRole('navigation', { name: 'コンテンツ一覧' }),
      ).getByRole('button', { name: 'Edit' }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'First pageを削除' }));
    fireEvent.click(await screen.findByRole('button', { name: '削除' }));

    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/content/2');
    });
    expect(await screen.findByText('削除しました')).toBeVisible();
    expect(
      screen.queryByText(
        '指定されたページが見つからないため、最新更新ページを表示しています。',
      ),
    ).not.toBeInTheDocument();
    expect(
      await screen.findByRole('heading', { name: 'Latest page' }),
    ).toBeVisible();
  });

  it('does not delete when the confirmation is cancelled', async () => {
    renderContentPage('/content/1');

    await screen.findByRole('heading', { name: 'First page' });
    fireEvent.click(
      within(
        screen.getByRole('navigation', { name: 'コンテンツ一覧' }),
      ).getByRole('button', { name: 'Edit' }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'First pageを削除' }));
    fireEvent.click(screen.getByRole('button', { name: 'キャンセル' }));

    expect(
      screen.queryByRole('heading', { name: 'ページを削除しますか？' }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'First page' })).toBeVisible();
    expect(
      vi
        .mocked(fetch)
        .mock.calls.filter(([, init]) => init?.method === 'DELETE'),
    ).toHaveLength(0);
  });

  it('selects an unselected page before opening its delete confirmation', async () => {
    const router = renderContentPage('/content/1');

    await screen.findByRole('heading', { name: 'First page' });
    fireEvent.click(
      within(
        screen.getByRole('navigation', { name: 'コンテンツ一覧' }),
      ).getByRole('button', { name: 'Edit' }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Latest pageを削除' }));

    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/content/2');
    });
    expect(
      await screen.findByRole('heading', { name: 'Latest page' }),
    ).toBeVisible();
    expect(
      screen.getByRole('heading', { name: 'ページを削除しますか？' }),
    ).toBeVisible();
    expect(
      vi
        .mocked(fetch)
        .mock.calls.filter(([, init]) => init?.method === 'DELETE'),
    ).toHaveLength(0);

    fireEvent.click(screen.getByRole('button', { name: 'キャンセル' }));
    expect(router.state.location.pathname).toBe('/content/2');
    expect(screen.getByRole('heading', { name: 'Latest page' })).toBeVisible();
  });

  it('preserves state and does not retry automatically after a clear delete failure', async () => {
    const router = renderContentPage(
      '/content/1',
      contents,
      false,
      undefined,
      'clear',
    );

    await screen.findByRole('heading', { name: 'First page' });
    fireEvent.click(
      within(
        screen.getByRole('navigation', { name: 'コンテンツ一覧' }),
      ).getByRole('button', { name: 'Edit' }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'First pageを削除' }));
    fireEvent.click(screen.getByRole('button', { name: '削除' }));

    expect(
      await screen.findByText('削除に失敗しました。再試行してください。'),
    ).toBeVisible();
    expect(router.state.location.pathname).toBe('/content/1');
    expect(screen.getByRole('heading', { name: 'First page' })).toBeVisible();
  });

  it('checks the list after an unknown delete result without sending DELETE again', async () => {
    const router = renderContentPage(
      '/content/1',
      contents,
      false,
      undefined,
      'unknown-deleted',
    );

    await screen.findByRole('heading', { name: 'First page' });
    fireEvent.click(
      within(
        screen.getByRole('navigation', { name: 'コンテンツ一覧' }),
      ).getByRole('button', { name: 'Edit' }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'First pageを削除' }));
    fireEvent.click(screen.getByRole('button', { name: '削除' }));

    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/content/2');
    });
    expect(await screen.findByText('対象ページは削除済みです。')).toBeVisible();
    expect(screen.queryByText('削除しました')).not.toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Latest pageを削除' }),
    ).not.toHaveTextContent('First page');
    expect(
      vi
        .mocked(fetch)
        .mock.calls.filter(([, init]) => init?.method === 'DELETE'),
    ).toHaveLength(1);
  });

  it('keeps the page when deletion remains unconfirmed', async () => {
    renderContentPage('/content/1', contents, false, undefined, 'unknown');

    await screen.findByRole('heading', { name: 'First page' });
    fireEvent.click(
      within(
        screen.getByRole('navigation', { name: 'コンテンツ一覧' }),
      ).getByRole('button', { name: 'Edit' }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'First pageを削除' }));
    fireEvent.click(screen.getByRole('button', { name: '削除' }));

    expect(
      await screen.findByText(
        '削除結果を確認できません。対象ページを確認してから再試行してください。',
      ),
    ).toBeVisible();
    expect(screen.getByRole('heading', { name: 'First page' })).toBeVisible();
    expect(
      screen.queryByRole('button', { name: '削除を再試行' }),
    ).not.toBeInTheDocument();
    expect(
      vi
        .mocked(fetch)
        .mock.calls.filter(([, init]) => init?.method === 'DELETE'),
    ).toHaveLength(1);
  });

  it('blocks deletion until the list can be refreshed after an unknown result', async () => {
    renderContentPage(
      '/content/1',
      contents,
      false,
      undefined,
      'unknown-refresh-fails',
    );

    await screen.findByRole('heading', { name: 'First page' });
    fireEvent.click(
      within(
        screen.getByRole('navigation', { name: 'コンテンツ一覧' }),
      ).getByRole('button', { name: 'Edit' }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'First pageを削除' }));
    fireEvent.click(screen.getByRole('button', { name: '削除' }));

    expect(
      await screen.findByText(
        '一覧の再取得に失敗しました。時間をおいて再度お試しください。',
      ),
    ).toBeVisible();
    expect(screen.getByRole('button', { name: '一覧を再取得' })).toBeVisible();
    expect(
      screen.getByRole('button', { name: 'First pageを削除' }),
    ).toBeDisabled();
  });

  it('shows the empty state after deleting the last page', async () => {
    const router = renderContentPage('/content/1', [contents[0]]);

    await screen.findByRole('heading', { name: 'First page' });
    fireEvent.click(
      within(
        screen.getByRole('navigation', { name: 'コンテンツ一覧' }),
      ).getByRole('button', { name: 'Edit' }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'First pageを削除' }));
    fireEvent.click(screen.getByRole('button', { name: '削除' }));

    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/');
    });
    expect(await screen.findByText('ページがありません。')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Done' })).toBeVisible();
  });

  it('keeps the draft and prevents automatic retry when POST result is unknown', async () => {
    const router = renderContentPage('/content/1', contents, false, 'unknown');

    await screen.findByRole('heading', { name: 'First page' });
    fireEvent.click(
      within(
        screen.getByRole('navigation', { name: 'コンテンツ一覧' }),
      ).getByRole('button', { name: 'Edit' }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'New Page' }));
    const titleInput = await screen.findByRole('textbox', { name: 'タイトル' });
    const bodyInput = screen.getByRole('textbox', { name: '本文' });
    fireEvent.change(titleInput, { target: { value: 'Unknown result' } });
    fireEvent.change(bodyInput, { target: { value: 'Unknown body' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(
      await screen.findByText(
        '登録結果を確認できません。作成済みの可能性があるため、一覧を確認してから再試行してください。',
      ),
    ).toBeVisible();
    expect(router.state.location.pathname).toBe('/content/new');
    expect(titleInput).toHaveValue('Unknown result');
    expect(bodyInput).toHaveValue('Unknown body');

    const fetchMock = vi.mocked(fetch);
    const postCount = fetchMock.mock.calls.filter(
      ([, init]) => init?.method === 'POST',
    ).length;
    fireEvent.click(screen.getByRole('button', { name: '一覧を再取得' }));
    await waitFor(() => {
      expect(
        fetchMock.mock.calls.filter(([, init]) => init?.method === 'POST')
          .length,
      ).toBe(postCount);
    });
  });

  it('keeps the draft when the automatic result-check GET fails', async () => {
    const router = renderContentPage(
      '/content/1',
      contents,
      false,
      'unknown-refresh-fails',
    );

    await screen.findByRole('heading', { name: 'First page' });
    fireEvent.click(
      within(
        screen.getByRole('navigation', { name: 'コンテンツ一覧' }),
      ).getByRole('button', { name: 'Edit' }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'New Page' }));
    const titleInput = await screen.findByRole('textbox', { name: 'タイトル' });
    const bodyInput = screen.getByRole('textbox', { name: '本文' });
    fireEvent.change(titleInput, { target: { value: 'Unknown refresh' } });
    fireEvent.change(bodyInput, { target: { value: 'Unknown refresh body' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(
      await screen.findByText(
        '一覧の再取得に失敗しました。時間をおいて再度お試しください。',
      ),
    ).toBeVisible();
    expect(router.state.location.pathname).toBe('/content/new');
    expect(titleInput).toHaveValue('Unknown refresh');
    expect(bodyInput).toHaveValue('Unknown refresh body');
    expect(screen.getByRole('button', { name: '保存を再試行' })).toBeDisabled();
  });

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
    await waitFor(
      () => {
        expect(
          screen.queryByText(
            '指定されたページが見つからないため、最新更新ページを表示しています。',
          ),
        ).not.toBeInTheDocument();
      },
      { timeout: 3000 },
    );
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

  it('switches detail and focus with the list arrow keys', async () => {
    renderContentPage('/content/1');

    await screen.findByRole('heading', { name: 'First page' });
    const firstItem = screen.getByRole('link', { name: 'First page' });
    firstItem.focus();
    fireEvent.keyDown(firstItem, { key: 'ArrowDown' });

    expect(
      await screen.findByRole('heading', { name: 'Latest page' }),
    ).toBeVisible();
    expect(screen.getByRole('link', { name: 'Latest page' })).toHaveFocus();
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

  it('uses icon actions and hides normal validation guidance', async () => {
    renderContentPage('/content/1');
    const titleRegion = await screen.findByRole('region', { name: 'タイトル' });
    const bodyRegion = screen.getByRole('region', { name: '本文' });

    expect(
      within(titleRegion).getByRole('button', { name: 'Edit' }),
    ).toHaveAttribute('title', '編集');
    expect(within(titleRegion).getByText('Edit')).toBeVisible();
    expect(titleRegion).not.toHaveTextContent('入力可能');
    expect(titleRegion).not.toHaveTextContent('文字');
    expect(bodyRegion).not.toHaveTextContent('入力可能');
    expect(bodyRegion).not.toHaveTextContent('文字');

    fireEvent.click(within(titleRegion).getByRole('button', { name: 'Edit' }));
    expect(within(titleRegion).getByRole('textbox')).toHaveAttribute(
      'placeholder',
      'タイトルを入力',
    );
    expect(within(bodyRegion).queryByRole('textbox')).not.toBeInTheDocument();
    expect(
      within(titleRegion).getByRole('button', { name: 'Save' }),
    ).toHaveAttribute('title', '保存');
    expect(
      within(titleRegion).getByRole('button', { name: 'Cancel' }),
    ).toHaveAttribute('title', 'キャンセル');
    expect(within(titleRegion).getByText('Save')).toBeVisible();
    expect(within(titleRegion).getByText('Cancel')).toBeVisible();
    expect(
      within(titleRegion).queryByRole('button', { name: 'Edit' }),
    ).not.toBeInTheDocument();
    expect(titleRegion).not.toHaveTextContent('入力可能');
  });

  it('saves title and then body with the latest saved title', async () => {
    const router = renderContentPage('/content/1');
    const titleRegion = await screen.findByRole('region', { name: 'タイトル' });
    const bodyRegion = screen.getByRole('region', { name: '本文' });

    fireEvent.click(within(titleRegion).getByRole('button', { name: 'Edit' }));
    fireEvent.change(within(titleRegion).getByRole('textbox'), {
      target: { value: 'Updated title' },
    });
    fireEvent.click(within(bodyRegion).getByRole('button', { name: 'Edit' }));
    fireEvent.change(within(bodyRegion).getByRole('textbox'), {
      target: { value: 'Updated body text' },
    });

    fireEvent.click(within(titleRegion).getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(screen.getByText('保存しました')).toBeVisible());
    fireEvent.click(within(bodyRegion).getByRole('button', { name: 'Save' }));

    await waitFor(() => expect(screen.getByText('保存しました')).toBeVisible());
    const fetchMock = vi.mocked(fetch);
    expect(JSON.parse(String(fetchMock.mock.calls[1][1]?.body))).toEqual({
      title: 'Updated title',
      body: 'First line\nSecond line',
    });
    expect(JSON.parse(String(fetchMock.mock.calls[2][1]?.body))).toEqual({
      title: 'Updated title',
      body: 'Updated body text',
    });
    expect(screen.getByRole('link', { name: 'Updated title' })).toBeVisible();
    expect(router.state.location.pathname).toBe('/content/1');
  });

  it('saves body and then title with the latest saved body', async () => {
    renderContentPage('/content/1');
    const titleRegion = await screen.findByRole('region', { name: 'タイトル' });
    const bodyRegion = screen.getByRole('region', { name: '本文' });

    fireEvent.click(within(bodyRegion).getByRole('button', { name: 'Edit' }));
    fireEvent.change(within(bodyRegion).getByRole('textbox'), {
      target: { value: 'Updated body text' },
    });
    fireEvent.click(within(titleRegion).getByRole('button', { name: 'Edit' }));
    fireEvent.change(within(titleRegion).getByRole('textbox'), {
      target: { value: 'Updated title' },
    });

    fireEvent.click(within(bodyRegion).getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(screen.getByText('保存しました')).toBeVisible());
    fireEvent.click(within(titleRegion).getByRole('button', { name: 'Save' }));

    await waitFor(() => expect(screen.getByText('保存しました')).toBeVisible());
    const fetchMock = vi.mocked(fetch);
    expect(JSON.parse(String(fetchMock.mock.calls[2][1]?.body))).toEqual({
      title: 'Updated title',
      body: 'Updated body text',
    });
  });

  it('keeps editing state on same-page reselect and layout operations', async () => {
    renderContentPage('/content/1');
    const titleRegion = await screen.findByRole('region', { name: 'タイトル' });

    fireEvent.click(within(titleRegion).getByRole('button', { name: 'Edit' }));
    fireEvent.change(within(titleRegion).getByRole('textbox'), {
      target: { value: 'Draft title' },
    });
    fireEvent.click(screen.getByRole('link', { name: 'First page' }));
    expect(within(titleRegion).getByRole('textbox')).toHaveValue('Draft title');

    fireEvent.click(
      screen.getByRole('button', { name: 'サイドバーを折りたたむ' }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'サイドバーを再表示' }));
    expect(within(titleRegion).getByRole('textbox')).toHaveValue('Draft title');
  });

  it('cancels a blocked page switch without losing the draft', async () => {
    renderContentPage('/content/1');
    const titleRegion = await screen.findByRole('region', { name: 'タイトル' });

    fireEvent.click(within(titleRegion).getByRole('button', { name: 'Edit' }));
    fireEvent.change(within(titleRegion).getByRole('textbox'), {
      target: { value: 'Draft title' },
    });
    fireEvent.click(screen.getByRole('link', { name: 'Latest page' }));

    expect(screen.getByRole('button', { name: '編集を続ける' })).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: '編集を続ける' }));
    expect(within(titleRegion).getByRole('textbox')).toHaveValue('Draft title');
  });

  it('enables beforeunload only while input is unsaved', async () => {
    renderContentPage('/content/1');
    const titleRegion = await screen.findByRole('region', { name: 'タイトル' });
    fireEvent.click(within(titleRegion).getByRole('button', { name: 'Edit' }));
    const input = within(titleRegion).getByRole('textbox');

    fireEvent.change(input, { target: { value: 'Draft title' } });
    const dirtyEvent = new Event('beforeunload', { cancelable: true });
    fireEvent(window, dirtyEvent);
    expect(dirtyEvent.defaultPrevented).toBe(true);

    fireEvent.change(input, { target: { value: 'First page' } });
    const cleanEvent = new Event('beforeunload', { cancelable: true });
    fireEvent(window, cleanEvent);
    expect(cleanEvent.defaultPrevented).toBe(false);
  });

  it('discards editing state when selecting another page', async () => {
    renderContentPage('/content/1');
    const titleRegion = await screen.findByRole('region', { name: 'タイトル' });

    fireEvent.click(within(titleRegion).getByRole('button', { name: 'Edit' }));
    fireEvent.change(within(titleRegion).getByRole('textbox'), {
      target: { value: 'Draft title' },
    });
    fireEvent.click(screen.getByRole('link', { name: 'Latest page' }));
    fireEvent.click(screen.getByRole('button', { name: '変更を破棄' }));

    expect(
      await screen.findByRole('heading', { name: 'Latest page' }),
    ).toBeVisible();
    expect(screen.queryByDisplayValue('Draft title')).not.toBeInTheDocument();
  });

  it('does not restore discarded editing state after returning to a page', async () => {
    renderContentPage('/content/1');
    const titleRegion = await screen.findByRole('region', { name: 'タイトル' });

    fireEvent.click(within(titleRegion).getByRole('button', { name: 'Edit' }));
    fireEvent.change(within(titleRegion).getByRole('textbox'), {
      target: { value: 'Draft title' },
    });
    fireEvent.click(screen.getByRole('link', { name: 'Latest page' }));
    fireEvent.click(screen.getByRole('button', { name: '変更を破棄' }));
    await screen.findByRole('heading', { name: 'Latest page' });
    fireEvent.click(screen.getByRole('link', { name: 'First page' }));

    expect(
      await screen.findByRole('heading', { name: 'First page' }),
    ).toBeVisible();
    expect(screen.queryByDisplayValue('Draft title')).not.toBeInTheDocument();
  });

  it('keeps editing state when returning from the mobile list', async () => {
    renderContentPage('/content/1');
    const titleRegion = await screen.findByRole('region', { name: 'タイトル' });

    fireEvent.click(within(titleRegion).getByRole('button', { name: 'Edit' }));
    fireEvent.change(within(titleRegion).getByRole('textbox'), {
      target: { value: 'Draft title' },
    });
    fireEvent.click(screen.getByRole('link', { name: '一覧に戻る' }));
    await waitFor(() =>
      expect(screen.getByRole('link', { name: 'First page' })).toBeVisible(),
    );
    fireEvent.click(screen.getByRole('link', { name: 'First page' }));

    expect(await screen.findByDisplayValue('Draft title')).toBeVisible();
    expect(
      screen.queryByRole('button', { name: '編集を続ける' }),
    ).not.toBeInTheDocument();
  });

  it('protects unsaved input during browser history navigation', async () => {
    const router = renderContentPage('/content/1');
    await screen.findByRole('heading', { name: 'First page' });

    await act(async () => {
      await router.navigate('/content/2');
    });
    const titleRegion = await screen.findByRole('region', { name: 'タイトル' });
    fireEvent.click(within(titleRegion).getByRole('button', { name: 'Edit' }));
    fireEvent.change(within(titleRegion).getByRole('textbox'), {
      target: { value: 'History draft' },
    });

    await act(async () => {
      await router.navigate(-1);
    });

    expect(router.state.location.pathname).toBe('/content/2');
    expect(screen.getByRole('button', { name: '編集を続ける' })).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: '編集を続ける' }));
    expect(router.state.location.pathname).toBe('/content/2');
    expect(within(titleRegion).getByRole('textbox')).toHaveValue(
      'History draft',
    );

    await act(async () => {
      await router.navigate(-1);
    });
    expect(screen.getByRole('button', { name: '編集を続ける' })).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: '変更を破棄' }));
    await waitFor(() =>
      expect(router.state.location.pathname).toBe('/content/1'),
    );
    expect(
      await screen.findByRole('heading', { name: 'First page' }),
    ).toBeVisible();

    await act(async () => {
      await router.navigate(1);
    });
    expect(
      await screen.findByRole('heading', { name: 'Latest page' }),
    ).toBeVisible();
  });

  it('protects creation input during repeated browser history navigation', async () => {
    const router = renderContentPage('/content/1');
    await screen.findByRole('heading', { name: 'First page' });

    await act(async () => {
      await router.navigate('/content/2');
    });
    await screen.findByRole('heading', { name: 'Latest page' });
    fireEvent.click(
      within(
        screen.getByRole('navigation', { name: 'コンテンツ一覧' }),
      ).getByRole('button', { name: 'Edit' }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'New Page' }));
    const titleInput = await screen.findByRole('textbox', { name: 'タイトル' });
    fireEvent.change(titleInput, {
      target: { value: 'History creation draft' },
    });

    await act(async () => {
      await router.navigate(-1);
    });
    expect(router.state.location.pathname).toBe('/content/new');
    expect(screen.getByRole('button', { name: '編集を続ける' })).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: '編集を続ける' }));
    expect(titleInput).toHaveValue('History creation draft');

    await act(async () => {
      await router.navigate(-1);
    });
    expect(screen.getByRole('button', { name: '編集を続ける' })).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: '変更を破棄' }));
    await waitFor(() =>
      expect(router.state.location.pathname).toBe('/content/2'),
    );
    expect(
      await screen.findByRole('heading', { name: 'Latest page' }),
    ).toBeVisible();
  });

  it('cancels each field independently', async () => {
    renderContentPage('/content/1');
    const titleRegion = await screen.findByRole('region', { name: 'タイトル' });
    const bodyRegion = screen.getByRole('region', { name: '本文' });

    fireEvent.click(within(titleRegion).getByRole('button', { name: 'Edit' }));
    fireEvent.change(within(titleRegion).getByRole('textbox'), {
      target: { value: 'Draft title' },
    });
    fireEvent.click(within(bodyRegion).getByRole('button', { name: 'Edit' }));
    fireEvent.change(within(bodyRegion).getByRole('textbox'), {
      target: { value: 'Draft body text' },
    });
    fireEvent.click(
      within(titleRegion).getByRole('button', { name: 'Cancel' }),
    );
    fireEvent.click(screen.getByRole('button', { name: '変更を破棄' }));

    expect(
      within(titleRegion).getByRole('heading', { name: 'First page' }),
    ).toBeVisible();
    expect(within(bodyRegion).getByRole('textbox')).toHaveValue(
      'Draft body text',
    );
  });

  it('keeps editing state when saving fails', async () => {
    renderContentPage('/content/1');
    const titleRegion = await screen.findByRole('region', { name: 'タイトル' });
    const fetchMock = vi.mocked(fetch);
    let shouldFail = true;
    fetchMock.mockImplementation(async (_input, init) => {
      if (init?.method === 'PUT' && shouldFail) {
        throw new Error('network error');
      }
      if (init?.method === 'PUT') {
        return {
          ok: true,
          json: async () => ({ ...contents[0], title: 'Draft title' }),
        } as Response;
      }
      return { ok: true, json: async () => contents } as Response;
    });

    fireEvent.click(within(titleRegion).getByRole('button', { name: 'Edit' }));
    fireEvent.change(within(titleRegion).getByRole('textbox'), {
      target: { value: 'Draft title' },
    });
    fireEvent.click(within(titleRegion).getByRole('button', { name: 'Save' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      '保存に失敗しました',
    );
    expect(within(titleRegion).getByRole('textbox')).toHaveValue('Draft title');
    expect(
      within(titleRegion).getByRole('button', { name: 'Cancel' }),
    ).toBeVisible();

    fireEvent.click(screen.getByRole('button', { name: '通知を閉じる' }));
    expect(screen.queryByText('保存に失敗しました')).not.toBeInTheDocument();
    expect(
      within(titleRegion).getByRole('button', { name: 'Cancel' }),
    ).toBeVisible();

    shouldFail = false;
    fireEvent.click(within(titleRegion).getByRole('button', { name: 'Save' }));
    expect(await screen.findByText('保存しました')).toBeVisible();
  });

  it('does not send PUT when the non-target saved field is invalid', async () => {
    renderContentPage('/content/1', [{ ...contents[0], body: null }]);
    const titleRegion = await screen.findByRole('region', { name: 'タイトル' });
    const fetchMock = vi.mocked(fetch);

    fireEvent.click(within(titleRegion).getByRole('button', { name: 'Edit' }));
    fireEvent.change(within(titleRegion).getByRole('textbox'), {
      target: { value: 'Updated title' },
    });
    fireEvent.click(within(titleRegion).getByRole('button', { name: 'Save' }));

    expect(await within(titleRegion).findByRole('alert')).toHaveTextContent(
      '本文',
    );
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('rejects input over the technical limit without replacing the previous value', async () => {
    renderContentPage('/content/1');
    const titleRegion = await screen.findByRole('region', { name: 'タイトル' });
    fireEvent.click(within(titleRegion).getByRole('button', { name: 'Edit' }));

    fireEvent.change(within(titleRegion).getByRole('textbox'), {
      target: { value: 'a'.repeat(100_001) },
    });

    expect(within(titleRegion).getByRole('textbox')).toHaveValue('First page');
    expect(await within(titleRegion).findByRole('alert')).toHaveTextContent(
      '安全上限',
    );
  });

  it('does not let an old success timer change the next page', async () => {
    renderContentPage('/content/1');
    const titleRegion = await screen.findByRole('region', { name: 'タイトル' });
    fireEvent.click(within(titleRegion).getByRole('button', { name: 'Edit' }));
    fireEvent.change(within(titleRegion).getByRole('textbox'), {
      target: { value: 'Updated title' },
    });
    fireEvent.click(within(titleRegion).getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(screen.getByText('保存しました')).toBeVisible());

    fireEvent.click(screen.getByRole('link', { name: 'Latest page' }));
    expect(
      await screen.findByRole('heading', { name: 'Latest page' }),
    ).toBeVisible();
    const latestTitleRegion = screen.getByRole('region', { name: 'タイトル' });
    fireEvent.click(
      within(latestTitleRegion).getByRole('button', { name: 'Edit' }),
    );
    fireEvent.change(within(latestTitleRegion).getByRole('textbox'), {
      target: { value: 'Latest draft' },
    });
    await new Promise((resolve) => setTimeout(resolve, 2_100));
    expect(within(latestTitleRegion).getByRole('textbox')).toHaveValue(
      'Latest draft',
    );
  });

  it('prevents a second save while the first request is pending', async () => {
    let resolveUpdate: ((response: unknown) => void) | undefined;
    const fetchMock = vi.fn().mockImplementation(async (_input, init) => {
      if (init?.method === 'PUT') {
        return new Promise((resolve) => {
          resolveUpdate = resolve;
        });
      }
      return { ok: true, json: async () => contents };
    });
    renderContentPage('/content/1');
    vi.stubGlobal('fetch', fetchMock);
    const titleRegion = await screen.findByRole('region', { name: 'タイトル' });
    fireEvent.click(within(titleRegion).getByRole('button', { name: 'Edit' }));
    fireEvent.change(within(titleRegion).getByRole('textbox'), {
      target: { value: 'Updated title' },
    });

    const saveButton = within(titleRegion).getByRole('button', {
      name: 'Save',
    });
    fireEvent.click(saveButton);
    fireEvent.click(saveButton);

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    expect(saveButton).toBeDisabled();
    resolveUpdate?.({
      ok: true,
      json: async () => ({ ...contents[0], title: 'Updated title' }),
    });
  });

  it('keeps layout state when switching to another page', async () => {
    renderContentPage('/content/1');
    await screen.findByRole('heading', { name: 'First page' });
    fireEvent.click(
      screen.getByRole('button', { name: 'サイドバーを折りたたむ' }),
    );
    fireEvent.click(screen.getByRole('link', { name: 'Latest page' }));

    await screen.findByRole('heading', { name: 'Latest page' });
    expect(
      screen.getByRole('button', { name: 'サイドバーを再表示' }),
    ).toBeVisible();
  });

  it('does not restore a stale router state over the current editing session', async () => {
    const router = renderContentPage('/content/2');
    const titleRegion = await screen.findByRole('region', { name: 'タイトル' });
    fireEvent.click(within(titleRegion).getByRole('button', { name: 'Edit' }));
    fireEvent.change(within(titleRegion).getByRole('textbox'), {
      target: { value: 'B draft' },
    });
    await act(async () => {
      await router.navigate('/content/1');
    });
    fireEvent.click(screen.getByRole('button', { name: '編集を続ける' }));
    expect(router.state.location.pathname).toBe('/content/2');
    expect(screen.getByDisplayValue('B draft')).toBeVisible();
  });

  it('keeps the other field draft when a success notice ends', async () => {
    renderContentPage('/content/1');
    const titleRegion = await screen.findByRole('region', { name: 'タイトル' });
    vi.useFakeTimers();
    try {
      const bodyRegion = screen.getByRole('region', { name: '本文' });
      fireEvent.click(
        within(titleRegion).getByRole('button', { name: 'Edit' }),
      );
      fireEvent.change(within(titleRegion).getByRole('textbox'), {
        target: { value: 'Updated title' },
      });
      fireEvent.click(
        within(titleRegion).getByRole('button', { name: 'Save' }),
      );
      await act(async () => {
        await Promise.resolve();
        await Promise.resolve();
      });
      expect(screen.getByText('保存しました')).toBeVisible();
      fireEvent.click(within(bodyRegion).getByRole('button', { name: 'Edit' }));
      fireEvent.change(within(bodyRegion).getByRole('textbox'), {
        target: { value: 'Body draft' },
      });
      act(() => vi.advanceTimersByTime(2_000));
      expect(screen.queryByText('保存しました')).not.toBeInTheDocument();
      expect(within(bodyRegion).getByRole('textbox')).toHaveValue('Body draft');
    } finally {
      vi.useRealTimers();
    }
  });

  it('does not let an old notice timer hide a newer notice for the same field', async () => {
    renderContentPage('/content/1');
    const titleRegion = await screen.findByRole('region', { name: 'タイトル' });
    vi.useFakeTimers();
    try {
      const editAndSave = (value: string) => {
        fireEvent.click(
          within(titleRegion).getByRole('button', { name: 'Edit' }),
        );
        fireEvent.change(within(titleRegion).getByRole('textbox'), {
          target: { value },
        });
        fireEvent.click(
          within(titleRegion).getByRole('button', { name: 'Save' }),
        );
      };
      editAndSave('First update');
      await act(async () => {
        await Promise.resolve();
        await Promise.resolve();
      });
      expect(screen.getByText('保存しました')).toBeVisible();
      act(() => vi.advanceTimersByTime(1_000));
      editAndSave('Second update');
      await act(async () => {
        await Promise.resolve();
        await Promise.resolve();
      });
      expect(screen.getByText('保存しました')).toBeVisible();
      act(() => vi.advanceTimersByTime(1_000));
      expect(screen.getByText('保存しました')).toBeVisible();
    } finally {
      vi.useRealTimers();
    }
  });

  it('updates a non-first content and uses its response in the cache', async () => {
    renderContentPage('/content/2');
    const titleRegion = await screen.findByRole('region', { name: 'タイトル' });
    fireEvent.click(within(titleRegion).getByRole('button', { name: 'Edit' }));
    fireEvent.change(within(titleRegion).getByRole('textbox'), {
      target: { value: 'Updated latest page' },
    });
    fireEvent.click(within(titleRegion).getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(screen.getByText('保存しました')).toBeVisible());
    expect(
      screen.getByRole('link', { name: 'Updated latest page' }),
    ).toBeVisible();
    expect(String(vi.mocked(fetch).mock.calls[1][0])).toContain('/content/2');
  });

  it('updates the cache and releases the lock after a session changes during PUT', async () => {
    let resolvePut: ((response: Response) => void) | undefined;
    const fetchMock = vi.fn().mockImplementation(async (_input, init) => {
      if (init?.method === 'PUT') {
        return new Promise<Response>((resolve) => {
          resolvePut = resolve;
        });
      }
      return { ok: true, json: async () => contents } as Response;
    });
    const router = renderContentPage('/content/1');
    const titleRegion = await screen.findByRole('region', { name: 'タイトル' });
    vi.stubGlobal('fetch', fetchMock);
    fireEvent.click(within(titleRegion).getByRole('button', { name: 'Edit' }));
    fireEvent.change(within(titleRegion).getByRole('textbox'), {
      target: { value: 'Saved while away' },
    });
    const bodyRegion = await screen.findByRole('region', { name: '本文' });
    fireEvent.click(within(bodyRegion).getByRole('button', { name: 'Edit' }));
    fireEvent.change(within(bodyRegion).getByRole('textbox'), {
      target: { value: 'Unsaved body while away' },
    });
    fireEvent.click(within(titleRegion).getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));

    await act(async () => {
      await router.navigate('/content/2');
    });
    expect(router.state.location.pathname).toBe('/content/1');
    fireEvent.click(screen.getByRole('button', { name: '変更を破棄' }));
    expect(
      await screen.findByRole('heading', { name: 'Latest page' }),
    ).toBeVisible();
    const latestTitleRegion = screen.getByRole('region', { name: 'タイトル' });
    resolvePut?.({
      ok: true,
      json: async () => ({ ...contents[0], title: 'Saved while away' }),
    } as Response);
    await waitFor(() =>
      expect(
        within(latestTitleRegion).getByRole('button', { name: 'Edit' }),
      ).not.toBeDisabled(),
    );

    await act(async () => {
      await router.navigate('/content/1');
    });
    expect(
      await screen.findByRole('heading', { name: 'Saved while away' }),
    ).toBeVisible();
  });

  it('exposes the retained editor session while the detail route is hidden', () => {
    const queryClient = new QueryClient();
    queryClient.setQueryData(contentsQueryKey, contents);
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
    const { result, rerender } = renderHook(
      ({ selectedContent }: { selectedContent?: ContentResponse }) =>
        useContentEditor(selectedContent),
      {
        initialProps: {
          selectedContent: contents[0] as ContentResponse | undefined,
        },
        wrapper,
      },
    );

    act(() => {
      result.current?.beginEdit('title');
      result.current?.changeValue('title', 'Retained draft');
    });
    rerender({ selectedContent: undefined });

    expect(result.current?.contentId).toBe(1);
    expect(result.current?.hasUnsavedChanges).toBe(true);
    expect(result.current?.isSaving).toBe(false);
  });

  it('does not update the cache when the PUT response ID differs', async () => {
    renderContentPage('/content/2');
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockImplementation(async (_input, init) => {
      if (init?.method === 'PUT') {
        return {
          ok: true,
          json: async () => ({ ...contents[0], title: 'Wrong response' }),
        } as Response;
      }
      return { ok: true, json: async () => contents } as Response;
    });
    const titleRegion = await screen.findByRole('region', { name: 'タイトル' });
    fireEvent.click(within(titleRegion).getByRole('button', { name: 'Edit' }));
    fireEvent.change(within(titleRegion).getByRole('textbox'), {
      target: { value: 'Draft remains' },
    });
    fireEvent.click(within(titleRegion).getByRole('button', { name: 'Save' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      '保存に失敗しました',
    );
    expect(within(titleRegion).getByRole('textbox')).toHaveValue(
      'Draft remains',
    );
    expect(screen.getByRole('link', { name: 'Latest page' })).toBeVisible();
  });

  it('reports both invalid saved fields without circular repair guidance', async () => {
    renderContentPage('/content/1', [
      { ...contents[0], title: null, body: null },
    ]);
    const titleRegion = await screen.findByRole('region', { name: 'タイトル' });
    const fetchMock = vi.mocked(fetch);
    fireEvent.click(within(titleRegion).getByRole('button', { name: 'Edit' }));
    fireEvent.change(within(titleRegion).getByRole('textbox'), {
      target: { value: 'Fixed title' },
    });
    fireEvent.click(within(titleRegion).getByRole('button', { name: 'Save' }));
    expect(await within(titleRegion).findByRole('alert')).toHaveTextContent(
      '通常の編集操作では保存できません',
    );
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('does not show business validation errors during IME composition', async () => {
    renderContentPage('/content/1');
    const titleRegion = await screen.findByRole('region', { name: 'タイトル' });
    fireEvent.click(within(titleRegion).getByRole('button', { name: 'Edit' }));
    const input = within(titleRegion).getByRole('textbox');
    fireEvent.compositionStart(input);
    fireEvent.change(input, { target: { value: '' } });
    expect(titleRegion).not.toHaveTextContent('入力中…');
    expect(
      within(titleRegion).queryByText('タイトルは1文字以上入力してください。'),
    ).not.toBeInTheDocument();
    fireEvent.compositionEnd(input);
    expect(titleRegion).toHaveTextContent('タイトルを入力してください。');
  });

  it('supports editing, saving, and canceling under StrictMode', async () => {
    renderContentPage('/content/1', contents, true);
    const titleRegion = await screen.findByRole('region', { name: 'タイトル' });
    fireEvent.click(within(titleRegion).getByRole('button', { name: 'Edit' }));
    fireEvent.change(within(titleRegion).getByRole('textbox'), {
      target: { value: 'Strict draft' },
    });
    fireEvent.click(
      within(titleRegion).getByRole('button', { name: 'Cancel' }),
    );
    fireEvent.click(screen.getByRole('button', { name: '変更を破棄' }));
    fireEvent.click(within(titleRegion).getByRole('button', { name: 'Edit' }));
    fireEvent.change(within(titleRegion).getByRole('textbox'), {
      target: { value: 'Strict saved' },
    });
    fireEvent.click(within(titleRegion).getByRole('button', { name: 'Save' }));
    expect(await screen.findByText('保存しました')).toBeVisible();
  });
});
