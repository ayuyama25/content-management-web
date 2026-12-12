import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import {
  ContentLayout,
  SIDEBAR_INITIAL_WIDTH,
  SIDEBAR_MAX_WIDTH,
  SIDEBAR_MIN_WIDTH,
} from './ContentLayout.tsx';

function renderLayout() {
  render(
    <ContentLayout
      sidebar={(onCollapse) => (
        <aside>
          sidebar
          <button type="button" onClick={onCollapse}>
            collapse
          </button>
        </aside>
      )}
      detail={<article>detail</article>}
      showSidebarOnMobile
      showDetailOnMobile
    />,
  );
}

describe('ContentLayout', () => {
  it('supports constrained keyboard resizing', () => {
    renderLayout();
    const separator = screen.getByRole('separator', { name: 'サイドバーの幅' });

    expect(separator).toHaveAttribute(
      'aria-valuenow',
      String(SIDEBAR_INITIAL_WIDTH),
    );

    fireEvent.keyDown(separator, { key: 'ArrowLeft' });
    expect(separator).toHaveAttribute('aria-valuenow', '264');

    fireEvent.keyDown(separator, { key: 'Home' });
    expect(separator).toHaveAttribute(
      'aria-valuenow',
      String(SIDEBAR_MIN_WIDTH),
    );

    fireEvent.keyDown(separator, { key: 'End' });
    expect(separator).toHaveAttribute(
      'aria-valuenow',
      String(SIDEBAR_MAX_WIDTH),
    );
  });

  it('resizes the sidebar with pointer movement', () => {
    renderLayout();
    const separator = screen.getByRole('separator', { name: 'サイドバーの幅' });
    const setPointerCapture = vi.fn();
    const hasPointerCapture = vi.fn().mockReturnValue(true);
    const releasePointerCapture = vi.fn();

    Object.assign(separator, {
      setPointerCapture,
      hasPointerCapture,
      releasePointerCapture,
    });

    fireEvent.pointerDown(separator, { pointerId: 1, clientX: 100 });
    fireEvent.pointerMove(separator, { pointerId: 1, clientX: 180 });
    fireEvent.pointerUp(separator, { pointerId: 1, clientX: 180 });

    expect(separator).toHaveAttribute('aria-valuenow', '360');
    expect(setPointerCapture).toHaveBeenCalledWith(1);
    expect(releasePointerCapture).toHaveBeenCalledWith(1);
  });

  it('collapses and restores the sidebar without removing the detail', () => {
    renderLayout();
    const separator = screen.getByRole('separator', { name: 'サイドバーの幅' });

    fireEvent.keyDown(separator, { key: 'ArrowRight' });
    expect(separator).toHaveAttribute('aria-valuenow', '296');

    fireEvent.click(screen.getByRole('button', { name: 'collapse' }));
    expect(
      screen.getByRole('button', { name: 'サイドバーを再表示' }),
    ).toBeVisible();
    expect(screen.getByText('detail')).toBeVisible();

    fireEvent.click(screen.getByRole('button', { name: 'サイドバーを再表示' }));
    expect(
      screen.getByRole('separator', { name: 'サイドバーの幅' }),
    ).toHaveAttribute('aria-valuenow', '296');
    expect(screen.getByRole('button', { name: 'collapse' })).toBeVisible();
  });
});
