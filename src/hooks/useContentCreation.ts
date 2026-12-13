import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useReducer, useRef, useState } from 'react';
import { ApiRequestError } from '../lib/api.ts';
import { createContent } from '../lib/content.ts';
import { contentsQueryKey } from '../lib/queryKeys.ts';
import type {
  ContentCreateRequest,
  ContentCreationView,
  ContentEditorField,
  ContentFieldError,
  ContentNotification,
  ContentResponse,
} from '../types/content.types.ts';
import {
  CONTENT_INPUT_SAFE_LIMIT,
  validateContentField,
} from '../utils/content.validation.ts';
import {
  CONTENT_LIST_REFRESH_FAILURE_MESSAGE,
  CONTENT_SAVE_FAILURE_MESSAGE,
} from '../utils/content.messages.ts';

export type ContentCreationSession = {
  draftSessionId: string;
  previousContentId?: number;
};

type CreationState = {
  sessionId: string;
  title: string;
  body: string;
  composing: Record<ContentEditorField, boolean>;
  touched: Record<ContentEditorField, boolean>;
  errors: Partial<Record<ContentEditorField, ContentFieldError>>;
  hasResultUnknown: boolean;
  refreshStatus: 'idle' | 'pending' | 'succeeded' | 'failed';
  notification?: ContentNotification;
};

type CreationAction =
  | { type: 'initialize'; session: ContentCreationSession }
  | {
      type: 'changeValue';
      field: ContentEditorField;
      value: string;
    }
  | {
      type: 'setComposing';
      field: ContentEditorField;
      isComposing: boolean;
    }
  | { type: 'touch'; field: ContentEditorField }
  | { type: 'setError'; field: ContentEditorField; error: ContentFieldError }
  | { type: 'setResultUnknown' }
  | { type: 'setRefreshPending' }
  | { type: 'setRefreshSucceeded' }
  | { type: 'setRefreshError'; error: string }
  | { type: 'setNotification'; notification: ContentNotification }
  | { type: 'clearNotification' };

function createCreationState(session: ContentCreationSession): CreationState {
  return {
    sessionId: session.draftSessionId,
    title: '',
    body: '',
    composing: { title: false, body: false },
    touched: { title: false, body: false },
    errors: {},
    hasResultUnknown: false,
    refreshStatus: 'idle',
  };
}

function creationReducer(
  state: CreationState | undefined,
  action: CreationAction,
): CreationState {
  if (action.type === 'initialize') {
    if (state?.sessionId === action.session.draftSessionId) {
      return state;
    }
    return createCreationState(action.session);
  }

  if (!state) {
    return state!;
  }

  switch (action.type) {
    case 'changeValue':
      return {
        ...state,
        [action.field]: action.value,
        touched: { ...state.touched, [action.field]: true },
        errors: { ...state.errors, [action.field]: undefined },
      };
    case 'setComposing':
      return {
        ...state,
        composing: {
          ...state.composing,
          [action.field]: action.isComposing,
        },
      };
    case 'touch':
      return {
        ...state,
        touched: { ...state.touched, [action.field]: true },
      };
    case 'setError':
      return {
        ...state,
        touched: { ...state.touched, [action.field]: true },
        errors: { ...state.errors, [action.field]: action.error },
      };
    case 'setResultUnknown':
      return { ...state, hasResultUnknown: true };
    case 'setRefreshPending':
      return {
        ...state,
        refreshStatus: 'pending',
        notification: undefined,
      };
    case 'setRefreshSucceeded':
      return {
        ...state,
        refreshStatus: 'succeeded',
        notification: undefined,
      };
    case 'setRefreshError':
      return {
        ...state,
        refreshStatus: 'failed',
        notification: { kind: 'error', message: action.error },
      };
    case 'setNotification':
      return { ...state, notification: action.notification };
    case 'clearNotification':
      return { ...state, notification: undefined };
  }
}

function isResultUnknown(error: unknown): boolean {
  return (
    error instanceof ApiRequestError &&
    (error.kind === 'network' ||
      error.kind === 'response' ||
      (error.kind === 'http' && (error.status ?? 0) >= 500))
  );
}

type UseContentCreationOptions = {
  session?: ContentCreationSession;
  onSuccess: (content: ContentResponse) => void;
  onCancel: () => void;
  refetchContents: () => Promise<unknown>;
};

export function useContentCreation({
  session,
  onSuccess,
  onCancel,
  refetchContents,
}: UseContentCreationOptions): ContentCreationView | undefined {
  const queryClient = useQueryClient();
  const [state, dispatch] = useReducer(
    creationReducer,
    session,
    (initialSession) =>
      initialSession ? createCreationState(initialSession) : undefined,
  );
  const [saveInProgress, setSaveInProgress] = useState(false);
  const saveLock = useRef(false);

  useEffect(() => {
    if (session && state?.sessionId !== session.draftSessionId) {
      dispatch({ type: 'initialize', session });
    }
  }, [session, state?.sessionId]);

  const createMutation = useMutation({
    mutationFn: ({
      payload,
      signal,
    }: {
      payload: ContentCreateRequest;
      signal?: AbortSignal;
    }) => createContent(payload, signal),
    retry: false,
  });

  useEffect(() => {
    if (!state?.hasResultUnknown || state.refreshStatus !== 'idle') {
      return;
    }

    dispatch({ type: 'setRefreshPending' });
    void refetchContents()
      .then(() => {
        dispatch({ type: 'setRefreshSucceeded' });
      })
      .catch(() => {
        dispatch({
          type: 'setRefreshError',
          error: CONTENT_LIST_REFRESH_FAILURE_MESSAGE,
        });
      });
  }, [refetchContents, state?.hasResultUnknown, state?.refreshStatus]);

  if (!state) {
    return undefined;
  }

  const isSaving = saveInProgress || createMutation.isPending;
  const isRefreshing = state.refreshStatus === 'pending';
  const isInteractionLocked = isSaving || isRefreshing;
  const titleValidation = validateContentField('title', state.title);
  const bodyValidation = validateContentField('body', state.body);
  const canSave =
    titleValidation.valid &&
    bodyValidation.valid &&
    !state.composing.title &&
    !state.composing.body &&
    !isSaving &&
    !isRefreshing &&
    !state.hasResultUnknown;

  const changeValue = (field: ContentEditorField, value: string) => {
    if (isInteractionLocked || value.length > CONTENT_INPUT_SAFE_LIMIT) {
      if (value.length > CONTENT_INPUT_SAFE_LIMIT) {
        dispatch({
          type: 'setError',
          field,
          error: {
            kind: 'technical',
            message: '安全上限を超える入力は受け付けられません。',
          },
        });
      }
      return;
    }

    dispatch({ type: 'changeValue', field, value });
  };

  const setComposing = (field: ContentEditorField, isComposing: boolean) => {
    if (!isSaving && !isRefreshing) {
      dispatch({ type: 'setComposing', field, isComposing });
    }
  };

  const save = async (allowResultUnknownRetry = false) => {
    if (
      saveLock.current ||
      isSaving ||
      isRefreshing ||
      (state.hasResultUnknown &&
        (!allowResultUnknownRetry || state.refreshStatus !== 'succeeded'))
    ) {
      return;
    }

    if (!titleValidation.valid || !bodyValidation.valid) {
      if (!titleValidation.valid) {
        dispatch({
          type: 'setError',
          field: 'title',
          error: {
            kind: 'validation',
            code: titleValidation.code,
            message: titleValidation.message ?? '入力内容を確認してください。',
          },
        });
      }
      if (!bodyValidation.valid) {
        dispatch({
          type: 'setError',
          field: 'body',
          error: {
            kind: 'validation',
            code: bodyValidation.code,
            message: bodyValidation.message ?? '入力内容を確認してください。',
          },
        });
      }
      return;
    }

    saveLock.current = true;
    setSaveInProgress(true);
    try {
      await queryClient.cancelQueries({ queryKey: contentsQueryKey });
      const createdContent = await createMutation.mutateAsync({
        payload: { title: state.title, body: state.body },
      });

      queryClient.setQueryData<ContentResponse[]>(
        contentsQueryKey,
        (currentContents) => {
          const current = currentContents ?? [];
          const existingIndex = current.findIndex(
            (content) => content.id === createdContent.id,
          );
          if (existingIndex < 0) {
            return [...current, createdContent];
          }

          return current.map((content, index) =>
            index === existingIndex ? createdContent : content,
          );
        },
      );
      onSuccess(createdContent);
    } catch (error) {
      if (isResultUnknown(error)) {
        dispatch({ type: 'setResultUnknown' });
      } else {
        dispatch({
          type: 'setNotification',
          notification: {
            kind: 'error',
            message: CONTENT_SAVE_FAILURE_MESSAGE,
          },
        });
      }
    } finally {
      saveLock.current = false;
      setSaveInProgress(false);
    }
  };

  const refreshList = async () => {
    if (saveLock.current || isSaving || isRefreshing) {
      return;
    }

    dispatch({ type: 'setRefreshPending' });
    try {
      await refetchContents();
      dispatch({ type: 'setRefreshSucceeded' });
    } catch {
      dispatch({
        type: 'setRefreshError',
        error: CONTENT_LIST_REFRESH_FAILURE_MESSAGE,
      });
    }
  };

  return {
    title: {
      value: state.title,
      isComposing: state.composing.title,
      isTouched: state.touched.title,
      validation: titleValidation,
      error: state.errors.title,
    },
    body: {
      value: state.body,
      isComposing: state.composing.body,
      isTouched: state.touched.body,
      validation: bodyValidation,
      error: state.errors.body,
    },
    hasUnsavedChanges: state.title !== '' || state.body !== '',
    isSaving,
    isRefreshing,
    hasResultUnknown: state.hasResultUnknown,
    canRetry: state.refreshStatus === 'succeeded',
    notification: state.notification,
    canSave,
    changeValue,
    setComposing,
    touch: (field) => {
      if (!isSaving && !isRefreshing) {
        dispatch({ type: 'touch', field });
      }
    },
    save: () => void save(),
    retrySave: () => void save(true),
    refreshList: () => void refreshList(),
    dismissNotification: () => {
      if (!isSaving && !isRefreshing) {
        dispatch({ type: 'clearNotification' });
      }
    },
    cancel: () => {
      if (!saveLock.current && !isSaving && !isRefreshing) {
        onCancel();
      }
    },
  };
}
