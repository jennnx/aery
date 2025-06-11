<script setup lang="ts">
import { computed } from 'vue'

interface Props {
  /** Additional CSS classes to apply to the container */
  class?: string
  /** Top padding variant - defaults to 'default' (pt-8) */
  topPadding?: 'none' | 'small' | 'default' | 'large'
  /** Bottom padding variant - defaults to 'default' (pb-8) */
  bottomPadding?: 'none' | 'small' | 'default' | 'large'
}

const {
  class: className = '',
  topPadding = 'default',
  bottomPadding = 'default',
} = defineProps<Props>()

const paddingClasses = computed(() => {
  const classes = ['px-2', '@min-[100rem]/app:px-0']

  // Top padding variants
  switch (topPadding) {
    case 'none':
      break
    case 'small':
      classes.push('pt-4')
      break
    case 'default':
      classes.push('pt-8')
      break
    case 'large':
      classes.push('pt-12')
      break
  }

  // Bottom padding variants
  switch (bottomPadding) {
    case 'none':
      break
    case 'small':
      classes.push('pb-4')
      break
    case 'default':
      classes.push('pb-8')
      break
    case 'large':
      classes.push('pb-16')
      break
  }

  if (className) {
    classes.push(className)
  }

  return classes.join(' ')
})
</script>

<template>
  <div :class="paddingClasses">
    <slot />
  </div>
</template>
