import { describe, it, expect } from 'vitest'
import { renderComponent } from '@/test/utils/render'
import QuizEditorLayout from '../../../components/editor/QuizEditorLayout.vue'
import type { QuizDetail } from '../../../api/useQuiz'

const mockQuiz: QuizDetail = {
  id: 'test-quiz-1',
  title: 'Test Quiz Title',
  description: 'Test quiz description',
  status: 'DRAFT',
  createdAt: '2024-01-01T00:00:00Z',
  updatedAt: '2024-01-01T00:00:00Z',
  userId: 'user-1',
  businessProfileId: 'business-1',
}

describe('QuizEditorLayout', () => {
  it('renders the main layout structure', () => {
    const wrapper = renderComponent(QuizEditorLayout, {
      props: {
        quiz: mockQuiz,
      },
    })

    // Check main container
    const mainContainer = wrapper.find('.flex.h-full.flex-col')
    expect(mainContainer.exists()).toBe(true)

    // Check content area exists
    const contentArea = wrapper.find('.flex.flex-1.overflow-hidden')
    expect(contentArea.exists()).toBe(true)
  })

  it('displays the quiz title in preview area', () => {
    const wrapper = renderComponent(QuizEditorLayout, {
      props: {
        quiz: mockQuiz,
      },
    })

    // Check preview area shows quiz title
    expect(wrapper.text()).toContain('Quiz Preview')
    expect(wrapper.text()).toContain('Test Quiz Title')
  })

  it('renders QuizEditorTopBar with correct props', () => {
    const wrapper = renderComponent(QuizEditorLayout, {
      props: {
        quiz: mockQuiz,
      },
    })

    const topBar = wrapper.findComponent({ name: 'QuizEditorTopBar' })
    expect(topBar.exists()).toBe(true)
    expect(topBar.props('quiz')).toEqual(mockQuiz)
  })

  it('renders QuizChatPanel on desktop', () => {
    const wrapper = renderComponent(QuizEditorLayout, {
      props: {
        quiz: mockQuiz,
      },
    })

    // Chat panel should exist but be hidden on mobile
    const chatPanel = wrapper.find('.hidden.w-80.border-r.md\\:block')
    expect(chatPanel.exists()).toBe(true)

    const chatPanelComponent = wrapper.findComponent({ name: 'QuizChatPanel' })
    expect(chatPanelComponent.exists()).toBe(true)
  })

  it('emits open-settings event when top bar triggers it', async () => {
    const wrapper = renderComponent(QuizEditorLayout, {
      props: {
        quiz: mockQuiz,
      },
    })

    const topBar = wrapper.findComponent({ name: 'QuizEditorTopBar' })
    await topBar.vm.$emit('open-settings')

    // Check that drawer state would be updated
    await wrapper.vm.$nextTick()

    const drawer = wrapper.findComponent({ name: 'Drawer' })
    expect(drawer.props('open')).toBe(true)
  })

  it('renders drawer component', () => {
    const wrapper = renderComponent(QuizEditorLayout, {
      props: {
        quiz: mockQuiz,
      },
    })

    // Check drawer exists
    const drawer = wrapper.findComponent({ name: 'Drawer' })
    expect(drawer.exists()).toBe(true)

    // Check drawer content component exists
    const drawerContent = wrapper.findComponent({ name: 'DrawerContent' })
    expect(drawerContent.exists()).toBe(true)
  })
})
