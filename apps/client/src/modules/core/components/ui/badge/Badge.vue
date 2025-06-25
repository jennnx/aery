<script setup lang="ts">
import { computed } from 'vue'
import { cn } from '@core/lib/utils'

interface Props {
  variant?: 'default' | 'secondary' | 'destructive' | 'outline'
  class?: string
}

const props = defineProps<Props>()

const badgeClass = computed(() => {
  const baseClasses =
    'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors'

  const variantClasses = {
    default: 'border-transparent bg-primary text-primary-foreground hover:bg-primary/80',
    secondary: 'border-transparent bg-secondary text-secondary-foreground hover:bg-secondary/80',
    destructive:
      'border-transparent bg-destructive text-destructive-foreground hover:bg-destructive/80',
    outline: 'border-border text-foreground',
  }

  return cn(baseClasses, variantClasses[props.variant ?? 'default'], props.class)
})
</script>

<template>
  <div :class="badgeClass">
    <slot />
  </div>
</template>
