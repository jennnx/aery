<script setup lang="ts">
import Icon from '@/components/core/Icon.vue'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { computed } from 'vue'

const { content, size = 'sm' } = defineProps<{
  content: string
  size?: 'sm' | 'md' | 'lg'
}>()

const sizeClass = computed(() => {
  switch (size) {
    case 'sm':
      return 'h-3 w-3'
    case 'md':
      return 'h-4 w-4'
    case 'lg':
      return 'h-5 w-5'
    default:
      return 'h-4 w-4'
  }
})
</script>

<template>
  <TooltipProvider>
    <Tooltip v-bind="$attrs">
      <TooltipTrigger>
        <Icon name="info" :class="sizeClass" />
      </TooltipTrigger>
      <TooltipContent>
        <p>{{ content }}</p>
      </TooltipContent>
    </Tooltip>
  </TooltipProvider>
</template>
