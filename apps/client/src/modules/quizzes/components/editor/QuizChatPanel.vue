<script setup lang="ts">
import { ref, nextTick, onUnmounted } from 'vue'
import QuizChatMessage from './QuizChatMessage.vue'
import QuizChatInput from './QuizChatInput.vue'
import { useAutoScroll } from './composables/useAutoScroll'
import { useChatState } from './composables/useChatState'
import { cn } from '@core/lib/utils'

// State
const { messages, getNextResponse } = useChatState()
const input = ref('')
const isTyping = ref(false)
const typingTimeoutId = ref<NodeJS.Timeout | null>(null)

// Refs
const messageContainerRef = ref<HTMLElement>()
const chatInputRef = ref<InstanceType<typeof QuizChatInput>>()
// NEW: bottom marker to ensure correct scrolling
const bottomMarkerRef = ref<HTMLElement>()

// Auto-scroll functionality
const { handleScroll, isUserScrolling } = useAutoScroll(messageContainerRef)

// Replace scrollToBottom implementation to use the bottom marker
const scrollToBottom = () => {
  if (!isUserScrolling.value) {
    bottomMarkerRef.value?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }
}

// Send message handler
const sendMessage = async () => {
  const trimmedInput = input.value.trim()
  if (!trimmedInput || isTyping.value) return

  // Add user message
  messages.value.push({
    id: `user-${Date.now()}`,
    role: 'user',
    content: trimmedInput,
    timestamp: new Date().toISOString(),
  })

  // Clear input and update child component
  input.value = ''

  await nextTick()
  scrollToBottom()

  await new Promise((resolve) => setTimeout(resolve, 500))

  // Show typing indicator
  isTyping.value = true
  messages.value.push({
    id: `typing-${Date.now()}`,
    role: 'assistant',
    content: '',
    timestamp: new Date().toISOString(),
    isTyping: true,
  })

  await nextTick()
  scrollToBottom()

  // Simulate response delay (1-2 seconds)
  const delay = 1000 + Math.random() * 1000
  typingTimeoutId.value = setTimeout(() => {
    // Remove typing message and add actual response
    messages.value = messages.value.filter((m) => !m.isTyping)
    messages.value.push({
      id: `assistant-${Date.now()}`,
      role: 'assistant',
      content: getNextResponse(),
      timestamp: new Date().toISOString(),
    })

    isTyping.value = false
    typingTimeoutId.value = null

    nextTick(() => {
      scrollToBottom()
      chatInputRef.value?.focus()
    })
  }, delay)
}

// Stop/interrupt handler
const stopGeneration = () => {
  if (typingTimeoutId.value) {
    clearTimeout(typingTimeoutId.value)
    typingTimeoutId.value = null
  }

  messages.value = messages.value.filter((m) => !m.isTyping)
  isTyping.value = false

  nextTick(() => {
    chatInputRef.value?.focus()
  })
}

// Cleanup on unmount
onUnmounted(() => {
  if (typingTimeoutId.value) {
    clearTimeout(typingTimeoutId.value)
  }
})
</script>

<template>
  <div class="flex flex-col h-full">
    <!-- Message List -->
    <div
      ref="messageContainerRef"
      class="flex-1 flex flex-col overflow-y-auto"
      @scroll="handleScroll"
    >
      <div class="px-4 py-4 space-y-4">
        <QuizChatMessage v-for="message in messages" :key="message.id" :message="message" />
      </div>
      <!-- Bottom marker to ensure we scroll past the last message and include container padding -->
      <div ref="bottomMarkerRef" :class="cn('h-px shrink-0 min-w-[24px]', isTyping && 'pt-4')" />
    </div>

    <!-- Input Area -->
    <div class="border-t px-4 py-4 flex-shrink-0">
      <QuizChatInput
        ref="chatInputRef"
        v-model="input"
        :is-typing="isTyping"
        @send="sendMessage"
        @stop="stopGeneration"
      />
    </div>
  </div>
</template>
