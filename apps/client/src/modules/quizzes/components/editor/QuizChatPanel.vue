<script setup lang="ts">
import { computed } from 'vue'
import QuizChatMessage from './QuizChatMessage.vue'
import QuizChatInput from './QuizChatInput.vue'
import { useRouter } from 'vue-router'
import { useChat } from '../../composables/useChat'
import { useAnchorToBottom } from '../../composables/useAnchorToBottom'

const router = useRouter()
const quizId = computed(() => router.currentRoute.value.params.id as string)

const { messages, input, status, handleSubmit, stop, inputRef } = useChat(quizId)

const { containerRef } = useAnchorToBottom()
</script>

<template>
  <div class="flex flex-col h-full">
    <div
      ref="containerRef"
      class="flex-1 min-h-0 flex flex-col overflow-y-auto overscroll-contain"
      role="log"
      aria-live="polite"
    >
      <div class="px-4 py-4 space-y-4">
        <QuizChatMessage
          v-for="m in messages"
          :key="m.id"
          :is-placeholder="false"
          :message="m"
          :is-currently-streaming="m.id === messages.at(-1)?.id && status === 'streaming'"
        />
      </div>
    </div>

    <div class="border-t px-4 py-4 flex-shrink-0">
      <QuizChatInput
        ref="inputRef"
        v-model="input"
        :generating="status === 'streaming'"
        @send="handleSubmit"
        @stop="stop"
      />
    </div>
  </div>
</template>
