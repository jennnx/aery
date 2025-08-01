<script setup lang="ts">
import { computed } from 'vue'
import { cn } from '@/modules/core/lib/utils'
import TypingIndicator from './TypingIndicator.vue'
import type { ValidatedUIMessage } from '@summon-aery/zen-server'

type Props =
  | {
      isPlaceholder: false
      message: ValidatedUIMessage
      isCurrentlyStreaming: boolean
    }
  | {
      isPlaceholder: true
      message: undefined
      isCurrentlyStreaming: undefined
    }

const props = defineProps<Props>()

const isUser = computed(() => props.message?.role === 'user')

const messageTime = computed(() => {
  return props.message?.metadata?.createdAt?.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  })
})

const isTextEmpty = computed(() =>
  props.message?.parts.every((part) => part.type === 'text' && part.text === ''),
)
</script>

<template>
  <div :class="cn('flex gap-3 ', isUser && 'flex-row-reverse')">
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
      <p class="text-sm whitespace-pre-wrap">
        <template v-if="isCurrentlyStreaming && isTextEmpty">
          <TypingIndicator />
        </template>
        <template v-else v-for="part in message?.parts" :key="part.type">
          <!-- TODO: Eventually, we should use a markdown renderer here -->
          <span v-if="part.type === 'text'">{{ part.text }}</span>
        </template>
      </p>

      <!-- Only show timestamp when completely finished streaming -->
      <span
        v-if="!isCurrentlyStreaming && !isPlaceholder"
        :class="cn('mt-1 block text-xs opacity-70', isUser && 'text-right')"
      >
        {{ messageTime }}
      </span>
    </div>
  </div>
</template>
