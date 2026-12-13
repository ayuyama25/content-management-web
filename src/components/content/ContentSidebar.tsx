import logo from '../../assets/icon/logo.svg';
import type { ContentListItem } from '../../types/content.types.ts';
import { ContentList } from './ContentList.tsx';

type ContentSidebarProps = {
  items: ContentListItem[];
  selectedId?: number;
  onCollapse: () => void;
  isInteractionLocked?: boolean;
};

export function ContentSidebar({
  items,
  selectedId,
  onCollapse,
  isInteractionLocked = false,
}: ContentSidebarProps) {
  return (
    <nav
      aria-label="コンテンツ一覧"
      className="flex h-full min-h-0 w-full shrink-0 flex-col border-b border-content-border bg-content-sidebar md:border-r md:border-b-0"
    >
      <div className="flex items-center gap-3 border-b border-content-border bg-white px-6 py-4">
        <img src={logo} alt="Content Management" className="size-8" />
        <span className="min-w-0 truncate text-sm font-bold text-content-text">
          Content Management
        </span>
        <button
          type="button"
          aria-label="サイドバーを折りたたむ"
          title="サイドバーを折りたたむ"
          onClick={onCollapse}
          className="ml-auto hidden size-9 shrink-0 items-center justify-center rounded text-content-muted transition-colors hover:bg-content-hover hover:text-content-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-content-action md:inline-flex"
        >
          <PanelLeftCloseIcon />
        </button>
      </div>
      <ContentList
        items={items}
        selectedId={selectedId}
        isInteractionLocked={isInteractionLocked}
      />
    </nav>
  );
}

function PanelLeftCloseIcon() {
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
      <path d="M9 4v16M15 9l-3 3 3 3" />
    </svg>
  );
}
