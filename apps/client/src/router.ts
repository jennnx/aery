import { createRouter, createWebHistory } from 'vue-router'
import type { RouteRecordRaw } from 'vue-router'

// Import module routes
import { authRoutes } from '@/modules/auth/routes'
import { businessProfileRoutes } from '@/modules/business-profile/routes'
import { dashboardRoutes } from '@/modules/dashboard/routes'
import { leadMagnetsRoutes } from '@/modules/lead-magnets/routes'
import { settingsRoutes } from '@/modules/settings/routes'

// Lazy-load the application shell so it's only fetched once
const AppShellLayout = () => import('@/modules/shared/layouts/app/AppSidebarLayout.vue')

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    component: AppShellLayout,
    children: [
      ...dashboardRoutes,
      ...businessProfileRoutes,
      ...leadMagnetsRoutes,
      ...settingsRoutes,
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