import { describe, it, expect } from 'vitest'
import { renderComponent } from '@/test/utils/render'
import QuizChatPanel from '../../../components/editor/QuizChatPanel.vue'

describe('QuizChatPanel', () => {
  it('renders the chat panel structure', () => {
    const wrapper = renderComponent(QuizChatPanel)

    // Check if the main container exists
    const container = wrapper.find('.flex.h-full.flex-col')
    expect(container.exists()).toBe(true)

    // Check for message list area
    const messageList = wrapper.find('.flex-1.overflow-y-auto')
    expect(messageList.exists()).toBe(true)

    // Check for input area placeholder
    const inputArea = wrapper.find('.border-t')
    expect(inputArea.exists()).toBe(true)
    expect(wrapper.text()).toContain('Input area placeholder')
  })

  it('displays all mock messages', () => {
    const wrapper = renderComponent(QuizChatPanel)

    // Should display all three mock messages
    expect(wrapper.text()).toContain("Welcome! I'm here to help you create an engaging quiz")
    expect(wrapper.text()).toContain('I want to create a quiz about sustainable living practices')
    expect(wrapper.text()).toContain('Great choice! A quiz about sustainable living practices')
  })

  it('renders the correct number of message components', () => {
    const wrapper = renderComponent(QuizChatPanel)

    // Find all QuizChatMessage components
    const messages = wrapper.findAllComponents({ name: 'QuizChatMessage' })
    expect(messages).toHaveLength(3)
  })

  it('displays the HARD STOP warning in input area', () => {
    const wrapper = renderComponent(QuizChatPanel)

    // Check for the warning message
    expect(wrapper.text()).toContain('HARD STOP before implementing')
  })
})
