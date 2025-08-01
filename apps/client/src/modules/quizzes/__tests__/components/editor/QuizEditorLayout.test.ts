import { describe, it, expect } from 'vitest'
import { renderComponent } from '@/test/utils/render'
import QuizEditorLayout from '../../../components/editor/QuizEditorLayout.vue'
import type { QuizDetail } from '../../../api/useQuiz'
import QuizEditorTopBar from '@/modules/quizzes/components/editor/QuizEditorTopBar.vue'
import QuizChatPanel from '@/modules/quizzes/components/editor/QuizChatPanel.vue'
import { Sheet } from '@ui/sheet'
import QuizSettingsSheet from '@/modules/quizzes/components/editor/QuizSettingsSheet.vue'
import UniversalCanvas from '@/modules/quizzes/components/editor/UniversalCanvas.vue'
import BuildView from '@/modules/quizzes/components/editor/views/BuildView.vue'
import LogicView from '@/modules/quizzes/components/editor/views/LogicView.vue'
import ConfigurationView from '@/modules/quizzes/components/editor/views/ConfigurationView.vue'
import { TabsTrigger } from '@ui/tabs'
import { defineComponent, h } from 'vue'
import { SidebarProvider } from '@/modules/core/components/ui/sidebar'

const mockQuiz: Partial<QuizDetail> = {
  id: 'test-quiz-1',
  title: 'Test Quiz Title',
  status: 'DRAFT',
  createdAt: '2024-01-01T00:00:00Z',
  updatedAt: '2024-01-01T00:00:00Z',
  userId: 'user-1',
  businessProfileId: 'business-1',
}

const WrappedLayout = defineComponent({
  props: {
    quiz: {
      type: Object as () => Partial<QuizDetail>,
      required: true,
    },
  },
  setup(props) {
    return () =>
      h(SidebarProvider, { defaultOpen: false, storageKey: 'test-sidebar-state' }, () =>
        h(QuizEditorLayout, { quiz: props.quiz as QuizDetail }),
      )
  },
})

const renderLayout = () => {
  return renderComponent(WrappedLayout, {
    props: {
      quiz: mockQuiz,
    },
    routeParams: { id: 'test-quiz-1' },
    routePath: '/quiz/:id/edit',
  })
}

describe('QuizEditorLayout', () => {
  it('renders the main layout structure', () => {
    const wrapper = renderLayout()

    // Check main container
    const mainContainer = wrapper.find('.flex.h-full.flex-col')
    expect(mainContainer.exists()).toBe(true)

    // Check content area exists
    const contentArea = wrapper.find('.flex.flex-1.overflow-hidden')
    expect(contentArea.exists()).toBe(true)
  })

  it('renders tabs and default BuildView', () => {
    const wrapper = renderLayout()

    // Check UniversalCanvas exists
    const universalCanvas = wrapper.findComponent(UniversalCanvas)
    expect(universalCanvas.exists()).toBe(true)
    expect(universalCanvas.props('quiz')).toEqual(mockQuiz)

    // Check tabs exist
    expect(wrapper.text()).toContain('Build')
    expect(wrapper.text()).toContain('Logic')
    expect(wrapper.text()).toContain('Configuration')

    // Default view is Build
    const buildView = wrapper.findComponent(BuildView)
    expect(buildView.exists()).toBe(true)
    expect(buildView.props('quiz')).toEqual(mockQuiz)
    expect(wrapper.text()).toContain('Build Your Quiz')
  })

  it('switches tabs and renders corresponding views', async () => {
    const wrapper = renderLayout()

    // Switch to Logic
    const logicTrigger = wrapper.findAllComponents(TabsTrigger).find((t) => t.text() === 'Logic')
    expect(logicTrigger?.exists()).toBe(true)
    // Reka-UI TabTriggers are disabled by default. They are activated by focusing on them.
    // In a browser this is not a problem since the focus is automatically set when the user clicks on the trigger.
    // In a test environment, we need to manually set the focus.
    await logicTrigger?.trigger('focus')
    await logicTrigger?.trigger('click')
    await wrapper.vm.$nextTick()
    expect(wrapper.findComponent(LogicView).exists()).toBe(true)
    expect(wrapper.text()).toContain('Quiz Logic')

    // Switch to Configuration
    const configTrigger = wrapper
      .findAllComponents(TabsTrigger)
      .find((t) => t.text() === 'Configuration')
    await configTrigger?.trigger('focus')
    await configTrigger?.trigger('click')
    await wrapper.vm.$nextTick()
    const configView = wrapper.findComponent(ConfigurationView)
    expect(configView.exists()).toBe(true)
    expect(wrapper.text()).toContain('Quiz Configuration')
  })

  it('renders QuizEditorTopBar with correct props', () => {
    const wrapper = renderLayout()

    const topBar = wrapper.findComponent(QuizEditorTopBar)
    expect(topBar.exists()).toBe(true)
    expect(topBar.props('quiz')).toEqual(mockQuiz)
  })

  it('renders QuizChatPanel on desktop', () => {
    const wrapper = renderLayout()

    // Chat panel should exist but be hidden on mobile
    const chatPanel = wrapper.find('.hidden.w-96.border-r.md\\:block')
    expect(chatPanel.exists()).toBe(true)

    const chatPanelComponent = wrapper.findComponent(QuizChatPanel)
    expect(chatPanelComponent.exists()).toBe(true)
  })

  it('opens sheet when top bar triggers open-settings event', async () => {
    const wrapper = renderLayout()

    const topBar = wrapper.findComponent(QuizEditorTopBar)
    await topBar.vm.$emit('open-settings')

    // Check that sheet state would be updated
    await wrapper.vm.$nextTick()

    const sheet = wrapper.findComponent(Sheet)
    expect(sheet.props('open')).toBe(true)
  })

  it('renders sheet and settings components', () => {
    const wrapper = renderLayout()

    // Check sheet exists
    const sheet = wrapper.findComponent(Sheet)
    expect(sheet.exists()).toBe(true)

    // Check settings sheet component exists
    const settingsSheet = wrapper.findComponent(QuizSettingsSheet)
    expect(settingsSheet.exists()).toBe(true)
    expect(settingsSheet.props('quiz')).toEqual(mockQuiz)
  })
})
