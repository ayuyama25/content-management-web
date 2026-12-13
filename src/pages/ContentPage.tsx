import { useContents } from '../hooks/useContents.ts';
import { useContentEditor } from '../hooks/useContentEditor.ts';
import {
  type ContentCreationSession,
  useContentCreation,
} from '../hooks/useContentCreation.ts';
import { useContentSelection } from '../hooks/useContentSelection.ts';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { ContentLayout } from '../components/content/ContentLayout.tsx';
import { ContentSidebar } from '../components/content/ContentSidebar.tsx';
import { StatusPanel } from '../components/common/StatusPanel.tsx';
import type { ContentSuccessNotification } from '../types/content.types.ts';
import {
  getContentPath,
  getContentTitle,
  getLatestContent,
  NEW_CONTENT_PATH,
  sortContents,
} from '../utils/content.utils.ts';

type CreationNavigationRequest =
  | {
      kind: 'enter';
      sessionId: string;
    }
  | {
      kind: 'exit';
      targetPath: string;
    };

type CreationWorkspaceState = {
  session?: ContentCreationSession;
  navigation?: CreationNavigationRequest;
};

type CreationWorkspaceAction =
  | { type: 'start'; session: ContentCreationSession }
  | { type: 'requestExit'; targetPath: string }
  | { type: 'completeEnter' }
  | { type: 'completeExit' }
  | { type: 'discard' };

function creationWorkspaceReducer(
  state: CreationWorkspaceState,
  action: CreationWorkspaceAction,
): CreationWorkspaceState {
  switch (action.type) {
    case 'start':
      if (state.session || state.navigation) {
        return state;
      }

      return {
        session: action.session,
        navigation: {
          kind: 'enter',
          sessionId: action.session.draftSessionId,
        },
      };
    case 'requestExit':
      return {
        ...state,
        navigation: {
          kind: 'exit',
          targetPath: action.targetPath,
        },
      };
    case 'completeEnter':
      return { ...state, navigation: undefined };
    case 'completeExit':
    case 'discard':
      return {};
  }
}

export function ContentPage() {
  const contentsQuery = useContents();
  const contents = contentsQuery.data ?? [];
  const selection = useContentSelection(contents);
  const listItems = sortContents(contents).map((content) => ({
    id: content.id,
    title: getContentTitle(content.title),
  }));

  if (contentsQuery.isPending) {
    return <StatusPanel variant="page">読み込み中…</StatusPanel>;
  }

  if (contentsQuery.isError && !contentsQuery.data) {
    return (
      <StatusPanel variant="page" role="alert">
        <p>コンテンツの取得に失敗しました。</p>
        <button
          type="button"
          onClick={() => void contentsQuery.refetch()}
          className="mt-4 rounded bg-content-action px-4 py-2 font-bold text-white hover:bg-content-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-content-action"
        >
          再読み込み
        </button>
      </StatusPanel>
    );
  }

  return (
    <ContentEditorWorkspace
      contents={contents}
      listItems={listItems}
      selection={selection}
      refetchContents={async () => {
        const result = await contentsQuery.refetch();
        if (result.isError) {
          throw new Error('Content list refresh failed');
        }
      }}
    />
  );
}

function ContentEditorWorkspace({
  contents,
  listItems,
  selection,
  refetchContents,
}: {
  contents: NonNullable<ReturnType<typeof useContents>['data']>;
  listItems: { id: number; title: string }[];
  selection: ReturnType<typeof useContentSelection>;
  refetchContents: () => Promise<unknown>;
}) {
  const location = useLocation();
  const navigate = useNavigate();
  const [creationWorkspace, dispatchCreationWorkspace] = useReducer(
    creationWorkspaceReducer,
    {},
  );
  const { session: creationSession, navigation: creationNavigation } =
    creationWorkspace;
  const [successNotification, setSuccessNotification] =
    useState<ContentSuccessNotification>();
  const [isListEditing, setIsListEditing] = useState(false);
  const creationCounter = useRef(0);
  const editor = useContentEditor(selection.selectedContent);
  const creation = useContentCreation({
    session: creationSession,
    onSuccess: (createdContent) => {
      setSuccessNotification({
        contentId: createdContent.id,
        field: 'title',
        operation: 'create',
      });
      dispatchCreationWorkspace({
        type: 'requestExit',
        targetPath: getContentPath(createdContent.id),
      });
      void navigate(getContentPath(createdContent.id), { replace: true });
      setIsListEditing(false);
    },
    onCancel: () => {
      const previousContent = contents.find(
        (content) => content.id === creationSession?.previousContentId,
      );
      dispatchCreationWorkspace({
        type: 'requestExit',
        targetPath: previousContent ? getContentPath(previousContent.id) : '/',
      });
      void navigate(
        previousContent ? getContentPath(previousContent.id) : '/',
        { replace: true },
      );
      setIsListEditing(false);
    },
    refetchContents,
  });

  useEffect(() => {
    if (!successNotification) {
      return;
    }

    const timer = setTimeout(() => {
      setSuccessNotification(undefined);
    }, 2000);

    return () => clearTimeout(timer);
  }, [successNotification]);
  const isInteractionLocked =
    editor?.isSaving || creation?.isSaving || creation?.isRefreshing;

  useEffect(() => {
    if (
      selection.isNewContent &&
      !creationSession &&
      !creationNavigation &&
      !selection.isRedirecting
    ) {
      const latestContent = getLatestContent(contents);
      void navigate(latestContent ? getContentPath(latestContent.id) : '/', {
        replace: true,
      });
    }
  }, [
    contents,
    creationSession,
    creationNavigation,
    navigate,
    selection.isNewContent,
    selection.isRedirecting,
  ]);

  useEffect(() => {
    if (!creationNavigation) {
      return;
    }

    if (creationNavigation.kind === 'enter') {
      if (creationSession?.draftSessionId !== creationNavigation.sessionId) {
        dispatchCreationWorkspace({ type: 'discard' });
        return;
      }

      if (selection.isNewContent) {
        dispatchCreationWorkspace({ type: 'completeEnter' });
      }
      return;
    }

    if (location.pathname === creationNavigation.targetPath) {
      dispatchCreationWorkspace({ type: 'completeExit' });
    }
  }, [
    creationNavigation,
    creationSession,
    location.pathname,
    selection.isNewContent,
  ]);

  useEffect(() => {
    if (
      creationSession &&
      !creationNavigation &&
      !selection.isNewContent &&
      !selection.showList
    ) {
      dispatchCreationWorkspace({ type: 'discard' });
    }
  }, [
    creationNavigation,
    creationSession,
    selection.isNewContent,
    selection.showList,
  ]);

  const handleCreate = useCallback(() => {
    if (creationSession || editor?.isSaving) {
      return;
    }

    if (editor?.title.isEditing) {
      editor.cancel('title');
    }
    if (editor?.body.isEditing) {
      editor.cancel('body');
    }

    creationCounter.current += 1;
    const nextSession = {
      draftSessionId: `draft-${creationCounter.current}`,
      previousContentId: selection.selectedId,
    };
    setIsListEditing(false);
    dispatchCreationWorkspace({ type: 'start', session: nextSession });
    void navigate(NEW_CONTENT_PATH);
  }, [creationSession, editor, navigate, selection.selectedId]);

  const handleStartListEditing = useCallback(() => {
    if (isInteractionLocked) {
      return;
    }

    if (editor?.title.isEditing) {
      editor.cancel('title');
    }
    if (editor?.body.isEditing) {
      editor.cancel('body');
    }
    setIsListEditing(true);
  }, [editor, isInteractionLocked]);

  const handleFinishListEditing = useCallback(() => {
    if (!isInteractionLocked) {
      setIsListEditing(false);
    }
  }, [isInteractionLocked]);

  const showSidebarOnMobile =
    selection.showList ||
    (!selection.selectedContent && !selection.isNewContent);
  const showDetailOnMobile =
    selection.isNewContent ||
    (Boolean(selection.selectedContent) && !selection.showList);

  return (
    <ContentLayout
      showSidebarOnMobile={showSidebarOnMobile}
      showDetailOnMobile={showDetailOnMobile}
      sidebar={(onCollapse) => (
        <ContentSidebar
          items={listItems}
          selectedId={selection.selectedId}
          onCollapse={onCollapse}
          isInteractionLocked={isInteractionLocked}
          isDraftActive={Boolean(creationSession)}
          isDraftSelected={selection.isNewContent}
          isListEditing={isListEditing}
          onStartEditing={handleStartListEditing}
          onFinishEditing={handleFinishListEditing}
          onCreate={handleCreate}
        />
      )}
      detail={
        <>
          {selection.hasInvalidIdNotice && contents.length > 0 && (
            <div
              role="status"
              className="absolute left-4 right-4 top-4 z-10 rounded border border-[#b3dff8] bg-content-selected px-4 py-3 text-sm text-content-primary shadow-sm md:left-auto md:right-6 md:w-auto"
            >
              指定されたページが見つからないため、最新更新ページを表示しています。
            </div>
          )}
          {selection.isNewContent && creation ? (
            <Outlet
              context={{
                selectedContent: undefined,
                editor: undefined,
                creation,
                successNotification: undefined,
              }}
            />
          ) : contents.length === 0 ? (
            <StatusPanel>コンテンツがありません。</StatusPanel>
          ) : selection.isRedirecting ? (
            <StatusPanel>ページを選択しています…</StatusPanel>
          ) : (
            <Outlet
              context={{
                selectedContent: selection.selectedContent,
                editor,
                creation: undefined,
                successNotification:
                  successNotification?.contentId === selection.selectedId
                    ? successNotification
                    : undefined,
              }}
            />
          )}
        </>
      }
    />
  );
}
