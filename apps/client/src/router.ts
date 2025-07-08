import { createRouter, createWebHistory } from 'vue-router'
import type { RouteRecordRaw } from 'vue-router'

// Import module routes
import { authRoutes } from '@/modules/auth/routes'
import { businessProfileRoutes } from '@/modules/business-profile/routes'
import { dashboardRoutes } from '@/modules/dashboard/routes'
import { quizRoutes } from '@/modules/quizzes/routes'
import { settingsRoutes } from '@/modules/settings/routes'

// Lazy-load the application shell so it's only fetched once
const AppShellLayout = () => import('@/modules/shared/layouts/app/AppSidebarLayout.vue')
const MinimalLayout = () => import('@/modules/shared/layouts/app/MinimalLayout.vue')

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    component: AppShellLayout,
    children: [
      ...dashboardRoutes,
      ...businessProfileRoutes,
      ...quizRoutes.filter((route) => route.name !== 'quizzes.edit'),
      ...settingsRoutes,
    ],
  },
  {
    path: '/quizzes/:id/edit',
    component: MinimalLayout,
    children: [
      {
        path: '',
        name: 'quizzes.edit',
        component: () => import('@/modules/quizzes/pages/EditQuiz.vue'),
        meta: {
          breadcrumbs: [
            { title: 'Quizzes', href: '/quizzes' },
            { title: 'Details', href: '/quizzes/:id' },
            { title: 'Edit', href: '/quizzes/:id/edit' },
          ],
        },
      },
    ],
  },
  ...authRoutes,
  // Catch-all 404
  {
    path: '/:pathMatch(.*)*',
    redirect: '/dashboard',
  },
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
})

export default router
