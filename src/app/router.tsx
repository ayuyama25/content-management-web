import { createBrowserRouter } from 'react-router-dom';
import App, { ContentDetail } from '../App.tsx';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <App />,
    children: [
      {
        index: true,
        element: <p>サイドバーからコンテンツを選択してください。</p>,
      },
      {
        path: 'content/:id',
        element: <ContentDetail />,
      },
    ],
  },
]);
