import type {
  CSSProperties,
  KeyboardEvent,
  PointerEvent,
  ReactNode,
} from 'react';
import { useRef, useState } from 'react';

export const SIDEBAR_INITIAL_WIDTH = 280;
export const SIDEBAR_MIN_WIDTH = 240;
export const SIDEBAR_MAX_WIDTH = 480;
const SIDEBAR_KEYBOARD_STEP = 16;

type ContentLayoutProps = {
  sidebar: (onCollapse: () => void) => ReactNode;
  detail: ReactNode;
  showSidebarOnMobile: boolean;
  showDetailOnMobile: boolean;
};

type DragState = {
  startX: number;
  startWidth: number;
};

function clampSidebarWidth(width: number): number {
  return Math.min(SIDEBAR_MAX_WIDTH, Math.max(SIDEBAR_MIN_WIDTH, width));
}

export function ContentLayout({
  sidebar,
  detail,
  showSidebarOnMobile,
  showDetailOnMobile,
}: ContentLayoutProps) {
  const [sidebarWidth, setSidebarWidth] = useState(SIDEBAR_INITIAL_WIDTH);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const dragState = useRef<DragState | undefined>(undefined);

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    dragState.current = {
      startX: event.clientX,
      startWidth: sidebarWidth,
    };
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!dragState.current) {
      return;
    }

    setSidebarWidth(
      clampSidebarWidth(
        dragState.current.startWidth + event.clientX - dragState.current.startX,
      ),
    );
  };

  const handlePointerUp = (event: PointerEvent<HTMLDivElement>) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    dragState.current = undefined;
  };

  const handleSeparatorKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      const direction = event.key === 'ArrowLeft' ? -1 : 1;
      setSidebarWidth((width) =>
        clampSidebarWidth(width + direction * SIDEBAR_KEYBOARD_STEP),
      );
    }

    if (event.key === 'Home') {
      event.preventDefault();
      setSidebarWidth(SIDEBAR_MIN_WIDTH);
    }

    if (event.key === 'End') {
      event.preventDefault();
      setSidebarWidth(SIDEBAR_MAX_WIDTH);
    }
  };

  const handleCollapse = () => setIsCollapsed(true);
  const handleExpand = () => setIsCollapsed(false);
  const sidebarVisibility = isCollapsed
    ? 'hidden md:hidden'
    : showSidebarOnMobile
      ? 'flex md:flex'
      : 'hidden md:flex';
  const detailVisibility = showDetailOnMobile ? 'flex' : 'hidden md:flex';

  return (
    <main className="relative flex min-h-dvh flex-col bg-white md:flex-row md:overflow-hidden">
      <div
        className={`${sidebarVisibility} relative min-h-0 w-full min-w-0 md:h-dvh md:w-[var(--sidebar-width)] md:flex-[0_0_var(--sidebar-width)]`}
        style={
          {
            '--sidebar-width': `${sidebarWidth}px`,
          } as CSSProperties
        }
      >
        {sidebar(handleCollapse)}
      </div>
      {!isCollapsed && (
        <div
          role="separator"
          aria-label="サイドバーの幅"
          aria-orientation="vertical"
          aria-valuemin={SIDEBAR_MIN_WIDTH}
          aria-valuemax={SIDEBAR_MAX_WIDTH}
          aria-valuenow={sidebarWidth}
          tabIndex={0}
          className="group relative z-20 hidden w-3 shrink-0 cursor-col-resize touch-none items-stretch justify-center bg-white focus-visible:outline-none md:flex"
          onKeyDown={handleSeparatorKeyDown}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
        >
          <span
            aria-hidden="true"
            className="w-px bg-content-border-strong transition-colors group-hover:bg-content-resize group-focus-visible:bg-content-resize"
          />
        </div>
      )}
      {isCollapsed && (
        <div className="hidden w-10 shrink-0 items-start justify-center border-r border-content-border bg-content-sidebar pt-3 md:flex">
          <button
            type="button"
            aria-label="サイドバーを再表示"
            title="サイドバーを再表示"
            onClick={handleExpand}
            className="inline-flex size-9 items-center justify-center rounded text-content-primary transition-colors hover:bg-content-selected focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-content-action"
          >
            <PanelLeftOpenIcon />
          </button>
        </div>
      )}
      <section
        aria-label="コンテンツ詳細"
        className={`${detailVisibility} min-h-0 min-w-0 flex-1 md:h-dvh`}
      >
        {detail}
      </section>
    </main>
  );
}

function PanelLeftOpenIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-5"
    >
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M9 4v16M12 9l3 3-3 3" />
    </svg>
  );
}
