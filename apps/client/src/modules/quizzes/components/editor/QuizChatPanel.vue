<script setup lang="ts">
import { ref } from 'vue'
import QuizChatMessage from './QuizChatMessage.vue'

// Mock messages for layout testing
const messages = ref([
  {
    id: '1',
    role: 'assistant' as const,
    content:
      "Welcome! I'm here to help you create an engaging quiz. What would you like to create a quiz about?",
    timestamp: new Date().toISOString(),
  },
  {
    id: '2',
    role: 'user' as const,
    content: 'I want to create a quiz about sustainable living practices',
    timestamp: new Date().toISOString(),
  },
  {
    id: '3',
    role: 'assistant' as const,
    content:
      'Great choice! A quiz about sustainable living practices can help educate your audience while capturing leads interested in eco-friendly solutions. Let me help you create an engaging quiz that covers key sustainability topics.',
    timestamp: new Date().toISOString(),
  },
])
</script>

<template>
  <div class="flex h-full flex-col">
    <!-- Message List -->
    <div class="flex-1 overflow-y-auto p-4 space-y-4">
      <QuizChatMessage v-for="message in messages" :key="message.id" :message="message" />
    </div>

    <!-- Input Area Placeholder -->
    <div class="border-t p-4">
      <div class="bg-muted rounded-lg p-4 text-center">
        <p class="text-muted-foreground text-sm">Input area placeholder</p>
        <p class="text-muted-foreground text-xs mt-1">HARD STOP before implementing</p>
      </div>
    </div>
  </div>
</template>
