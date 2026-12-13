import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import {
  calculateArrowRepeatInterval,
  KEYBOARD_REPEAT_INITIAL_INTERVAL_MS,
  KEYBOARD_REPEAT_INTERVAL_AFTER_1500_MS,
  KEYBOARD_REPEAT_INTERVAL_AFTER_3000_MS,
} from '../../hooks/useContentListKeyboard.ts';
import type { ContentListItem } from '../../types/content.types.ts';
import { ContentList } from './ContentList.tsx';

const items: ContentListItem[] = [
  { id: 1, title: 'First page' },
  { id: 2, title: 'Second page' },
  { id: 3, title: 'Third page' },
];
const longItems: ContentListItem[] = Array.from({ length: 12 }, (_, index) => ({
  id: index + 1,
  title: `Page ${index + 1}`,
}));

function renderContentList(
  initialEntries = ['/content/1'],
  isInteractionLocked = false,
  listItems = items,
) {
  const router = createMemoryRouter(
    [
      {
        path: '*',
        element: (
          <ContentList
            items={listItems}
            selectedId={1}
            isInteractionLocked={isInteractionLocked}
          />
        ),
      },
    ],
    { initialEntries },
  );

  render(<RouterProvider router={router} />);
  return router;
}

describe('ContentList', () => {
  it('moves selection and focus with the arrow keys without adding history', async () => {
    const router = renderContentList(['/', '/content/1']);
    const firstItem = screen.getByRole('link', { name: 'First page' });

    firstItem.focus();
    fireEvent.keyDown(firstItem, { key: 'ArrowDown' });

    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/content/2');
    });
    expect(screen.getByRole('link', { name: 'Second page' })).toHaveFocus();

    await router.navigate(-1);
    expect(router.state.location.pathname).toBe('/');
  });

  it('moves back with ArrowUp and does not cycle at the list boundaries', async () => {
    const router = renderContentList();
    const firstItem = screen.getByRole('link', { name: 'First page' });
    const lastItem = screen.getByRole('link', { name: 'Third page' });

    firstItem.focus();
    fireEvent.keyDown(firstItem, { key: 'ArrowUp' });
    expect(router.state.location.pathname).toBe('/content/1');
    expect(firstItem).toHaveFocus();

    lastItem.focus();
    fireEvent.keyDown(lastItem, { key: 'ArrowDown' });
    expect(router.state.location.pathname).toBe('/content/1');
    expect(lastItem).toHaveFocus();

    fireEvent.keyDown(lastItem, { key: 'ArrowUp' });
    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/content/2');
    });
    expect(screen.getByRole('link', { name: 'Second page' })).toHaveFocus();
  });

  it('blocks keyboard page changes while saving', () => {
    const router = renderContentList(['/content/1'], true);
    const firstItem = screen.getByRole('link', { name: 'First page' });

    firstItem.focus();
    fireEvent.keyDown(firstItem, { key: 'ArrowDown' });

    expect(router.state.location.pathname).toBe('/content/1');
    expect(firstItem).toHaveFocus();
  });

  it('keeps click selection available', async () => {
    const router = renderContentList();

    fireEvent.click(screen.getByRole('link', { name: 'Second page' }));

    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/content/2');
    });
  });

  it('moves one item at a time and shortens the repeat interval while held', async () => {
    const now = vi.spyOn(performance, 'now');
    try {
      const router = renderContentList(['/content/1'], false, longItems);
      const firstItem = screen.getByRole('link', { name: 'Page 1' });
      firstItem.focus();

      now.mockReturnValue(0);
      fireEvent.keyDown(firstItem, { key: 'ArrowDown' });
      expect(screen.getByRole('link', { name: 'Page 2' })).toHaveFocus();

      now.mockReturnValue(KEYBOARD_REPEAT_INITIAL_INTERVAL_MS - 1);
      fireEvent.keyDown(screen.getByRole('link', { name: 'Page 2' }), {
        key: 'ArrowDown',
        repeat: true,
      });
      expect(screen.getByRole('link', { name: 'Page 2' })).toHaveFocus();

      now.mockReturnValue(KEYBOARD_REPEAT_INITIAL_INTERVAL_MS);
      fireEvent.keyDown(screen.getByRole('link', { name: 'Page 2' }), {
        key: 'ArrowDown',
        repeat: true,
      });
      expect(screen.getByRole('link', { name: 'Page 3' })).toHaveFocus();

      now.mockReturnValue(159);
      fireEvent.keyDown(screen.getByRole('link', { name: 'Page 3' }), {
        key: 'ArrowDown',
        repeat: true,
      });
      expect(screen.getByRole('link', { name: 'Page 3' })).toHaveFocus();

      now.mockReturnValue(160);
      fireEvent.keyDown(screen.getByRole('link', { name: 'Page 3' }), {
        key: 'ArrowDown',
        repeat: true,
      });
      expect(screen.getByRole('link', { name: 'Page 4' })).toHaveFocus();

      now.mockReturnValue(1_500);
      fireEvent.keyDown(screen.getByRole('link', { name: 'Page 4' }), {
        key: 'ArrowDown',
        repeat: true,
      });
      expect(screen.getByRole('link', { name: 'Page 5' })).toHaveFocus();

      now.mockReturnValue(1_559);
      fireEvent.keyDown(screen.getByRole('link', { name: 'Page 5' }), {
        key: 'ArrowDown',
        repeat: true,
      });
      expect(screen.getByRole('link', { name: 'Page 5' })).toHaveFocus();

      now.mockReturnValue(1_560);
      fireEvent.keyDown(screen.getByRole('link', { name: 'Page 5' }), {
        key: 'ArrowDown',
        repeat: true,
      });
      expect(screen.getByRole('link', { name: 'Page 6' })).toHaveFocus();

      now.mockReturnValue(3_000);
      fireEvent.keyDown(screen.getByRole('link', { name: 'Page 6' }), {
        key: 'ArrowDown',
        repeat: true,
      });
      expect(screen.getByRole('link', { name: 'Page 7' })).toHaveFocus();

      now.mockReturnValue(3_039);
      fireEvent.keyDown(screen.getByRole('link', { name: 'Page 7' }), {
        key: 'ArrowDown',
        repeat: true,
      });
      expect(screen.getByRole('link', { name: 'Page 7' })).toHaveFocus();

      now.mockReturnValue(3_040);
      fireEvent.keyDown(screen.getByRole('link', { name: 'Page 7' }), {
        key: 'ArrowDown',
        repeat: true,
      });
      expect(screen.getByRole('link', { name: 'Page 8' })).toHaveFocus();

      expect(calculateArrowRepeatInterval(0)).toBe(
        KEYBOARD_REPEAT_INITIAL_INTERVAL_MS,
      );
      expect(calculateArrowRepeatInterval(1_500)).toBe(
        KEYBOARD_REPEAT_INTERVAL_AFTER_1500_MS,
      );
      expect(calculateArrowRepeatInterval(3_000)).toBe(
        KEYBOARD_REPEAT_INTERVAL_AFTER_3000_MS,
      );

      await waitFor(() => {
        expect(router.state.location.pathname).toBe('/content/8');
      });
      fireEvent.keyUp(screen.getByRole('link', { name: 'Page 8' }), {
        key: 'ArrowDown',
      });
      now.mockReturnValue(10_000);
      fireEvent.keyDown(screen.getByRole('link', { name: 'Page 8' }), {
        key: 'ArrowDown',
        repeat: true,
      });
      expect(screen.getByRole('link', { name: 'Page 9' })).toHaveFocus();
    } finally {
      vi.restoreAllMocks();
    }
  });

  it('resets arrow acceleration when direction changes or focus leaves the list', () => {
    const now = vi.spyOn(performance, 'now');
    try {
      renderContentList(['/content/5'], false, longItems);
      const fifthItem = screen.getByRole('link', { name: 'Page 5' });
      fifthItem.focus();

      now.mockReturnValue(0);
      fireEvent.keyDown(fifthItem, { key: 'ArrowDown' });
      const sixthItem = screen.getByRole('link', { name: 'Page 6' });

      now.mockReturnValue(2_000);
      fireEvent.keyDown(sixthItem, { key: 'ArrowUp', repeat: true });
      expect(screen.getByRole('link', { name: 'Page 5' })).toHaveFocus();

      fireEvent.blur(screen.getByRole('link', { name: 'Page 5' }), {
        relatedTarget: document.body,
      });
      now.mockReturnValue(4_000);
      fireEvent.keyDown(screen.getByRole('link', { name: 'Page 5' }), {
        key: 'ArrowDown',
        repeat: true,
      });
      expect(screen.getByRole('link', { name: 'Page 6' })).toHaveFocus();
    } finally {
      vi.restoreAllMocks();
    }
  });

  it('moves by approximately one visible page and supports Home and End', async () => {
    const router = renderContentList(['/content/1'], false, longItems);
    const firstItem = screen.getByRole('link', { name: 'Page 1' });
    const list = firstItem.closest('div');
    if (!list) {
      throw new Error('list container was not found');
    }
    Object.defineProperty(list, 'clientHeight', {
      configurable: true,
      value: 100,
    });
    vi.spyOn(firstItem, 'getBoundingClientRect').mockReturnValue({
      height: 40,
    } as DOMRect);

    firstItem.focus();
    fireEvent.keyDown(firstItem, { key: 'PageDown' });
    expect(screen.getByRole('link', { name: 'Page 3' })).toHaveFocus();

    fireEvent.keyDown(screen.getByRole('link', { name: 'Page 3' }), {
      key: 'PageUp',
    });
    expect(screen.getByRole('link', { name: 'Page 1' })).toHaveFocus();

    fireEvent.keyDown(screen.getByRole('link', { name: 'Page 1' }), {
      key: 'End',
    });
    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/content/12');
    });
    expect(screen.getByRole('link', { name: 'Page 12' })).toHaveFocus();

    fireEvent.keyDown(screen.getByRole('link', { name: 'Page 12' }), {
      key: 'Home',
    });
    expect(screen.getByRole('link', { name: 'Page 1' })).toHaveFocus();
  });
});
