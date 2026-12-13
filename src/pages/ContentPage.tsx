import { useContents } from '../hooks/useContents.ts';
import { useContentEditor } from '../hooks/useContentEditor.ts';
import { useContentSelection } from '../hooks/useContentSelection.ts';
import { Outlet } from 'react-router-dom';
import { ContentLayout } from '../components/content/ContentLayout.tsx';
import { ContentSidebar } from '../components/content/ContentSidebar.tsx';
import { StatusPanel } from '../components/common/StatusPanel.tsx';
import { getContentTitle, sortContents } from '../utils/content.utils.ts';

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

  if (contentsQuery.isError) {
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
    />
  );
}

function ContentEditorWorkspace({
  contents,
  listItems,
  selection,
}: {
  contents: NonNullable<ReturnType<typeof useContents>['data']>;
  listItems: { id: number; title: string }[];
  selection: ReturnType<typeof useContentSelection>;
}) {
  const editor = useContentEditor(selection.selectedContent);
  const showSidebarOnMobile = !selection.selectedContent || selection.showList;
  const showDetailOnMobile =
    Boolean(selection.selectedContent) && !selection.showList;

  return (
    <ContentLayout
      showSidebarOnMobile={showSidebarOnMobile}
      showDetailOnMobile={showDetailOnMobile}
      sidebar={(onCollapse) => (
        <ContentSidebar
          items={listItems}
          selectedId={selection.selectedId}
          onCollapse={onCollapse}
          isInteractionLocked={editor?.isSaving}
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
          {contents.length === 0 ? (
            <StatusPanel>コンテンツがありません。</StatusPanel>
          ) : selection.isRedirecting ? (
            <StatusPanel>ページを選択しています…</StatusPanel>
          ) : (
            <Outlet
              context={{
                selectedContent: selection.selectedContent,
                editor,
              }}
            />
          )}
        </>
      }
    />
  );
}
