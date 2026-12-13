import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import type { ContentResponse } from '../types/content.types.ts';
import {
  getContentIdFromPath,
  getContentPath,
  getLatestContent,
  isContentPath,
  isNewContentPath,
} from '../utils/content.utils.ts';

type ContentLocationState = {
  showList?: boolean;
  invalidIdNotice?: boolean;
};

function getLocationState(value: unknown): ContentLocationState {
  if (typeof value !== 'object' || value === null) {
    return {};
  }

  const state = value as Record<string, unknown>;
  return {
    showList: state.showList === true,
    invalidIdNotice: state.invalidIdNotice === true,
  };
}

export function useContentSelection(contents: ContentResponse[]) {
  const location = useLocation();
  const navigate = useNavigate();
  const locationState = getLocationState(location.state);
  const selectedId = getContentIdFromPath(location.pathname);
  const selectedContent = contents.find((content) => content.id === selectedId);
  const isNewContent = isNewContentPath(location.pathname);
  const showList = location.pathname === '/' && locationState.showList === true;
  const hasInvalidId =
    contents.length > 0 &&
    isContentPath(location.pathname) &&
    !isNewContent &&
    !selectedContent;
  const shouldRedirect =
    contents.length > 0 && !selectedContent && !showList && !isNewContent;

  useEffect(() => {
    if (!shouldRedirect) {
      return;
    }

    const latestContent = getLatestContent(contents);
    if (latestContent) {
      void navigate(getContentPath(latestContent.id), {
        replace: true,
        state: hasInvalidId ? { invalidIdNotice: true } : undefined,
      });
    }
  }, [hasInvalidId, navigate, shouldRedirect, contents]);

  return {
    selectedContent,
    selectedId,
    showList,
    isNewContent,
    isRedirecting: shouldRedirect,
    hasInvalidIdNotice: locationState.invalidIdNotice === true,
  };
}
