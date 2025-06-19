import type { RouteRecordRaw } from 'vue-router'

export const leadMagnetsRoutes: RouteRecordRaw[] = [
  {
    path: 'lead-magnets',
    children: [
      {
        path: 'create',
        name: 'lead-magnets.create',
        component: () => import('./pages/CreateMagnet.vue'),
        meta: {
          breadcrumbs: [
            {
              title: 'Lead Magnets',
              href: '/lead-magnets',
            },
            {
              title: 'Create',
              href: '/lead-magnets/create',
            },
          ],
        },
      },
      {
        path: '',
        redirect: 'create',
      },
    ],
  },
]