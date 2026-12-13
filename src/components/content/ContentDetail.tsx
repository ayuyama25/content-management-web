import { Link, useOutletContext } from 'react-router-dom';
import { useEffect, useRef } from 'react';
import type { ContentPageOutletContext } from '../../types/content.types.ts';
import { getContentTitle } from '../../utils/content.utils.ts';
import { StatusPanel } from '../common/StatusPanel.tsx';
import { ContentNotification } from '../common/ContentNotification.tsx';
import { ContentSuccessNotice } from '../common/ContentSuccessNotice.tsx';
import { ContentFieldEditor } from './ContentFieldEditor.tsx';
import { ContentCreationEditor } from './ContentCreationEditor.tsx';
import { CONTENT_FIELD_STACK_GAP_CLASS_NAME } from './contentField.styles.ts';

export function ContentDetail() {
  const {
    selectedContent: content,
    editor,
    creation,
    successNotification,
    onCancelField,
    onCancelCreation,
  } = useOutletContext<ContentPageOutletContext>();
  const detailRef = useRef<HTMLElement>(null);
  const hasCreation = Boolean(creation);

  useEffect(() => {
    if (detailRef.current) {
      detailRef.current.scrollTop = 0;
    }
  }, [content?.id, hasCreation]);

  if (creation) {
    return (
      <article
        ref={detailRef}
        className="relative min-h-0 flex-1 overflow-y-auto content-native-scroll bg-white px-4 py-5 md:px-[30px] md:py-[30px]"
      >
        {creation.notification && (
          <ContentNotification
            notification={creation.notification}
            onClose={creation.dismissNotification}
          />
        )}
        <div className="mx-auto min-h-full max-w-[1415px] rounded-2xl bg-content-surface p-[30px]">
          <Link
            to="/"
            state={{ showList: true }}
            aria-disabled={creation.isSaving || creation.isRefreshing}
            onClick={(event) => {
              if (creation.isSaving || creation.isRefreshing) {
                event.preventDefault();
              }
            }}
            className="mb-6 inline-flex text-sm font-bold text-content-primary underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-content-action md:hidden"
          >
            一覧に戻る
          </Link>
          <ContentCreationEditor
            creation={creation}
            onCancel={onCancelCreation}
          />
        </div>
      </article>
    );
  }

  if (!content) {
    return (
      <StatusPanel>
        <span>ページを選択してください。</span>
      </StatusPanel>
    );
  }

  if (!editor || editor.contentId !== content.id) {
    return <StatusPanel>編集状態を準備しています…</StatusPanel>;
  }

  const detailOverflowClassName = editor.body.isEditing
    ? 'overflow-y-auto content-native-scroll'
    : 'overflow-hidden';
  const isSuccessVisible =
    editor.title.isSuccessVisible ||
    editor.body.isSuccessVisible ||
    (successNotification?.contentId === content.id &&
      successNotification.field === 'title');

  return (
    <article
      ref={detailRef}
      className={`relative min-h-0 flex-1 ${detailOverflowClassName} bg-white px-4 py-5 md:px-[30px] md:py-[30px]`}
    >
      <ContentSuccessNotice visible={isSuccessVisible} />
      {editor.notification && (
        <ContentNotification
          notification={editor.notification}
          onClose={editor.dismissNotification}
        />
      )}
      <div className="mx-auto min-h-full max-w-[1415px] rounded-2xl bg-content-surface p-[30px]">
        <Link
          to="/"
          state={{ showList: true }}
          aria-disabled={editor.isSaving}
          onClick={(event) => {
            if (editor.isSaving) {
              event.preventDefault();
            }
          }}
          className="mb-6 inline-flex text-sm font-bold text-content-primary underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-content-action md:hidden"
        >
          一覧に戻る
        </Link>
        <ContentFieldEditor
          field="title"
          label="タイトル"
          displayValue={getContentTitle(content.title)}
          editor={editor}
          onCancel={onCancelField}
        />
        <div className={CONTENT_FIELD_STACK_GAP_CLASS_NAME}>
          <ContentFieldEditor
            field="body"
            label="本文"
            displayValue={content.body ?? ''}
            editor={editor}
            multiline
            onCancel={onCancelField}
          />
        </div>
      </div>
    </article>
  );
}
