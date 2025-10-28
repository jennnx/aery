import { createBrowserRouter, Navigate } from 'react-router';
import App from '@/app';
import AppLayout from '@/components/app-layout';
import type { BreadcrumbHandle } from '@/lib/breadcrumbs';
import AppErrorBoundary from '@/pages/app-error-boundary';
import CallbackPage from '@/pages/callback';
import FeedbackPage from '@/pages/feedback';
import Home from '@/pages/home';
import LeadDetail from '@/pages/lead-detail';
import LeadResult from '@/pages/lead-result';
import Leads from '@/pages/leads';
import NewQuizPage from '@/pages/new-quiz';
import NotFoundPage from '@/pages/not-found';
import OnboardingPage from '@/pages/onboarding';
import OnboardingLoadingPage from '@/pages/onboarding-loading';
import PricingPage from '@/pages/pricing';
import ProfileDetail from '@/pages/profile-detail';
import Profiles from '@/pages/profiles';
import ProfilesNew from '@/pages/profiles-new';
import QuizDetailPage from '@/pages/quiz-detail';
import QuizEditorPage from '@/pages/quiz-editor';
import QuizPreviewPage from '@/pages/quiz-preview';
import Quizzes from '@/pages/quizzes';
import SettingsPage from '@/pages/settings';
import SettingsBillingPage from '@/pages/settings/billing';
import SettingsIntegrationsPage from '@/pages/settings/integrations';
import SettingsProfilePage from '@/pages/settings/profile';
import SuccessPage from '@/pages/success';
import AllBlocksPage from '@/pages/test/all-blocks';
import UILoaderPage from '@/pages/test/ui-loader';
import AuthGate from '@/routes/auth-gate';
import DevGate from '@/routes/dev-gate';
import OnboardingAndPricingGate from '@/routes/onboarding-gate';

const router = createBrowserRouter([
  {
    path: '/',
    element: <App />,
    errorElement: <AppErrorBoundary />,
    children: [
      {
        element: <AuthGate />,
        children: [
          // Public marketing-style routes (no sidebar/app layout)
          {
            path: 'pricing',
            element: <PricingPage />,
          },
          // Onboarding routes - accessible without being onboarded
          {
            path: 'onboarding',
            element: <OnboardingPage />,
          },
          {
            path: 'onboarding/loading',
            element: <OnboardingLoadingPage />,
          },
          // All other routes require onboarding
          {
            element: <OnboardingAndPricingGate />,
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
                    handle: {
                      breadcrumb: 'Profiles',
                      crumbHref: '/profiles',
                    } as BreadcrumbHandle,
                    children: [
                      {
                        index: true,
                        element: <Profiles />,
                      },
                      {
                        path: 'new',
                        element: <ProfilesNew />,
                        handle: {
                          breadcrumb: 'New Profile',
                        } as BreadcrumbHandle,
                      },
                      {
                        path: ':profileId',
                        element: <ProfileDetail />,
                        handle: {
                          breadcrumb: 'Profile Detail',
                        } as BreadcrumbHandle,
                      },
                    ],
                  },
                  {
                    path: 'quizzes',
                    element: <Quizzes />,
                    handle: { breadcrumb: 'Quizzes' } as BreadcrumbHandle,
                  },
                  {
                    path: 'leads',
                    handle: {
                      breadcrumb: 'Leads',
                      crumbHref: '/leads',
                    } as BreadcrumbHandle,
                    children: [
                      {
                        index: true,
                        element: <Leads />,
                      },
                      {
                        path: ':leadId',
                        element: <LeadDetail />,
                        handle: {
                          breadcrumb: 'Lead Detail',
                        } as BreadcrumbHandle,
                      },
                    ],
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
                        element: <Navigate to="/settings/profile" replace={true} />,
                      },
                      {
                        path: 'profile',
                        element: <SettingsProfilePage />,
                        handle: { breadcrumb: 'Profile' } as BreadcrumbHandle,
                      },
                      {
                        path: 'integrations',
                        element: <SettingsIntegrationsPage />,
                        handle: {
                          breadcrumb: 'Integrations',
                        } as BreadcrumbHandle,
                      },
                      {
                        path: 'billing',
                        element: <SettingsBillingPage />,
                        handle: { breadcrumb: 'Billing' } as BreadcrumbHandle,
                      },
                    ],
                  },
                  {
                    path: 'quizzes/new',
                    element: <NewQuizPage />,
                    handle: { breadcrumb: 'New Quiz' } as BreadcrumbHandle,
                  },
                  {
                    path: 'quizzes/:quizId',
                    element: <QuizDetailPage />,
                    handle: { breadcrumb: 'Quiz Detail' } as BreadcrumbHandle,
                  },
                  { path: 'pricing', element: <PricingPage /> },
                  { path: 'callback', element: <CallbackPage /> },
                  { path: 'success', element: <SuccessPage /> },
                  {
                    path: 'feedback',
                    element: <FeedbackPage />,
                    handle: { breadcrumb: 'Feedback' } as BreadcrumbHandle,
                  },
                ],
              },
              {
                path: 'quiz/:id/edit',
                element: <QuizEditorPage />,
              },
              {
                path: 'quiz/:id/preview',
                element: <QuizPreviewPage />,
              },
              {
                path: 'leads/:leadId/results',
                element: <LeadResult />,
              },
            ],
          },
        ],
      },
      // Catch-all 404 route
      {
        path: '*',
        element: <NotFoundPage />,
      },
      // DEV-only routes - bypass all auth/onboarding requirements
      {
        element: <DevGate />,
        children: [
          {
            path: 'test/all-blocks',
            element: <AllBlocksPage />,
          },
          {
            path: 'test/ui-loader',
            element: <UILoaderPage />,
          },
        ],
      },
    ],
  },
]);

export default router;
