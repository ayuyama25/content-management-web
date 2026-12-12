import { Link, useOutletContext } from 'react-router-dom';
import { useEffect, useRef } from 'react';
import type { ContentPageOutletContext } from '../../types/content.types.ts';
import { getContentTitle } from '../../utils/content.utils.ts';
import { StatusPanel } from '../common/StatusPanel.tsx';

export function ContentDetail() {
  const { selectedContent: content } =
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

  return (
    <article
      ref={detailRef}
      className="min-h-0 flex-1 overflow-y-auto bg-white px-6 py-10 md:px-14 md:py-14"
    >
      <div className="mx-auto max-w-4xl">
        <Link
          to="/"
          state={{ showList: true }}
          className="mb-8 inline-flex text-sm font-bold text-content-primary underline md:hidden"
        >
          一覧に戻る
        </Link>
        <h1 className="break-words text-2xl font-bold leading-relaxed text-content-text md:text-3xl">
          {getContentTitle(content.title)}
        </h1>
        <div className="my-7 h-px bg-content-border" />
        <p className="whitespace-pre-wrap break-words text-base leading-8 text-content-body">
          {content.body ?? ''}
        </p>
      </div>
    </article>
  );
}
