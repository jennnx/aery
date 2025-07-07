import { describe, it, expect } from 'vitest'
import { renderComponent } from '@/test/utils/render'
import QuizListTable from '../../components/QuizListTable.vue'
import { http, HttpResponse, delay } from 'msw'
import { server } from '@/test/mocks/server'
import { flushPromises } from '@vue/test-utils'

describe('QuizListTable', () => {
  it('renders the table', () => {
    const wrapper = renderComponent(QuizListTable)

    // Check if the table element exists
    const table = wrapper.find('table')
    expect(table.exists()).toBe(true)
  })

  it('displays loading state when data is pending', async () => {
    // Override the handler to delay response
    server.use(
      http.get('*/api/quiz', async () => {
        await delay('infinite')
        return HttpResponse.json({
          ok: true,
          data: [],
        })
      }),
    )

    const wrapper = renderComponent(QuizListTable)
    await wrapper.vm.$nextTick()

    // Should show loading text
    expect(wrapper.text()).toContain('Loading...')
  })

  it('displays empty state when no quizzes exist', async () => {
    // Override the handler to return empty data
    server.use(
      http.get('*/api/quiz', () => {
        return HttpResponse.json({
          ok: true,
          data: [],
        })
      }),
    )

    const wrapper = renderComponent(QuizListTable)

    // Wait for the API call to complete
    await flushPromises()

    // Should show empty state
    expect(wrapper.text()).toContain('No quizzes found.')
  })

  it('displays quiz data when loaded', async () => {
    const mockQuizzes = [
      {
        id: 'quiz-1',
        title: 'Test Quiz 1',
        status: 'DRAFT',
        createdAt: '2024-01-15T10:00:00Z',
      },
      {
        id: 'quiz-2',
        title: 'Test Quiz 2',
        status: 'PUBLISHED',
        createdAt: '2024-01-16T10:00:00Z',
      },
    ]

    // Override the handler to return quiz data
    server.use(
      http.get('*/api/quiz', () => {
        return HttpResponse.json({
          ok: true,
          data: mockQuizzes,
        })
      }),
    )

    const wrapper = renderComponent(QuizListTable)

    // Wait for the API call to complete
    await flushPromises()

    // Should display both quizzes
    expect(wrapper.text()).toContain('Test Quiz 1')
    expect(wrapper.text()).toContain('Test Quiz 2')
    expect(wrapper.text()).toContain('DRAFT')
    expect(wrapper.text()).toContain('PUBLISHED')
  })
})
