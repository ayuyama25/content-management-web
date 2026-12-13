import logo from '../../assets/icon/logo.svg';
import addIcon from '../../assets/icon/+.svg';
import doneIcon from '../../assets/icon/done.svg';
import editIcon from '../../assets/icon/edit.svg';
import type { ContentListItem } from '../../types/content.types.ts';
import { IconButton } from '../common/IconButton.tsx';
import { ContentList } from './ContentList.tsx';

type ContentSidebarProps = {
  items: ContentListItem[];
  selectedId?: number;
  onCollapse: () => void;
  isInteractionLocked?: boolean;
  isDraftActive?: boolean;
  isDraftSelected?: boolean;
  isListEditing: boolean;
  onStartEditing: () => void;
  onFinishEditing: () => void;
  onCreate: () => void;
  onDelete: (id: number) => void;
  focusItemId?: number;
};

export function ContentSidebar({
  items,
  selectedId,
  onCollapse,
  isInteractionLocked = false,
  isDraftActive = false,
  isDraftSelected = false,
  isListEditing,
  onStartEditing,
  onFinishEditing,
  onCreate,
  onDelete,
  focusItemId,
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
        isDraftActive={isDraftActive}
        isDraftSelected={isDraftSelected}
        isListEditing={isListEditing}
        onDelete={onDelete}
        focusItemId={focusItemId}
      />
      <div className="shrink-0 border-t border-content-border bg-content-sidebar p-4">
        {isListEditing ? (
          <div className="flex items-center gap-2 pl-3">
            <IconButton
              aria-label="New Page"
              title="新しいページ"
              disabled={isInteractionLocked || isDraftActive}
              onClick={onCreate}
              icon={addIcon}
              tone="outline"
              className="h-10 w-[90px]"
            />
            <IconButton
              aria-label="Done"
              title="完了"
              onClick={onFinishEditing}
              disabled={isInteractionLocked}
              icon={doneIcon}
              tone="muted"
              className="ml-auto h-10 w-[90px]"
            />
          </div>
        ) : (
          <div className="flex justify-end">
            <IconButton
              aria-label="Edit"
              title="編集"
              onClick={onStartEditing}
              disabled={isInteractionLocked}
              icon={editIcon}
              tone="primary"
              className="h-10 w-[90px]"
            />
          </div>
        )}
      </div>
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
