import { createBrowserRouter, Navigate } from 'react-router';
import App from '@/app';
import AppLayout from '@/components/app-layout';
import Home from '@/pages/home';
import QuizEditorPage from '@/pages/quiz-editor';
import AuthGate from '@/routes/auth-gate';
import type { BreadcrumbHandle } from '@/lib/breadcrumbs';

const router = createBrowserRouter([
  {
    path: '/',
    element: <App />,
    children: [
      {
        element: <AuthGate />,
        children: [
          {
            element: <AppLayout />,
            // Pages that use the Breadcrumb + Sidebar layout
            children: [
              {
                index: true,
                element: <Home />,
                handle: { breadcrumb: 'Home' } as BreadcrumbHandle,
              },
              {
                path: 'callback',
                element: <Navigate to="/" replace />,
              },
            ],
          },
          {
            path: 'quiz/:id/edit',
            element: <QuizEditorPage />,
          },
        ],
      },
    ],
  },
]);

export default router;
