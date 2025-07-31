<script setup lang="ts">
import { ref } from 'vue'
import { useEventListener } from '@vueuse/core'
import { Button } from '@core/components/ui/button'
import { Textarea } from '@core/components/ui/textarea'
import { Send, Square } from 'lucide-vue-next'

interface Props {
  modelValue: string
  generating: boolean
  disabled?: boolean
}

interface Emits {
  (e: 'update:modelValue', value: string): void
  (e: 'send'): void
  (e: 'stop'): void
}

defineProps<Props>()
const emit = defineEmits<Emits>()

const textareaRef = ref<InstanceType<typeof Textarea>>()

// Sync with parent
const updateValue = (value: string | number) => {
  emit('update:modelValue', String(value))
}

// Keyboard shortcuts
useEventListener(
  () => textareaRef.value?.$el,
  'keydown',
  (e: KeyboardEvent) => {
    // Enter to send (without shift)
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      emit('send')
    }
  },
)

// Expose focus method for parent
const focus = () => {
  textareaRef.value?.$el?.focus()
}

defineExpose({ focus })
</script>

<template>
  <div class="flex gap-2">
    <Textarea
      ref="textareaRef"
      :model-value="modelValue"
      @update:model-value="updateValue"
      placeholder="Type a message..."
      class="flex-1 min-h-[44px] max-h-[120px] resize-none"
    />
    <Button
      v-if="!generating"
      @click="$emit('send')"
      :disabled="!modelValue.trim() || disabled"
      size="icon"
      class="self-end"
    >
      <Send class="h-4 w-4" />
      <span class="sr-only">Send message</span>
    </Button>
    <Button v-else @click="$emit('stop')" variant="destructive" size="icon" class="self-end">
      <Square class="h-4 w-4" />
      <span class="sr-only">Stop generation</span>
    </Button>
  </div>
</template>
