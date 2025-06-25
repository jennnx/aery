import type { RouteRecordRaw } from 'vue-router'

export const dashboardRoutes: RouteRecordRaw[] = [
  {
    path: '',
    redirect: 'dashboard',
  },
  {
    path: 'dashboard',
    name: 'dashboard',
    component: () => import('./pages/Dashboard.vue'),
    meta: {
      breadcrumbs: [
        {
          title: 'Dashboard',
          href: '/dashboard',
        },
      ],
    },
  },
]
