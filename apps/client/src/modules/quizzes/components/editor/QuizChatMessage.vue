<script setup lang="ts">
import { computed } from 'vue'
import { cn } from '@/modules/core/lib/utils'

interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: string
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
  <div :class="cn('flex gap-3', isUser && 'flex-row-reverse')">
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
      <p class="text-sm">{{ message.content }}</p>

      <!-- Timestamp -->
      <span :class="cn('mt-1 block text-xs opacity-70', isUser && 'text-right')">
        {{ messageTime }}
      </span>
    </div>
  </div>
</template>
