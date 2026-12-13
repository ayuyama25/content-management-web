import { useLocation, useNavigate } from 'react-router-dom';
import {
  useCallback,
  useEffect,
  useRef,
  type FocusEvent,
  type KeyboardEvent,
} from 'react';
import type { ContentListItem } from '../types/content.types.ts';
import { getContentPath } from '../utils/content.utils.ts';

export const KEYBOARD_REPEAT_INITIAL_INTERVAL_MS = 80;
export const KEYBOARD_REPEAT_INTERVAL_AFTER_1500_MS = 60;
export const KEYBOARD_REPEAT_INTERVAL_AFTER_3000_MS = 40;
const LIST_PAGE_FALLBACK_SIZE = 8;
const LIST_ITEM_GAP_PX = 4;

type ArrowKey = 'ArrowUp' | 'ArrowDown';
type AccelerationState = {
  key: ArrowKey;
  startedAt: number;
  lastMovedAt: number;
};

export function calculateArrowRepeatInterval(elapsedMs: number): number {
  if (elapsedMs < 1_500) {
    return KEYBOARD_REPEAT_INITIAL_INTERVAL_MS;
  }
  if (elapsedMs < 3_000) {
    return KEYBOARD_REPEAT_INTERVAL_AFTER_1500_MS;
  }
  return KEYBOARD_REPEAT_INTERVAL_AFTER_3000_MS;
}

export function calculatePageStep(
  listHeight: number,
  itemHeight: number,
): number {
  if (!listHeight || !itemHeight) {
    return LIST_PAGE_FALLBACK_SIZE;
  }

  return Math.max(1, Math.floor(listHeight / (itemHeight + LIST_ITEM_GAP_PX)));
}

export function clampContentIndex(
  index: number,
  movement: number,
  itemCount: number,
): number {
  return Math.max(0, Math.min(itemCount - 1, index + movement));
}

type UseContentListKeyboardOptions = {
  items: ContentListItem[];
  isInteractionLocked: boolean;
};

export function useContentListKeyboard({
  items,
  isInteractionLocked,
}: UseContentListKeyboardOptions) {
  const navigate = useNavigate();
  const location = useLocation();
  const listRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef(new Map<number, HTMLAnchorElement>());
  const accelerationRef = useRef<AccelerationState | null>(null);
  const pendingFocusIdRef = useRef<number | undefined>(undefined);

  const resetAcceleration = () => {
    accelerationRef.current = null;
  };

  const focusItem = useCallback((id: number) => {
    const nextElement = itemRefs.current.get(id);
    if (nextElement) {
      nextElement.focus({ preventScroll: true });
      nextElement.scrollIntoView?.({ block: 'nearest' });
    }
  }, []);

  const scrollItemIntoView = useCallback((id: number) => {
    itemRefs.current.get(id)?.scrollIntoView?.({ block: 'nearest' });
  }, []);

  const requestNavigation = (id: number) => {
    pendingFocusIdRef.current = id;
    void navigate(getContentPath(id), { replace: true });
  };

  const moveToIndex = (index: number) => {
    const nextItem = items[index];
    if (!nextItem) {
      return;
    }

    requestNavigation(nextItem.id);
  };

  useEffect(() => {
    const pendingFocusId = pendingFocusIdRef.current;
    if (pendingFocusId === undefined) {
      return;
    }

    if (location.pathname === getContentPath(pendingFocusId)) {
      pendingFocusIdRef.current = undefined;
      focusItem(pendingFocusId);
    } else if (location.pathname.startsWith('/content/')) {
      pendingFocusIdRef.current = undefined;
    }
  }, [focusItem, location.pathname]);

  const handleKeyDown = (
    event: KeyboardEvent<HTMLAnchorElement>,
    index: number,
  ) => {
    const arrowKey: ArrowKey | undefined =
      event.key === 'ArrowUp' || event.key === 'ArrowDown'
        ? event.key
        : undefined;
    const isArrowKey = arrowKey !== undefined;
    const isPageKey = event.key === 'PageUp' || event.key === 'PageDown';
    const isBoundaryKey = event.key === 'Home' || event.key === 'End';

    if (!isArrowKey && !isPageKey && !isBoundaryKey) {
      return;
    }

    event.preventDefault();
    if (!isArrowKey) {
      resetAcceleration();
    }
    if (isInteractionLocked) {
      return;
    }

    if (isBoundaryKey) {
      const nextIndex = event.key === 'Home' ? 0 : items.length - 1;
      if (nextIndex !== index) {
        moveToIndex(nextIndex);
      }
      return;
    }

    const direction =
      event.key === 'ArrowUp' || event.key === 'PageUp' ? -1 : 1;
    if (isArrowKey) {
      const now = performance.now();
      const current = accelerationRef.current;
      const isNewPress = !event.repeat || !current || current.key !== arrowKey;

      if (isNewPress) {
        accelerationRef.current = {
          key: arrowKey,
          startedAt: now,
          lastMovedAt: now,
        };
        const nextIndex = clampContentIndex(index, direction, items.length);
        if (nextIndex !== index) {
          moveToIndex(nextIndex);
        }
        return;
      }

      const interval = calculateArrowRepeatInterval(now - current.startedAt);
      if (now - current.lastMovedAt < interval) {
        return;
      }

      const nextIndex = clampContentIndex(index, direction, items.length);
      if (nextIndex !== index) {
        moveToIndex(nextIndex);
        current.lastMovedAt = now;
      }
      return;
    }

    const step = calculatePageStep(
      listRef.current?.clientHeight ?? 0,
      items[0]
        ? (itemRefs.current.get(items[0].id)?.getBoundingClientRect().height ??
            0)
        : 0,
    );
    const nextIndex = clampContentIndex(index, direction * step, items.length);
    if (nextIndex !== index) {
      moveToIndex(nextIndex);
    }
  };

  const handleListBlur = (event: FocusEvent<HTMLDivElement>) => {
    if (
      !event.relatedTarget ||
      !listRef.current?.contains(event.relatedTarget as Node)
    ) {
      resetAcceleration();
    }
  };

  return {
    listRef,
    focusItem,
    scrollItemIntoView,
    setItemRef: (id: number, element: HTMLAnchorElement | null) => {
      if (element) {
        itemRefs.current.set(id, element);
      } else {
        itemRefs.current.delete(id);
      }
    },
    handleKeyDown,
    handleKeyUp: (event: KeyboardEvent<HTMLAnchorElement>) => {
      if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
        resetAcceleration();
      }
    },
    handleListBlur,
  };
}
