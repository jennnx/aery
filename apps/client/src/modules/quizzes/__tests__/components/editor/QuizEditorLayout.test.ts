import { describe, it, expect } from 'vitest'
import { renderComponent } from '@/test/utils/render'
import QuizEditorLayout from '../../../components/editor/QuizEditorLayout.vue'
import type { QuizDetail } from '../../../api/useQuiz'
import QuizEditorTopBar from '@/modules/quizzes/components/editor/QuizEditorTopBar.vue'
import QuizChatPanel from '@/modules/quizzes/components/editor/QuizChatPanel.vue'
import { Sheet } from '@/modules/core/components/ui/sheet'
import QuizSettingsSheet from '@/modules/quizzes/components/editor/QuizSettingsSheet.vue'

const mockQuiz: Partial<QuizDetail> = {
  id: 'test-quiz-1',
  title: 'Test Quiz Title',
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

    const topBar = wrapper.findComponent(QuizEditorTopBar)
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
    const chatPanel = wrapper.find('.hidden.w-96.border-r.md\\:block')
    expect(chatPanel.exists()).toBe(true)

    const chatPanelComponent = wrapper.findComponent(QuizChatPanel)
    expect(chatPanelComponent.exists()).toBe(true)
  })

  it('opens sheet when top bar triggers open-settings event', async () => {
    const wrapper = renderComponent(QuizEditorLayout, {
      props: {
        quiz: mockQuiz,
      },
    })

    const topBar = wrapper.findComponent(QuizEditorTopBar)
    await topBar.vm.$emit('open-settings')

    // Check that sheet state would be updated
    await wrapper.vm.$nextTick()

    const sheet = wrapper.findComponent(Sheet)
    expect(sheet.props('open')).toBe(true)
  })

  it('renders sheet and settings components', () => {
    const wrapper = renderComponent(QuizEditorLayout, {
      props: {
        quiz: mockQuiz,
      },
    })

    // Check sheet exists
    const sheet = wrapper.findComponent(Sheet)
    expect(sheet.exists()).toBe(true)

    // Check settings sheet component exists
    const settingsSheet = wrapper.findComponent(QuizSettingsSheet)
    expect(settingsSheet.exists()).toBe(true)
    expect(settingsSheet.props('quiz')).toEqual(mockQuiz)
  })
})
