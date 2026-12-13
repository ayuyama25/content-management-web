import { Link, useOutletContext } from 'react-router-dom';
import { useEffect, useRef } from 'react';
import type { ContentPageOutletContext } from '../../types/content.types.ts';
import { getContentTitle } from '../../utils/content.utils.ts';
import { StatusPanel } from '../common/StatusPanel.tsx';
import { ContentFieldEditor } from './ContentFieldEditor.tsx';

export function ContentDetail() {
  const { selectedContent: content, editor } =
    useOutletContext<ContentPageOutletContext>();
  const detailRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (detailRef.current) {
      detailRef.current.scrollTop = 0;
    }
  }, [content?.id]);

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

  return (
    <article
      ref={detailRef}
      className={`min-h-0 flex-1 ${detailOverflowClassName} bg-white px-4 py-5 md:px-[30px] md:py-[30px]`}
    >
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
        />
        <div className="mt-8">
          <ContentFieldEditor
            field="body"
            label="本文"
            displayValue={content.body ?? ''}
            editor={editor}
            multiline
          />
        </div>
      </div>
    </article>
  );
}
