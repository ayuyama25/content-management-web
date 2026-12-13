import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { ApiRequestError } from '../lib/api.ts';
import { deleteContent, getContents } from '../lib/content.ts';
import { contentsQueryKey } from '../lib/queryKeys.ts';
import type {
  ContentNotification,
  ContentResponse,
} from '../types/content.types.ts';
import {
  CONTENT_DELETE_CONFIRMED_MESSAGE,
  CONTENT_DELETE_FAILURE_MESSAGE,
  CONTENT_DELETE_RESULT_UNKNOWN_MESSAGE,
  CONTENT_DELETE_SUCCESS_MESSAGE,
  CONTENT_LIST_REFRESH_FAILURE_MESSAGE,
} from '../utils/content.messages.ts';

type DeletionStatus = 'idle' | 'deleting' | 'refreshing' | 'blocked';

type UseContentDeletionOptions = {
  onDeleted: (
    deletedId: number,
    contentsBeforeDeletion: ContentResponse[],
    successMessage: string,
  ) => void;
};

function isResultUnknown(error: unknown): boolean {
  return (
    error instanceof ApiRequestError &&
    (error.kind === 'network' ||
      error.kind === 'response' ||
      (error.kind === 'http' &&
        (error.status === 400 || (error.status ?? 0) >= 500)))
  );
}

export function useContentDeletion({ onDeleted }: UseContentDeletionOptions) {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<DeletionStatus>('idle');
  const [verificationId, setVerificationId] = useState<number>();
  const [notification, setNotification] = useState<ContentNotification>();
  const deleteMutation = useMutation({
    mutationFn: ({ id, signal }: { id: number; signal?: AbortSignal }) =>
      deleteContent(id, signal),
    retry: false,
  });

  const completeDeletion = (
    deletedId: number,
    contentsBeforeDeletion: ContentResponse[],
    successMessage: string,
    contentsForCache = contentsBeforeDeletion,
  ) => {
    onDeleted(deletedId, contentsBeforeDeletion, successMessage);
    queryClient.setQueryData<ContentResponse[]>(contentsQueryKey, () =>
      contentsForCache.filter((content) => content.id !== deletedId),
    );
    setStatus('idle');
    setVerificationId(undefined);
  };

  const refreshAfterUnknown = async (
    deletedId: number,
    contentsBeforeDeletion: ContentResponse[],
  ) => {
    setStatus('refreshing');
    try {
      const refreshedContents = await queryClient.fetchQuery({
        queryKey: contentsQueryKey,
        queryFn: ({ signal }) => getContents(signal),
        retry: false,
      });
      queryClient.setQueryData(contentsQueryKey, refreshedContents);
      if (!refreshedContents.some((content) => content.id === deletedId)) {
        completeDeletion(
          deletedId,
          contentsBeforeDeletion,
          CONTENT_DELETE_CONFIRMED_MESSAGE,
          refreshedContents,
        );
        return;
      }

      setStatus('idle');
      setVerificationId(undefined);
      setNotification({
        kind: 'error',
        message: CONTENT_DELETE_RESULT_UNKNOWN_MESSAGE,
      });
    } catch {
      setStatus('blocked');
      setNotification({
        kind: 'error',
        message: CONTENT_LIST_REFRESH_FAILURE_MESSAGE,
        action: {
          label: '一覧を再取得',
        },
      });
    }
  };

  const executeDeletion = async (deletedId: number) => {
    if (status !== 'idle') {
      return;
    }

    const currentContents =
      queryClient.getQueryData<ContentResponse[]>(contentsQueryKey);
    if (!currentContents) {
      setNotification({
        kind: 'error',
        message: '一覧データを取得できないため削除できません。',
      });
      return;
    }

    setStatus('deleting');
    setVerificationId(deletedId);
    setNotification(undefined);
    try {
      await queryClient.cancelQueries({ queryKey: contentsQueryKey });
      await deleteMutation.mutateAsync({ id: deletedId });
      completeDeletion(
        deletedId,
        currentContents,
        CONTENT_DELETE_SUCCESS_MESSAGE,
      );
    } catch (error) {
      if (isResultUnknown(error)) {
        await refreshAfterUnknown(deletedId, currentContents);
        return;
      }

      setStatus('idle');
      setVerificationId(undefined);
      setNotification({
        kind: 'error',
        message: CONTENT_DELETE_FAILURE_MESSAGE,
      });
    }
  };

  const refreshList = () => {
    if (status !== 'blocked' || verificationId === undefined) {
      return;
    }

    const currentContents =
      queryClient.getQueryData<ContentResponse[]>(contentsQueryKey);
    if (!currentContents) {
      return;
    }

    void refreshAfterUnknown(verificationId, currentContents);
  };

  return {
    deleteContent: (id: number) => void executeDeletion(id),
    isDeleting: status === 'deleting',
    isRefreshing: status === 'refreshing',
    isBlocked: status === 'blocked',
    notification,
    refreshList,
    dismissNotification: () => setNotification(undefined),
  };
}
