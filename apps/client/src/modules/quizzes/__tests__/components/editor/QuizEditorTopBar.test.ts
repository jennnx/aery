import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { renderComponent } from '@/test/utils/render'
import { defineComponent, h } from 'vue'
import QuizEditorTopBar from '../../../components/editor/QuizEditorTopBar.vue'
import { SidebarProvider } from '@ui/sidebar'
import type { QuizDetail } from '../../../api/useQuiz'

const mockQuiz: Partial<QuizDetail> = {
  id: 'test-quiz-1',
  title: 'Test Quiz Title',
  status: 'DRAFT',
  createdAt: '2024-01-01T00:00:00Z',
  updatedAt: '2024-01-01T00:00:00Z',
  userId: 'user-1',
  businessProfileId: 'business-1',
}

// Define a wrapper component to provide the Sidebar context
const WrappedTopBar = defineComponent({
  props: {
    quiz: {
      type: Object as () => Partial<QuizDetail>,
      required: true,
    },
  },
  setup(props) {
    return () =>
      h(SidebarProvider, { defaultOpen: false, storageKey: 'test-sidebar-state' }, () =>
        h(QuizEditorTopBar, { quiz: props.quiz as QuizDetail }),
      )
  },
})

// Utility to render the wrapped component consistently
const renderTopBar = () => {
  return renderComponent(WrappedTopBar, {
    props: {
      quiz: mockQuiz,
    },
  })
}

describe('QuizEditorTopBar', () => {
  // Mock console.warn to suppress Vue Router warnings
  const originalWarn = console.warn
  beforeEach(() => {
    console.warn = vi.fn((msg) => {
      if (typeof msg === 'string' && !msg.includes('No match found for location')) {
        originalWarn(msg)
      }
    })
  })
  afterEach(() => {
    console.warn = originalWarn
  })

  it('renders the header structure', () => {
    const wrapper = renderTopBar()

    // Check header exists
    const header = wrapper.find('header')
    expect(header.exists()).toBe(true)
    expect(header.classes()).toContain('flex')
    expect(header.classes()).toContain('h-16')
  })

  it('displays the quiz title', () => {
    const wrapper = renderTopBar()

    expect(wrapper.text()).toContain('Test Quiz Title')
  })

  it('renders all action buttons', () => {
    const wrapper = renderTopBar()

    // Check for all buttons
    const buttons = wrapper.findAll('button')
    const buttonTexts = buttons.map((b) => b.text())

    expect(buttonTexts).toContain('Preview')
    expect(buttonTexts).toContain('Deploy')

    // Settings button has icon only, so check for it separately
    const settingsButton = buttons.find((b) => b.find('svg').exists())
    expect(settingsButton).toBeDefined()
  })

  it('navigates back when back button is clicked', async () => {
    const wrapper = renderTopBar()

    // Spy on the router push method
    const router = wrapper.vm.$router
    const pushSpy = vi.spyOn(router, 'push')

    // Find and click the back button (first button with ArrowLeft icon)
    const backButton = wrapper.find('[data-testid="editor-back-button"]')
    await backButton.trigger('click')

    expect(pushSpy).toHaveBeenCalledWith('/quizzes/test-quiz-1')
  })

  it('emits open-settings event when settings button is clicked', async () => {
    const wrapper = renderTopBar()
    const topBarWrapper = wrapper.findComponent(QuizEditorTopBar)

    // Find settings button
    const settingsButton = topBarWrapper.find('[data-testid="editor-settings-button"]')
    expect(settingsButton.exists()).toBe(true)
    await settingsButton.trigger('click')

    expect(topBarWrapper.emitted('open-settings')).toBeDefined()
    expect(topBarWrapper.emitted('open-settings')?.[0]).toEqual([])
  })
})
