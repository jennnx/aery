import { createRouter, createWebHistory } from 'vue-router'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'home',
      redirect: '/dashboard'
    },
    {
      path: '/dashboard',
      name: 'dashboard',
      component: () => import('./pages/Dashboard.vue')
    },
    {
      path: '/business-profile',
      name: 'business-profile',
      component: () => import('./pages/BusinessProfile.vue')
    },
    {
      path: '/lead-magnets',
      children: [
        {
          path: 'create',
          name: 'lead-magnets.create',
          component: () => import('./pages/lead-magnets/CreateMagnet.vue')
        },
        {
          path: '',
          redirect: 'create'
        }
      ]
    },
    {
      path: '/settings',
      children: [
        {
          path: 'profile',
          name: 'settings.profile',
          component: () => import('./pages/settings/Profile.vue')
        },
        {
          path: 'appearance',
          name: 'settings.appearance',
          component: () => import('./pages/settings/Appearance.vue')
        },
        {
          path: '',
          redirect: 'profile'
        }
      ]
    },
    // Catch-all route for 404s
    {
      path: '/:pathMatch(.*)*',
      name: 'not-found',
      redirect: '/dashboard'
    }
  ],
})

export default router
