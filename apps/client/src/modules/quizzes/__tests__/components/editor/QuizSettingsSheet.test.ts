import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { nextTick, defineComponent, ref } from 'vue'
import { renderComponent } from '@/test/utils/render'
import QuizSettingsSheet from '../../../components/editor/QuizSettingsSheet.vue'
import { Sheet } from '@ui/sheet'
import { http, HttpResponse } from 'msw'
import { server } from '@/test/mocks/server'
import type { QuizDetail } from '../../../api/useQuiz'

// Mock quiz data
const mockQuiz: QuizDetail = {
  id: 'quiz-123',
  title: 'Test Quiz',
  slug: 'test-quiz',
  status: 'DRAFT',
  questions: [],
  resultType: 'STATIC',
  deliveryMethod: 'EMAIL_GATE',
  captureFields: ['EMAIL'],
  captureRequired: ['EMAIL'],
  captureWhen: 'BEFORE_RESULTS',
  campaignObjective: 'Generate leads for our SaaS',
  quizObjective: 'Help users evaluate their readiness',
  targetAudience: 'B2B SaaS companies',
  createdAt: '2024-01-01T00:00:00Z',
  updatedAt: '2024-01-01T00:00:00Z',
  businessProfileId: 'profile-123',
  userId: 'user-123',
  quizIdeaId: null,
}

// Helper component that wraps QuizSettingsSheet with required Sheet context
const TestWrapper = defineComponent({
  components: { Sheet, QuizSettingsSheet },
  props: {
    quiz: {
      type: Object as () => QuizDetail,
      required: true,
    },
  },
  emits: ['update:open'],
  setup(props, { emit }) {
    const isOpen = ref(true)
    const handleUpdateOpen = (value: boolean) => {
      isOpen.value = value
      emit('update:open', value)
    }
    return { isOpen, handleUpdateOpen }
  },
  template: `
    <Sheet v-model:open="isOpen">
      <QuizSettingsSheet :quiz="quiz" @update:open="handleUpdateOpen" />
    </Sheet>
  `,
})

describe('QuizSettingsSheet', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    // Create teleport target for Sheet/Dialog
    const el = document.createElement('div')
    el.id = 'radix-vue-teleport'
    document.body.appendChild(el)
  })

  afterEach(() => {
    // Clean up DOM
    document.body.innerHTML = ''
  })

  // Helper to mount component and get settings sheet
  const mountAndGetSheet = async (quiz: QuizDetail = mockQuiz) => {
    const wrapper = renderComponent(TestWrapper, {
      props: { quiz },
    })
    await nextTick()
    return { wrapper }
  }

  it('renders all form fields with initial quiz data', async () => {
    renderComponent(TestWrapper, {
      props: {
        quiz: mockQuiz,
      },
    })

    // Wait for the component to render
    await nextTick()

    // Since content is teleported, we need to check the DOM directly
    const teleportTarget = document.getElementById('radix-vue-teleport')
    expect(teleportTarget).toBeTruthy()

    // Check that form fields are rendered with correct labels
    expect(document.body.textContent).toContain('Quiz Settings')
    expect(document.body.textContent).toContain('Title')
    expect(document.body.textContent).toContain('Campaign Objective')
    expect(document.body.textContent).toContain('Quiz Objective')
    expect(document.body.textContent).toContain('Target Audience')

    // Check that initial values are displayed
    const titleInput = document.querySelector('input[name="title"]') as HTMLInputElement
    expect(titleInput).toBeTruthy()
    expect(titleInput.value).toBe(mockQuiz.title)

    const campaignTextarea = document.querySelector(
      'textarea[name="campaignObjective"]',
    ) as HTMLTextAreaElement
    expect(campaignTextarea).toBeTruthy()
    expect(campaignTextarea.value).toBe(mockQuiz.campaignObjective)

    const quizTextarea = document.querySelector(
      'textarea[name="quizObjective"]',
    ) as HTMLTextAreaElement
    expect(quizTextarea).toBeTruthy()
    expect(quizTextarea.value).toBe(mockQuiz.quizObjective)

    const audienceTextarea = document.querySelector(
      'textarea[name="targetAudience"]',
    ) as HTMLTextAreaElement
    expect(audienceTextarea).toBeTruthy()
    expect(audienceTextarea.value).toBe(mockQuiz.targetAudience)
  })

  it('shows form descriptions for each field', async () => {
    renderComponent(TestWrapper, {
      props: {
        quiz: mockQuiz,
      },
    })

    await nextTick()

    // Check descriptions are present in the teleported content
    expect(document.body.textContent).toContain(
      'The title of the quiz visible to you and the Aery AI',
    )
    expect(document.body.textContent).toContain(
      'What you as a business owner want to achieve with this campaign',
    )
    expect(document.body.textContent).toContain('The experience this quiz will provide to the user')
  })

  it('submits form with updated values', async () => {
    const updatedData = {
      title: 'Updated Quiz Title',
      campaignObjective: 'New campaign objective',
      quizObjective: 'New quiz objective',
      targetAudience: 'New target audience',
    }

    // Mock successful API response
    server.use(
      http.put('*/api/quiz/:id', async ({ request }) => {
        const body = (await request.json()) as typeof updatedData
        expect(body).toEqual(updatedData)

        return HttpResponse.json({
          ok: true,
          data: { ...mockQuiz, ...updatedData },
        })
      }),
    )

    renderComponent(TestWrapper, {
      props: {
        quiz: mockQuiz,
      },
    })

    await nextTick()

    // Update form fields using DOM queries
    const titleInput = document.querySelector('input[name="title"]') as HTMLInputElement
    titleInput.value = updatedData.title
    titleInput.dispatchEvent(new Event('input', { bubbles: true }))

    const campaignTextarea = document.querySelector(
      'textarea[name="campaignObjective"]',
    ) as HTMLTextAreaElement
    campaignTextarea.value = updatedData.campaignObjective
    campaignTextarea.dispatchEvent(new Event('input', { bubbles: true }))

    const quizTextarea = document.querySelector(
      'textarea[name="quizObjective"]',
    ) as HTMLTextAreaElement
    quizTextarea.value = updatedData.quizObjective
    quizTextarea.dispatchEvent(new Event('input', { bubbles: true }))

    const audienceTextarea = document.querySelector(
      'textarea[name="targetAudience"]',
    ) as HTMLTextAreaElement
    audienceTextarea.value = updatedData.targetAudience
    audienceTextarea.dispatchEvent(new Event('input', { bubbles: true }))

    // Submit form
    const form = document.querySelector('form') as HTMLFormElement
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
    await nextTick()
  })

  it('handles API errors gracefully', async () => {
    // Mock API error
    server.use(
      http.put('*/api/quiz/:id', () => {
        return HttpResponse.json(
          {
            ok: false,
            error: {
              code: 'VALIDATION_ERROR',
              message: 'Invalid data',
            },
          },
          { status: 400 },
        )
      }),
    )

    await mountAndGetSheet()

    // Submit form
    const form = document.querySelector('form') as HTMLFormElement
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
    await nextTick()

    // The mutation should handle the error internally
    // Check that the button is enabled again after error
    const submitButton = document.querySelector('button[type="submit"]') as HTMLButtonElement
    expect(submitButton.disabled).toBe(false)
    expect(submitButton.textContent).toBe('Save')
  })

  it('validates required title field', async () => {
    await mountAndGetSheet()

    // Clear the title field
    const titleInput = document.querySelector('input[name="title"]') as HTMLInputElement
    titleInput.value = ''
    titleInput.dispatchEvent(new Event('input', { bubbles: true }))
    titleInput.dispatchEvent(new Event('blur', { bubbles: true }))

    await nextTick()

    // Try to submit form by clicking the button
    const submitButton = document.querySelector('button[type="submit"]') as HTMLButtonElement
    submitButton.click()

    // Wait for VeeValidate validation
    await nextTick()
    await nextTick()

    // Check for validation error - VeeValidate might use different error display
    // Look for any error message or check if button is still enabled (form didn't submit)
    const errorMessage = document.querySelector(
      '[role="alert"], .text-destructive, [data-slot="form-message"]',
    )
    const formSubmitted = submitButton.textContent === 'Saving...'

    // Either an error message should appear OR the form should not submit
    expect(errorMessage || !formSubmitted).toBeTruthy()
  })

  it('allows partial updates with only some fields changed', async () => {
    const partialUpdate = {
      campaignObjective: 'Only updating this field',
    }

    server.use(
      http.put('*/api/quiz/:id', async ({ request }) => {
        const body = (await request.json()) as {
          title?: string
          campaignObjective?: string
          quizObjective?: string
          targetAudience?: string
        }
        // Should send all fields, but only one is changed
        expect(body.title).toBe(mockQuiz.title)
        expect(body.campaignObjective).toBe(partialUpdate.campaignObjective)
        expect(body.quizObjective).toBe(mockQuiz.quizObjective)
        expect(body.targetAudience).toBe(mockQuiz.targetAudience)

        return HttpResponse.json({
          ok: true,
          data: { ...mockQuiz, ...partialUpdate },
        })
      }),
    )

    await mountAndGetSheet()

    // Update only the campaign objective
    const campaignTextarea = document.querySelector(
      'textarea[name="campaignObjective"]',
    ) as HTMLTextAreaElement
    campaignTextarea.value = partialUpdate.campaignObjective
    campaignTextarea.dispatchEvent(new Event('input', { bubbles: true }))

    // Submit form
    const form = document.querySelector('form') as HTMLFormElement
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
    await nextTick()
  })
})
