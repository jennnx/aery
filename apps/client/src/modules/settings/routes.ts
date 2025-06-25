import type { RouteRecordRaw } from 'vue-router'

export const settingsRoutes: RouteRecordRaw[] = [
  {
    path: 'settings',
    children: [
      {
        path: 'profile',
        name: 'settings.profile',
        component: () => import('./pages/Profile.vue'),
        meta: {
          breadcrumbs: [
            {
              title: 'Settings',
              href: '/settings',
            },
            {
              title: 'Profile',
              href: '/settings/profile',
            },
          ],
        },
      },
      {
        path: 'appearance',
        name: 'settings.appearance',
        component: () => import('./pages/Appearance.vue'),
        meta: {
          breadcrumbs: [
            {
              title: 'Settings',
              href: '/settings',
            },
            {
              title: 'Appearance',
              href: '/settings/appearance',
            },
          ],
        },
      },
      {
        path: '',
        redirect: 'profile',
      },
    ],
  },
]
