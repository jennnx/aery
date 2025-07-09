import { describe, it, expect } from 'vitest'
import { renderComponent } from '@/test/utils/render'
import QuizChatPanel from '../../../components/editor/QuizChatPanel.vue'
import QuizChatInput from '@/modules/quizzes/components/editor/QuizChatInput.vue'
import QuizChatMessage from '@/modules/quizzes/components/editor/QuizChatMessage.vue'

describe('QuizChatPanel', () => {
  it('renders the chat panel structure', () => {
    const wrapper = renderComponent(QuizChatPanel)

    // Check if the main container exists
    const container = wrapper.find('.flex.h-full.flex-col')
    expect(container.exists()).toBe(true)

    // Check for message list area
    const messageList = wrapper.find('.flex-1.overflow-y-auto')
    expect(messageList.exists()).toBe(true)

    // Check for input area with QuizChatInput component
    const inputArea = wrapper.find('.border-t')
    expect(inputArea.exists()).toBe(true)

    // Check that QuizChatInput component exists
    const chatInput = wrapper.findComponent(QuizChatInput)
    expect(chatInput.exists()).toBe(true)
  })

  it('displays the initial welcome message', () => {
    const wrapper = renderComponent(QuizChatPanel)

    // Should display the initial welcome message
    expect(wrapper.text()).toContain("Welcome! I'm here to help you create an engaging quiz")
  })

  it('renders the correct number of initial message components', () => {
    const wrapper = renderComponent(QuizChatPanel)

    // Find all QuizChatMessage components - should have 1 initial message
    const messages = wrapper.findAllComponents(QuizChatMessage)
    expect(messages).toHaveLength(1)
  })

  it('has a functional chat input with send button', () => {
    const wrapper = renderComponent(QuizChatPanel)

    // Check for the QuizChatInput component
    const chatInput = wrapper.findComponent(QuizChatInput)
    expect(chatInput.exists()).toBe(true)

    // Check for textarea placeholder
    const textarea = wrapper.find('textarea')
    expect(textarea.attributes('placeholder')).toBe('Type a message...')

    // Check for send button by looking for button with sr-only text
    const buttons = wrapper.findAll('button')
    const sendButton = buttons.find((button) => button.text().includes('Send message'))
    expect(sendButton).toBeDefined()
  })
})
