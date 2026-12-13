import { Link } from 'react-router-dom';
import type { ContentListItem } from '../../types/content.types.ts';
import { useContentListKeyboard } from '../../hooks/useContentListKeyboard.ts';
import { getContentPath } from '../../utils/content.utils.ts';

type ContentListProps = {
  items: ContentListItem[];
  selectedId?: number;
  isInteractionLocked?: boolean;
};

export function ContentList({
  items,
  selectedId,
  isInteractionLocked = false,
}: ContentListProps) {
  const keyboard = useContentListKeyboard({ items, isInteractionLocked });

  return (
    <div
      ref={keyboard.listRef}
      onBlur={keyboard.handleListBlur}
      className="min-h-0 flex-1 overflow-y-auto px-4 py-5"
    >
      <h2 className="mb-3 px-2 text-xs font-bold tracking-wide text-content-muted">
        ページ一覧
      </h2>
      {items.length === 0 ? (
        <p className="px-2 text-sm leading-6 text-content-muted">
          ページがありません。
        </p>
      ) : (
        <ul className="space-y-1">
          {items.map((content, index) => {
            const isSelected = content.id === selectedId;

            return (
              <li key={content.id}>
                <Link
                  ref={(element) => keyboard.setItemRef(content.id, element)}
                  to={getContentPath(content.id)}
                  aria-current={isSelected ? 'page' : undefined}
                  aria-disabled={isInteractionLocked ? true : undefined}
                  title={content.title}
                  onClick={(event) => {
                    if (isInteractionLocked) {
                      event.preventDefault();
                    }
                  }}
                  onKeyUp={keyboard.handleKeyUp}
                  onKeyDown={(event) => keyboard.handleKeyDown(event, index)}
                  className={`block truncate rounded px-3 py-3 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-content-action ${
                    isSelected
                      ? 'bg-content-selected font-bold text-content-primary'
                      : 'text-content-body hover:bg-white'
                  } ${isInteractionLocked ? 'cursor-not-allowed opacity-60' : ''}`}
                >
                  {content.title}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
