import { useQuery } from '@tanstack/react-query';
import { Link, Outlet, useOutletContext, useParams } from 'react-router-dom';
import { getContents } from './lib/content.ts';
import type { ContentResponse } from './types/content.types.ts';

function useContents() {
  return useQuery({
    queryKey: ['contents'],
    queryFn: ({ signal }) => getContents(signal),
  });
}

function ContentList({ contents }: { contents: ContentResponse[] }) {
  return (
    <nav aria-label="コンテンツ一覧">
      <h2>コンテンツ</h2>
      <ul>
        {contents.map((content) => (
          <li key={content.id}>
            <Link to={`/content/${content.id}`}>
              {content.title || '無題のコンテンツ'}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function ContentDetail() {
  const { id } = useParams();
  const contents = useOutletContext<ContentResponse[]>();
  const content = contents.find((item) => item.id === Number(id));

  if (!content) {
    return <p role="status">指定されたコンテンツは一覧にありません。</p>;
  }

  return (
    <article>
      <h1>{content.title || '無題のコンテンツ'}</h1>
      <p className="whitespace-pre-wrap">{content.body ?? ''}</p>
    </article>
  );
}

function App() {
  const contentsQuery = useContents();

  if (contentsQuery.isPending) {
    return <p role="status">読み込み中…</p>;
  }

  if (contentsQuery.isError) {
    return (
      <p role="alert">
        コンテンツの取得に失敗しました: {contentsQuery.error.message}
      </p>
    );
  }

  return (
    <main className="mx-auto grid min-h-screen max-w-6xl gap-8 p-8 md:grid-cols-[16rem_1fr]">
      <ContentList contents={contentsQuery.data} />
      <Outlet context={contentsQuery.data} />
    </main>
  );
}

export default App;
