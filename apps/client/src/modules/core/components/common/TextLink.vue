<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { computed } from 'vue'

interface Props {
  to: string
  tabindex?: number
  variant?: 'default' | 'primary'
}

const props = defineProps<Props>()

const variantClass = computed(() => {
  switch (props.variant) {
    case 'primary':
      return 'text-primary underline-offset-4 hover:underline transition-colors duration-300 ease-out'
    case 'default':
    default:
      return 'text-foreground underline decoration-neutral-300 underline-offset-4 transition-colors duration-300 ease-out hover:decoration-current! dark:decoration-neutral-500'
  }
})
</script>

<template>
  <RouterLink :to="to" :tabindex="tabindex" :class="variantClass">
    <slot />
  </RouterLink>
</template>
