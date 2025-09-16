import { createBrowserRouter, Navigate } from 'react-router';
import App from '@/app';
import AppLayout from '@/components/app-layout';
import Home from '@/pages/home';
import Profiles from '@/pages/profiles';
import Quizzes from '@/pages/quizzes';
import Leads from '@/pages/leads';
import SettingsPage from '@/pages/settings';
import SettingsProfilePage from '@/pages/settings/profile';
import SettingsIntegrationsPage from '@/pages/settings/integrations';
import SettingsBillingPage from '@/pages/settings/billing';
import FeedbackPage from '@/pages/feedback';
import NewQuizPage from '@/pages/new-quiz';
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
                path: 'profiles',
                element: <Profiles />,
                handle: { breadcrumb: 'Profiles' } as BreadcrumbHandle,
              },
              {
                path: 'quizzes',
                element: <Quizzes />,
                handle: { breadcrumb: 'Quizzes' } as BreadcrumbHandle,
              },
              {
                path: 'leads',
                element: <Leads />,
                handle: { breadcrumb: 'Leads' } as BreadcrumbHandle,
              },
              {
                path: 'settings',
                element: <SettingsPage />,
                handle: {
                  breadcrumb: 'Settings',
                  crumbHref: '/settings',
                } as BreadcrumbHandle,
                children: [
                  {
                    index: true,
                    element: <Navigate to="/settings/profile" replace />,
                  },
                  {
                    path: 'profile',
                    element: <SettingsProfilePage />,
                    handle: { breadcrumb: 'Profile' } as BreadcrumbHandle,
                  },
                  {
                    path: 'integrations',
                    element: <SettingsIntegrationsPage />,
                    handle: { breadcrumb: 'Integrations' } as BreadcrumbHandle,
                  },
                  {
                    path: 'billing',
                    element: <SettingsBillingPage />,
                    handle: { breadcrumb: 'Billing' } as BreadcrumbHandle,
                  },
                ],
              },
              {
                path: 'feedback',
                element: <FeedbackPage />,
                handle: { breadcrumb: 'Feedback' } as BreadcrumbHandle,
              },
              {
                path: 'quizzes/new',
                element: <NewQuizPage />,
                handle: { breadcrumb: 'New Quiz' } as BreadcrumbHandle,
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
