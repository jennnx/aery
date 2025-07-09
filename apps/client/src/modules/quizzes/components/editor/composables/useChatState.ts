import { ref } from 'vue'

export interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: string
  isTyping?: boolean
}

// Placeholder responses that cycle in order
const placeholderResponses = [
  "That's a great idea! I'm excited to help with that.",
  "I understand what you're looking for. Let me help you with that.",
  'Excellent suggestion! Your quiz is really taking shape.',
  'I can see how that would improve the experience.',
  'Perfect! This will make your quiz more engaging for your audience.',
  "That's a smart approach. Let me implement that for you.",
  'Great thinking! This will help capture better leads.',
  "I love where you're going with this. Let's make it happen.",
  'Absolutely! This will enhance the user experience significantly.',
  'Brilliant idea! Your audience will appreciate this thoughtful touch.',
]

export function useChatState() {
  const messages = ref<Message[]>([
    {
      id: '1',
      role: 'assistant',
      content:
        "Welcome! I'm here to help you create an engaging quiz. What would you like to create a quiz about?",
      timestamp: new Date().toISOString(),
    },
  ])

  const responseIndex = ref(0)

  const getNextResponse = (): string => {
    const response = placeholderResponses[responseIndex.value]
    responseIndex.value = (responseIndex.value + 1) % placeholderResponses.length
    return response
  }

  return {
    messages,
    getNextResponse,
  }
}
