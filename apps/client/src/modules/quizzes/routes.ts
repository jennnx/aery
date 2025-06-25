import type { RouteRecordRaw } from 'vue-router'

export const quizRoutes: RouteRecordRaw[] = [
  {
    path: '/quizzes',
    name: 'quizzes.create',
    component: () => import('./pages/CreateQuiz.vue'),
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
]
