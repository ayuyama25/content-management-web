import { useContents } from '../hooks/useContents.ts';
import { useContentEditor } from '../hooks/useContentEditor.ts';
import {
  type ContentCreationSession,
  useContentCreation,
} from '../hooks/useContentCreation.ts';
import { useContentSelection } from '../hooks/useContentSelection.ts';
import { useContentDeletion } from '../hooks/useContentDeletion.ts';
import {
  Outlet,
  useBeforeUnload,
  useBlocker,
  useLocation,
  useNavigate,
} from 'react-router-dom';
import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { ContentLayout } from '../components/content/ContentLayout.tsx';
import { ContentSidebar } from '../components/content/ContentSidebar.tsx';
import { DeleteContentDialog } from '../components/content/DeleteContentDialog.tsx';
import { DiscardChangesDialog } from '../components/content/DiscardChangesDialog.tsx';
import { StatusPanel } from '../components/common/StatusPanel.tsx';
import { ContentNotification } from '../components/common/ContentNotification.tsx';
import { ContentSuccessNotice } from '../components/common/ContentSuccessNotice.tsx';
import type {
  ContentListItem,
  ContentSuccessNotification,
} from '../types/content.types.ts';
import {
  getContentPath,
  getContentIdAfterDeletion,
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

type PendingConfirmation =
  | { kind: 'create' }
  | { kind: 'listEdit' }
  | { kind: 'fieldCancel'; field: 'title' | 'body' }
  | { kind: 'creationCancel' }
  | { kind: 'deleteBeforeNavigate'; target: ContentListItem };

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
      return {};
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
  const [deleteTarget, setDeleteTarget] = useState<ContentListItem>();
  const [pendingConfirmation, setPendingConfirmation] =
    useState<PendingConfirmation>();
  const [focusItemId, setFocusItemId] = useState<number>();
  const [deleteSuccess, setDeleteSuccess] = useState<{
    message: string;
  }>();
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
      flushSync(() => {
        dispatchCreationWorkspace({ type: 'discard' });
      });
      void navigate(getContentPath(createdContent.id), {
        replace: true,
        flushSync: true,
      });
      setIsListEditing(false);
    },
    onCancel: () => {
      const previousContent = contents.find(
        (content) => content.id === creationSession?.previousContentId,
      );
      flushSync(() => {
        dispatchCreationWorkspace({ type: 'discard' });
      });
      void navigate(
        previousContent ? getContentPath(previousContent.id) : '/',
        { replace: true, flushSync: true },
      );
      setIsListEditing(false);
    },
    refetchContents,
  });
  const deletion = useContentDeletion({
    onDeleted: (deletedId, contentsBeforeDeletion, successMessage) => {
      const nextId = getContentIdAfterDeletion(
        contentsBeforeDeletion,
        deletedId,
        selection.selectedId,
      );
      setFocusItemId(nextId);
      setDeleteSuccess({ message: successMessage });
      if (selection.selectedId === deletedId) {
        void navigate(nextId ? getContentPath(nextId) : '/', {
          replace: true,
          flushSync: true,
          state: nextId ? undefined : { showList: true },
        });
      }
    },
  });

  const hasActiveCreationSession =
    creationSession !== undefined && creation !== undefined;
  const isInteractionLocked =
    editor?.isSaving ||
    (hasActiveCreationSession && creation.isSaving) ||
    (hasActiveCreationSession && creation.isRefreshing) ||
    deletion.isDeleting ||
    deletion.isRefreshing ||
    deletion.isBlocked;
  const hasUnsavedChanges =
    editor?.hasUnsavedChanges === true ||
    (hasActiveCreationSession && creation.hasUnsavedChanges);
  const blocker = useBlocker(({ nextLocation }) => {
    const isApprovedInternalNavigation =
      creationNavigation?.kind === 'exit' &&
      nextLocation.pathname === creationNavigation.targetPath;

    if (!hasUnsavedChanges || isApprovedInternalNavigation) {
      return false;
    }

    const keepsCurrentSession = hasActiveCreationSession
      ? nextLocation.pathname === '/' ||
        nextLocation.pathname === NEW_CONTENT_PATH
      : nextLocation.pathname === '/' ||
        (editor && nextLocation.pathname === getContentPath(editor.contentId));

    return !keepsCurrentSession;
  });

  useBeforeUnload(
    useCallback(
      (event) => {
        if (hasUnsavedChanges) {
          event.preventDefault();
          event.returnValue = '';
        }
      },
      [hasUnsavedChanges],
    ),
  );

  useEffect(() => {
    if (!successNotification) {
      return;
    }

    const timer = setTimeout(() => {
      setSuccessNotification(undefined);
    }, 2000);

    return () => clearTimeout(timer);
  }, [successNotification]);
  useEffect(() => {
    if (!deleteSuccess) {
      return;
    }

    const timer = setTimeout(() => {
      setDeleteSuccess(undefined);
    }, 2000);

    return () => clearTimeout(timer);
  }, [deleteSuccess]);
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

  const discardEditorChanges = useCallback(() => {
    if (editor?.title.isEditing) {
      editor.cancel('title');
    }
    if (editor?.body.isEditing) {
      editor.cancel('body');
    }
  }, [editor]);

  const performCreate = useCallback(() => {
    if (creationSession || editor?.isSaving) {
      return;
    }

    discardEditorChanges();

    creationCounter.current += 1;
    const nextSession = {
      draftSessionId: `draft-${creationCounter.current}`,
      previousContentId: selection.selectedId,
    };
    setIsListEditing(false);
    dispatchCreationWorkspace({ type: 'start', session: nextSession });
    void navigate(NEW_CONTENT_PATH);
  }, [
    creationSession,
    discardEditorChanges,
    editor,
    navigate,
    selection.selectedId,
  ]);

  const performStartListEditing = useCallback(() => {
    discardEditorChanges();
    setIsListEditing(true);
  }, [discardEditorChanges]);

  const handleFinishListEditing = useCallback(() => {
    if (!isInteractionLocked) {
      setIsListEditing(false);
    }
  }, [isInteractionLocked]);

  const startDeleteTarget = useCallback(
    (target: ContentListItem) => {
      setDeleteTarget(target);
      if (selection.selectedId !== target.id) {
        void navigate(getContentPath(target.id));
      }
    },
    [navigate, selection.selectedId],
  );

  const executePendingAction = useCallback(
    (action: PendingConfirmation) => {
      switch (action.kind) {
        case 'create':
          performCreate();
          break;
        case 'listEdit':
          performStartListEditing();
          break;
        case 'fieldCancel':
          editor?.cancel(action.field);
          break;
        case 'creationCancel':
          creation?.cancel();
          break;
        case 'deleteBeforeNavigate':
          discardEditorChanges();
          if (creation?.hasUnsavedChanges) {
            dispatchCreationWorkspace({
              type: 'requestExit',
              targetPath: getContentPath(action.target.id),
            });
          }
          startDeleteTarget(action.target);
          break;
      }
    },
    [
      creation,
      discardEditorChanges,
      editor,
      performCreate,
      performStartListEditing,
      startDeleteTarget,
    ],
  );

  const requestAction = useCallback(
    (action: PendingConfirmation, shouldConfirm: boolean) => {
      if (isInteractionLocked) {
        return;
      }

      if (shouldConfirm) {
        setPendingConfirmation(action);
        return;
      }

      executePendingAction(action);
    },
    [executePendingAction, isInteractionLocked],
  );

  const handleCreate = useCallback(() => {
    requestAction({ kind: 'create' }, hasUnsavedChanges);
  }, [hasUnsavedChanges, requestAction]);

  const handleStartListEditing = useCallback(() => {
    requestAction({ kind: 'listEdit' }, hasUnsavedChanges);
  }, [hasUnsavedChanges, requestAction]);

  const handleDeleteRequest = useCallback(
    (id: number) => {
      if (isInteractionLocked) {
        return;
      }

      const target = listItems.find((item) => item.id === id);
      if (!target) {
        return;
      }

      if (
        hasUnsavedChanges &&
        (selection.selectedId !== id || selection.isNewContent)
      ) {
        requestAction({ kind: 'deleteBeforeNavigate', target }, true);
        return;
      }

      startDeleteTarget(target);
    },
    [
      hasUnsavedChanges,
      isInteractionLocked,
      listItems,
      requestAction,
      selection.isNewContent,
      selection.selectedId,
      startDeleteTarget,
    ],
  );

  const handleFieldCancel = useCallback(
    (field: 'title' | 'body') => {
      if (!editor) {
        return;
      }

      requestAction({ kind: 'fieldCancel', field }, editor[field].isDirty);
    },
    [editor, requestAction],
  );

  const handleCreationCancel = useCallback(() => {
    if (!creation) {
      return;
    }

    requestAction({ kind: 'creationCancel' }, creation.hasUnsavedChanges);
  }, [creation, requestAction]);

  const handleDeleteConfirm = useCallback(() => {
    if (!deleteTarget) {
      return;
    }

    const targetId = deleteTarget.id;
    if (selection.selectedId === targetId && editor?.hasUnsavedChanges) {
      discardEditorChanges();
    }
    setDeleteTarget(undefined);
    deletion.deleteContent(targetId);
  }, [
    deleteTarget,
    deletion,
    discardEditorChanges,
    editor,
    selection.selectedId,
  ]);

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
          onDelete={handleDeleteRequest}
          focusItemId={focusItemId}
        />
      )}
      detail={
        <>
          {deletion.notification && (
            <ContentNotification
              notification={deletion.notification}
              onClose={
                deletion.isBlocked ? undefined : deletion.dismissNotification
              }
              onAction={deletion.refreshList}
            />
          )}
          <ContentSuccessNotice
            visible={deleteSuccess !== undefined}
            message={deleteSuccess?.message ?? ''}
          />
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
                onCancelCreation: handleCreationCancel,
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
                onCancelField: handleFieldCancel,
              }}
            />
          )}
          {deleteTarget !== undefined &&
            selection.selectedId === deleteTarget.id &&
            selection.selectedContent?.id === deleteTarget.id && (
              <DeleteContentDialog
                open
                title={deleteTarget.title}
                hasUnsavedChanges={editor?.hasUnsavedChanges === true}
                onCancel={() => setDeleteTarget(undefined)}
                onConfirm={handleDeleteConfirm}
              />
            )}
          {pendingConfirmation !== undefined && deleteTarget === undefined && (
            <DiscardChangesDialog
              open
              isCreationCancel={pendingConfirmation.kind === 'creationCancel'}
              onCancel={() => {
                if (blocker.state === 'blocked') {
                  blocker.reset();
                }
                setPendingConfirmation(undefined);
              }}
              onConfirm={() => {
                const action = pendingConfirmation;
                if (blocker.state === 'blocked') {
                  blocker.reset();
                }
                setPendingConfirmation(undefined);
                executePendingAction(action);
              }}
            />
          )}
          {blocker.state === 'blocked' &&
            pendingConfirmation === undefined &&
            deleteTarget === undefined && (
              <DiscardChangesDialog
                open
                onCancel={blocker.reset}
                onConfirm={() => {
                  discardEditorChanges();
                  blocker.proceed();
                }}
              />
            )}
        </>
      }
    />
  );
}
