import { describe, it, expect, beforeEach, vi } from 'vitest'
import { defineComponent, nextTick, ref } from 'vue'
import { renderComponent } from '@/test/utils/render'
import { useUpdateQuiz, updateQuizSettingsSchema } from '../../api/useUpdateQuiz'
import { http, HttpResponse } from 'msw'
import { server } from '@/test/mocks/server'

describe('useUpdateQuiz', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('returns a properly typed mutation object', () => {
    const TestComponent = defineComponent({
      setup() {
        const mutation = useUpdateQuiz(ref('quiz-123'))
        return { mutation }
      },
      template: '<div>Test</div>',
    })

    const wrapper = renderComponent(TestComponent)
    const vm = wrapper.vm as InstanceType<typeof TestComponent>

    // Check that the composable returns a mutation object with Pinia Colada properties
    expect(vm.mutation).toHaveProperty('mutate')
    expect(vm.mutation).toHaveProperty('mutateAsync')
    expect(vm.mutation).toHaveProperty('isLoading')
    expect(vm.mutation).toHaveProperty('error')
    expect(vm.mutation).toHaveProperty('data')
    expect(vm.mutation).toHaveProperty('variables')
    expect(vm.mutation).toHaveProperty('status')
  })

  it('successfully updates quiz settings', async () => {
    const mockQuiz = {
      id: 'quiz-123',
      title: 'Updated Quiz Title',
      campaignObjective: 'New campaign objective',
      quizObjective: 'New quiz objective',
      targetAudience: 'New target audience',
      // ... other quiz fields
    }

    // Set up MSW handler for successful update
    server.use(
      http.put('*/api/quiz/:id', () => {
        return HttpResponse.json({
          ok: true,
          data: mockQuiz,
        })
      }),
    )

    const TestComponent = defineComponent({
      setup() {
        const mutation = useUpdateQuiz(ref('quiz-123'))
        return { mutation }
      },
      template: '<div>Test</div>',
    })

    const wrapper = renderComponent(TestComponent)
    const vm = wrapper.vm as InstanceType<typeof TestComponent>

    const updateData = {
      title: 'Updated Quiz Title',
      campaignObjective: 'New campaign objective',
      quizObjective: 'New quiz objective',
      targetAudience: 'New target audience',
    }

    // Execute the mutation
    await vm.mutation.mutateAsync(updateData)
    await nextTick()

    // Check the mutation state after success
    expect(vm.mutation.data.value).toEqual(mockQuiz)
    expect(vm.mutation.error.value).toBeNull()
    expect(vm.mutation.isLoading.value).toBe(false)
    expect(vm.mutation.status.value).toBe('success')
  })

  it('handles partial updates correctly', async () => {
    const partialUpdate = {
      campaignObjective: 'Only updating campaign objective',
    }

    const mockResponse = {
      id: 'quiz-123',
      title: 'Original Title',
      campaignObjective: 'Only updating campaign objective',
      quizObjective: 'Original quiz objective',
      targetAudience: 'Original audience',
    }

    server.use(
      http.put('*/api/quiz/:id', async ({ request }) => {
        const body = await request.json()
        // Verify that only the specified field is sent
        expect(body).toEqual(partialUpdate)

        return HttpResponse.json({
          ok: true,
          data: mockResponse,
        })
      }),
    )

    const TestComponent = defineComponent({
      setup() {
        const mutation = useUpdateQuiz(ref('quiz-123'))
        return { mutation }
      },
      template: '<div>Test</div>',
    })

    const wrapper = renderComponent(TestComponent)
    const vm = wrapper.vm as InstanceType<typeof TestComponent>

    await vm.mutation.mutateAsync(partialUpdate)
    await nextTick()

    expect(vm.mutation.data.value).toEqual(mockResponse)
    expect(vm.mutation.status.value).toBe('success')
  })

  it('handles API errors gracefully', async () => {
    // Set up MSW handler for error response
    server.use(
      http.put('*/api/quiz/:id', () => {
        return HttpResponse.json(
          {
            ok: false,
            error: {
              code: 'VALIDATION_ERROR',
              message: 'Invalid quiz data',
            },
          },
          { status: 400 },
        )
      }),
    )

    const TestComponent = defineComponent({
      setup() {
        const mutation = useUpdateQuiz(ref('quiz-123'))
        return { mutation }
      },
      template: '<div>Test</div>',
    })

    const wrapper = renderComponent(TestComponent)
    const vm = wrapper.vm as InstanceType<typeof TestComponent>

    const updateData = {
      title: 'Test',
    }

    // Execute the mutation and expect it to throw
    await expect(vm.mutation.mutateAsync(updateData)).rejects.toThrow('Failed to update quiz')

    await nextTick()

    expect(vm.mutation.error.value).toBeTruthy()
    expect(vm.mutation.error.value?.message).toBe('Failed to update quiz')
    expect(vm.mutation.status.value).toBe('error')
    expect(vm.mutation.isLoading.value).toBe(false)
  })

  it('handles network errors', async () => {
    // Set up MSW handler to simulate network error
    server.use(
      http.put('*/api/quiz/:id', () => {
        return HttpResponse.error()
      }),
    )

    const TestComponent = defineComponent({
      setup() {
        const mutation = useUpdateQuiz(ref('quiz-123'))
        return { mutation }
      },
      template: '<div>Test</div>',
    })

    const wrapper = renderComponent(TestComponent)
    const vm = wrapper.vm as InstanceType<typeof TestComponent>

    // Execute the mutation and expect it to fail
    await expect(vm.mutation.mutateAsync({ title: 'Test' })).rejects.toThrow()

    await nextTick()

    expect(vm.mutation.error.value).toBeTruthy()
    expect(vm.mutation.status.value).toBe('error')
  })

  it('validates update data with zod schema', () => {
    // Test that the schema validates correctly
    const validData = {
      title: 'Valid Title',
      campaignObjective: 'Valid objective',
      quizObjective: 'Valid quiz objective',
      targetAudience: 'Valid audience',
    }

    const result = updateQuizSettingsSchema.safeParse(validData)
    expect(result.success).toBe(true)

    // Test partial data is valid
    const partialData = {
      title: 'Only Title',
    }
    const partialResult = updateQuizSettingsSchema.safeParse(partialData)
    expect(partialResult.success).toBe(true)

    // Test empty object is valid (all fields are optional)
    const emptyData = {}
    const emptyResult = updateQuizSettingsSchema.safeParse(emptyData)
    expect(emptyResult.success).toBe(true)

    // Test invalid data type
    const invalidData = {
      title: 123, // Should be string
    }
    const invalidResult = updateQuizSettingsSchema.safeParse(invalidData)
    expect(invalidResult.success).toBe(false)
  })

  it('sets loading state correctly during mutation', async () => {
    let resolvePromise: (value: void) => void
    const promise = new Promise<void>((resolve) => {
      resolvePromise = resolve
    })

    server.use(
      http.put('*/api/quiz/:id', async () => {
        await promise
        return HttpResponse.json({
          ok: true,
          data: { id: 'quiz-123' },
        })
      }),
    )

    const TestComponent = defineComponent({
      setup() {
        const mutation = useUpdateQuiz(ref('quiz-123'))
        return { mutation }
      },
      template: '<div>Test</div>',
    })

    const wrapper = renderComponent(TestComponent)
    const vm = wrapper.vm as InstanceType<typeof TestComponent>

    // Start mutation without awaiting
    const mutationPromise = vm.mutation.mutateAsync({ title: 'Test' })

    // Check loading state is true
    await nextTick()
    expect(vm.mutation.isLoading.value).toBe(true)
    expect(vm.mutation.status.value).toBe('pending')

    // Resolve the promise
    resolvePromise!()
    await mutationPromise

    // Check loading state is false after completion
    expect(vm.mutation.isLoading.value).toBe(false)
    expect(vm.mutation.status.value).toBe('success')
  })
})
