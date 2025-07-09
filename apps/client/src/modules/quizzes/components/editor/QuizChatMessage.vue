<script setup lang="ts">
import { computed } from 'vue'
import { cn } from '@/modules/core/lib/utils'
import TypingIndicator from './TypingIndicator.vue'

interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: string
  isTyping?: boolean
}

interface Props {
  message: Message
}

const props = defineProps<Props>()

const isUser = computed(() => props.message.role === 'user')

const messageTime = computed(() => {
  const date = new Date(props.message.timestamp)
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
})
</script>

<template>
  <div
    :class="
      cn(
        'flex gap-3 animate-in fade-in-0 slide-in-from-bottom-2 duration-300',
        isUser && 'flex-row-reverse',
      )
    "
  >
    <!-- Avatar -->
    <div
      :class="
        cn(
          'flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-medium',
          isUser ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground',
        )
      "
    >
      {{ isUser ? 'U' : 'A' }}
    </div>

    <!-- Message Content -->
    <div
      :class="
        cn(
          'group relative max-w-[85%] rounded-lg px-3 py-2',
          isUser ? 'bg-primary text-primary-foreground' : 'bg-muted',
        )
      "
    >
      <!-- Typing indicator or message content -->
      <TypingIndicator v-if="message.isTyping" />
      <p v-else class="text-sm whitespace-pre-wrap">{{ message.content }}</p>

      <!-- Timestamp (only show if not typing) -->
      <span
        v-if="!message.isTyping"
        :class="cn('mt-1 block text-xs opacity-70', isUser && 'text-right')"
      >
        {{ messageTime }}
      </span>
    </div>
  </div>
</template>
