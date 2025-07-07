import type { RouteRecordRaw } from 'vue-router'

export const quizRoutes: RouteRecordRaw[] = [
  {
    path: '/quizzes',
    name: 'quizzes.create',
    component: () => import('./pages/QuizList.vue'),
    meta: {
      breadcrumbs: [
        {
          title: 'Quizzes',
          href: '/quizzes',
        },
        {
          title: 'Create',
          href: '/quizzes',
        },
      ],
    },
  },
  {
    path: '/quizzes/new',
    name: 'quizzes.new',
    component: () => import('./pages/NewQuizPage.vue'),
    meta: {
      breadcrumbs: [
        {
          title: 'Quizzes',
          href: '/quizzes',
        },
        {
          title: 'New Quiz',
          href: '/quizzes/new',
        },
      ],
    },
  },
  {
    path: '/quizzes/:id',
    name: 'quizzes.detail',
    component: () => import('./pages/QuizDetail.vue'),
    meta: {
      breadcrumbs: [
        {
          title: 'Quizzes',
          href: '/quizzes',
        },
        {
          title: 'Details',
          href: '/quizzes/:id',
        },
      ],
    },
  },
  {
    path: '/quizzes/ideas/:id',
    name: 'quizzes.ideas.generation',
    component: () => import('./pages/QuizIdeasGenerationPage.vue'),
    meta: {
      breadcrumbs: [
        { title: 'Quizzes', href: '/quizzes' },
        { title: 'Quiz Ideas', href: '/quizzes/ideas/:id' },
      ],
    },
  },
  {
    path: '/quizzes/:id/edit',
    name: 'quizzes.edit',
    component: () => import('./pages/EditQuiz.vue'),
    meta: {
      breadcrumbs: [
        {
          title: 'Quizzes',
          href: '/quizzes',
        },
        {
          title: 'Details',
          href: '/quizzes/:id',
        },
        {
          title: 'Edit',
          href: '/quizzes/:id/edit',
        },
      ],
    },
  },
]
