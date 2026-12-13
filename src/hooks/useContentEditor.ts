import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useReducer, useRef, useState } from 'react';
import { updateContent } from '../lib/content.ts';
import { contentsQueryKey } from '../lib/queryKeys.ts';
import type {
  ContentEditorField,
  ContentEditorFieldView,
  ContentEditorView,
  ContentFieldError,
  ContentNotification,
  ContentResponse,
  ContentUpdateRequest,
} from '../types/content.types.ts';
import {
  CONTENT_INPUT_SAFE_LIMIT,
  validateContentField,
} from '../utils/content.validation.ts';
import { CONTENT_SAVE_FAILURE_MESSAGE } from '../utils/content.messages.ts';

const INVALID_SAVED_CONTENT_MESSAGE =
  '保存済みデータに不備があるため、通常の編集操作では保存できません。';

type EditorState = {
  sessionId: number;
  contentId: number;
  title: string;
  body: string;
  editing: Record<ContentEditorField, boolean>;
  composing: Record<ContentEditorField, boolean>;
  touched: Record<ContentEditorField, boolean>;
  errors: Partial<Record<ContentEditorField, ContentFieldError>>;
  success: Record<ContentEditorField, boolean>;
  noticeIds: Record<ContentEditorField, number>;
  notification?: ContentNotification;
};

type EditorAction =
  | { type: 'resetContent'; content: ContentResponse }
  | {
      type:
        | 'beginEdit'
        | 'cancel'
        | 'changeValue'
        | 'setComposing'
        | 'setError'
        | 'touch';
      sessionId: number;
      field: ContentEditorField;
      value?: string;
      error?: ContentFieldError;
      composing?: boolean;
    }
  | {
      type: 'saveSucceeded';
      sessionId: number;
      field: ContentEditorField;
      value: string;
      noticeId: number;
    }
  | {
      type: 'clearNotice';
      sessionId: number;
      field: ContentEditorField;
      noticeId: number;
    }
  | {
      type: 'setNotification';
      sessionId: number;
      notification: ContentNotification;
    }
  | { type: 'clearNotification'; sessionId: number };

function getEditableValue(value: string | null): string {
  return value ?? '';
}

function createEditorState(
  content: ContentResponse,
  sessionId: number,
): EditorState {
  return {
    sessionId,
    contentId: content.id,
    title: getEditableValue(content.title),
    body: getEditableValue(content.body),
    editing: { title: false, body: false },
    composing: { title: false, body: false },
    touched: { title: false, body: false },
    errors: {},
    success: { title: false, body: false },
    noticeIds: { title: 0, body: 0 },
  };
}

function updateField(
  state: EditorState,
  field: ContentEditorField,
  update: Partial<EditorState>,
): EditorState {
  return {
    ...state,
    ...update,
    errors: { ...state.errors, [field]: undefined },
  };
}

function editorReducer(
  state: EditorState | undefined,
  action: EditorAction,
): EditorState | undefined {
  if (action.type === 'resetContent') {
    if (state?.contentId === action.content.id) {
      return state;
    }
    return createEditorState(action.content, (state?.sessionId ?? 0) + 1);
  }

  if (!state || action.sessionId !== state.sessionId) {
    return state;
  }

  switch (action.type) {
    case 'beginEdit':
      return {
        ...state,
        [action.field]: action.value ?? state[action.field],
        editing: { ...state.editing, [action.field]: true },
        touched: { ...state.touched, [action.field]: false },
        errors: { ...state.errors, [action.field]: undefined },
      };
    case 'cancel':
      return {
        ...state,
        [action.field]: action.value ?? state[action.field],
        editing: { ...state.editing, [action.field]: false },
        touched: { ...state.touched, [action.field]: false },
        errors: { ...state.errors, [action.field]: undefined },
        success: { ...state.success, [action.field]: false },
        notification: undefined,
      };
    case 'changeValue':
      return updateField(state, action.field, {
        [action.field]: action.value ?? '',
        touched: { ...state.touched, [action.field]: true },
        success: { ...state.success, [action.field]: false },
      });
    case 'setComposing':
      return {
        ...state,
        composing: {
          ...state.composing,
          [action.field]: action.composing === true,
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
        errors: { ...state.errors, [action.field]: action.error },
        touched: { ...state.touched, [action.field]: true },
      };
    case 'saveSucceeded':
      return {
        ...state,
        [action.field]: action.value,
        editing: { ...state.editing, [action.field]: false },
        errors: { ...state.errors, [action.field]: undefined },
        success: { ...state.success, [action.field]: true },
        noticeIds: { ...state.noticeIds, [action.field]: action.noticeId },
        notification: undefined,
      };
    case 'clearNotice':
      if (state.noticeIds[action.field] !== action.noticeId) {
        return state;
      }
      return {
        ...state,
        success: { ...state.success, [action.field]: false },
      };
    case 'setNotification':
      return { ...state, notification: action.notification };
    case 'clearNotification':
      return { ...state, notification: undefined };
  }
}

function getLatestContent(
  queryClient: ReturnType<typeof useQueryClient>,
  contentId: number,
): ContentResponse | undefined {
  return queryClient
    .getQueryData<ContentResponse[]>(contentsQueryKey)
    ?.find((item) => item.id === contentId);
}

export function useContentEditor(
  content?: ContentResponse,
): ContentEditorView | undefined {
  const queryClient = useQueryClient();
  const [editorState, dispatch] = useReducer(
    editorReducer,
    content,
    (initialContent) =>
      initialContent ? createEditorState(initialContent, 1) : undefined,
  );
  const [saveInProgress, setSaveInProgress] = useState(false);
  const saveLock = useRef(false);
  const sessionIdRef = useRef(editorState?.sessionId);
  const successTimers = useRef<
    Partial<Record<ContentEditorField, ReturnType<typeof setTimeout>>>
  >({});

  useEffect(() => {
    if (content && editorState?.contentId !== content.id) {
      dispatch({ type: 'resetContent', content });
    }
  }, [content, editorState?.contentId]);

  useEffect(() => {
    const sessionId = editorState?.sessionId;
    sessionIdRef.current = sessionId;

    return () => {
      if (sessionIdRef.current === sessionId) {
        sessionIdRef.current = undefined;
      }
    };
  }, [editorState?.sessionId]);

  useEffect(() => {
    const timers = successTimers.current;
    return () => {
      Object.values(timers).forEach((timer) => {
        if (timer) {
          clearTimeout(timer);
        }
      });
    };
  }, []);

  const updateMutation = useMutation({
    mutationFn: async ({
      id,
      payload,
    }: {
      id: number;
      payload: ContentUpdateRequest;
    }) => {
      const updatedContent = await updateContent(id, payload);
      if (updatedContent.id !== id) {
        throw new Error('API response ID does not match the requested content');
      }
      return updatedContent;
    },
    retry: false,
  });

  if (!editorState) {
    return undefined;
  }

  const sessionId = editorState.sessionId;
  const editorContentId = editorState.contentId;
  const isCurrentSession = () => sessionIdRef.current === sessionId;
  const isSaving = saveInProgress || updateMutation.isPending;
  const isSaveLocked = () => saveLock.current || isSaving;

  const setFieldError = (
    field: ContentEditorField,
    error: ContentFieldError,
  ) => {
    if (isCurrentSession()) {
      dispatch({ type: 'setError', sessionId, field, error });
    }
  };

  const beginEdit = (field: ContentEditorField) => {
    if (isSaveLocked()) {
      return;
    }

    const latestContent = getLatestContent(queryClient, editorContentId);
    if (!latestContent) {
      setFieldError(field, {
        kind: 'technical',
        message: '保存済みデータを取得できないため編集を開始できません。',
      });
      return;
    }

    dispatch({
      type: 'beginEdit',
      sessionId,
      field,
      value: getEditableValue(latestContent[field]),
    });
  };

  const changeValue = (field: ContentEditorField, value: string) => {
    if (isSaveLocked()) {
      return;
    }

    if (value.length > CONTENT_INPUT_SAFE_LIMIT) {
      setFieldError(field, {
        kind: 'technical',
        message: '安全上限を超える入力は受け付けられません。',
      });
      return;
    }

    dispatch({ type: 'changeValue', sessionId, field, value });
  };

  const setComposing = (field: ContentEditorField, composing: boolean) => {
    if (isSaveLocked()) {
      return;
    }
    dispatch({ type: 'setComposing', sessionId, field, composing });
  };

  const cancel = (field: ContentEditorField) => {
    if (isSaveLocked()) {
      return;
    }

    const latestContent = getLatestContent(queryClient, editorContentId);
    if (!latestContent) {
      setFieldError(field, {
        kind: 'technical',
        message: '保存済みデータを取得できないため変更を破棄できません。',
      });
      return;
    }

    dispatch({
      type: 'cancel',
      sessionId,
      field,
      value: getEditableValue(latestContent[field]),
    });
  };

  const save = async (field: ContentEditorField) => {
    if (isSaveLocked() || editorState.composing[field]) {
      return;
    }

    const targetValue = editorState[field];
    const targetValidation = validateContentField(field, targetValue);
    if (!targetValidation.valid) {
      setFieldError(field, {
        kind: 'validation',
        code: targetValidation.code,
        message: targetValidation.message ?? '入力内容を確認してください。',
      });
      return;
    }

    saveLock.current = true;
    setSaveInProgress(true);
    try {
      await queryClient.cancelQueries({ queryKey: contentsQueryKey });
      const latestContent = getLatestContent(queryClient, editorContentId);
      if (!latestContent) {
        setFieldError(field, {
          kind: 'technical',
          message: '保存済みデータを取得できないため保存できません。',
        });
        return;
      }

      const otherField: ContentEditorField =
        field === 'title' ? 'body' : 'title';
      const latestValues = {
        title: getEditableValue(latestContent.title),
        body: getEditableValue(latestContent.body),
      };
      const validations = {
        title: validateContentField('title', latestValues.title),
        body: validateContentField('body', latestValues.body),
      };

      if (!validations.title.valid && !validations.body.valid) {
        setFieldError(field, {
          kind: 'validation',
          message: INVALID_SAVED_CONTENT_MESSAGE,
        });
        return;
      }

      if (!validations[otherField].valid) {
        setFieldError(field, {
          kind: 'validation',
          message: `${otherField === 'title' ? 'タイトル' : '本文'}を先に登録・修正してください。`,
        });
        return;
      }

      const payload: ContentUpdateRequest = {
        title: field === 'title' ? targetValue : latestValues.title,
        body: field === 'body' ? targetValue : latestValues.body,
      };
      const updatedContent = await updateMutation.mutateAsync({
        id: editorContentId,
        payload,
      });

      queryClient.setQueryData<ContentResponse[]>(
        contentsQueryKey,
        (currentContents) =>
          currentContents?.map((item) =>
            item.id === updatedContent.id ? updatedContent : item,
          ),
      );

      if (!isCurrentSession()) {
        return;
      }

      const noticeId = editorState.noticeIds[field] + 1;
      dispatch({
        type: 'saveSucceeded',
        sessionId,
        field,
        value: getEditableValue(updatedContent[field]),
        noticeId,
      });
      if (successTimers.current[field]) {
        clearTimeout(successTimers.current[field]);
      }
      successTimers.current[field] = setTimeout(() => {
        if (sessionIdRef.current !== sessionId) {
          return;
        }
        dispatch({ type: 'clearNotice', sessionId, field, noticeId });
      }, 2_000);
    } catch {
      if (isCurrentSession()) {
        dispatch({
          type: 'setNotification',
          sessionId,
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

  const createFieldView = (
    field: ContentEditorField,
  ): ContentEditorFieldView => {
    const value = editorState[field];
    const savedContent = getLatestContent(queryClient, editorContentId);
    const savedValue = savedContent
      ? getEditableValue(savedContent[field])
      : undefined;

    return {
      value,
      isEditing: editorState.editing[field],
      isDirty:
        editorState.editing[field] &&
        savedValue !== undefined &&
        value !== savedValue,
      isComposing: editorState.composing[field],
      isTouched: editorState.touched[field],
      validation: validateContentField(field, value),
      error: editorState.errors[field],
      isSuccessVisible: editorState.success[field],
    };
  };

  const titleView = createFieldView('title');
  const bodyView = createFieldView('body');

  return {
    contentId: editorContentId,
    title: titleView,
    body: bodyView,
    hasUnsavedChanges: titleView.isDirty || bodyView.isDirty,
    isSaving,
    notification: editorState.notification,
    beginEdit,
    changeValue,
    setComposing,
    touch: (field) => {
      if (!isSaveLocked()) {
        dispatch({ type: 'touch', sessionId, field });
      }
    },
    save: (field) => void save(field),
    cancel,
    dismissNotification: () => {
      if (!isSaveLocked() && isCurrentSession()) {
        dispatch({ type: 'clearNotification', sessionId });
      }
    },
  };
}
