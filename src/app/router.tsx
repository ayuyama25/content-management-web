import { createBrowserRouter } from 'react-router-dom';
import { ContentDetail } from '../components/content/ContentDetail.tsx';
import { ContentPage } from '../pages/ContentPage.tsx';
import { CONTENT_ROUTE, NEW_CONTENT_ROUTE } from '../utils/content.utils.ts';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <ContentPage />,
    children: [
      {
        index: true,
        element: <p role="status">ページがありません。</p>,
      },
      {
        path: CONTENT_ROUTE,
        element: <ContentDetail />,
      },
      {
        path: NEW_CONTENT_ROUTE,
        element: <ContentDetail />,
      },
      {
        path: '*',
        element: <p>ページを選択しています…</p>,
      },
    ],
  },
]);
