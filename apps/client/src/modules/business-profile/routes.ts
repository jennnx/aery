import type { RouteRecordRaw } from 'vue-router'

export const businessProfileRoutes: RouteRecordRaw[] = [
  {
    path: 'business-profile',
    name: 'business-profile',
    component: () => import('./pages/BusinessProfile.vue'),
    meta: {
      breadcrumbs: [
        {
          title: 'Business Profile',
          href: '/business-profile',
        },
      ],
    },
  },
]
