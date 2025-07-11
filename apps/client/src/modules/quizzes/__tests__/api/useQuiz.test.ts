import { describe, it, expect, beforeAll } from 'vitest'
import { defineComponent } from 'vue'
import { renderComponent } from '@/test/utils/render'
import { useQuiz, type QuizDetail } from '../../api/useQuiz'
import { http, HttpResponse } from 'msw'
import { server } from '@/test/mocks/server'
import { flushPromises } from '@vue/test-utils'

describe('useQuiz', () => {
  const mockQuiz: Partial<QuizDetail> = {
    id: 'test-quiz-1',
    title: 'Test Quiz Title',
    status: 'DRAFT',
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
    userId: 'user-1',
    businessProfileId: 'business-1',
  }

  beforeAll(() => {
    server.use(
      http.get('*/api/quiz/:id', () => {
        return HttpResponse.json({
          ok: true,
          data: mockQuiz,
        })
      }),
    )
  })

  it('fetches single quiz data successfully', async () => {
    // Create a test component that uses the composable
    const TestComponent = defineComponent({
      setup() {
        const result = useQuiz(mockQuiz.id)
        return { result }
      },
      template: '<div>Test</div>',
    })

    const wrapper = renderComponent(TestComponent)
    const vm = wrapper.vm as InstanceType<typeof TestComponent>

    // Check that the composable returns expected properties
    expect(vm.result).toHaveProperty('data')
    expect(vm.result).toHaveProperty('isPending')
    expect(vm.result).toHaveProperty('error')
    await flushPromises()

    expect(vm.result.data.value).toEqual(mockQuiz)
  })

  it('is disabled when id is undefined', () => {
    const TestComponent = defineComponent({
      setup() {
        const result = useQuiz(undefined)
        return { result }
      },
      template: '<div>Test</div>',
    })

    const wrapper = renderComponent(TestComponent)
    const vm = wrapper.vm as InstanceType<typeof TestComponent>

    expect(vm.result.isLoading.value).toBe(false) // Since enabled=false
  })
})
