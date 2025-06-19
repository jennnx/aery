<script setup lang="ts">
import type { UsageProgressBarProps } from '../types/dashboard'
import { computed } from 'vue'

const props = defineProps<UsageProgressBarProps>()

const percentage = computed(() => {
  if (props.limit === 0) return 0
  return Math.min(100, (props.current / props.limit) * 100)
})
</script>

<template>
  <div class="space-y-2">
    <div class="flex justify-between text-sm">
      <span>{{ label }}</span>
      <span class="text-muted-foreground">
        {{ current.toLocaleString() }} of {{ limit.toLocaleString() }} {{ unit }}
      </span>
    </div>
    <div class="h-2 w-full overflow-hidden rounded-full bg-secondary">
      <div class="h-full bg-primary transition-all" :style="{ width: `${percentage}%` }" />
    </div>
  </div>
</template>
