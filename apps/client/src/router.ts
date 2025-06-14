import { createRouter, createWebHistory } from 'vue-router'
import type { RouteRecordRaw } from 'vue-router'

// Lazy-load the application shell so it's only fetched once
const AppShellLayout = () => import('@/layouts/app/AppSidebarLayout.vue')

const childRoutes: RouteRecordRaw[] = [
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
  {
    path: 'lead-magnets',
    children: [
      {
        path: 'create',
        name: 'lead-magnets.create',
        component: () => import('./pages/lead-magnets/CreateMagnet.vue'),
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
  {
    path: 'settings',
    children: [
      {
        path: 'profile',
        name: 'settings.profile',
        component: () => import('./pages/settings/Profile.vue'),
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
        component: () => import('./pages/settings/Appearance.vue'),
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

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    component: AppShellLayout,
    children: childRoutes,
  },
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
