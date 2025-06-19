<script setup lang="ts">
import { cn } from '@core/lib/utils'

interface Props {
  class?: string
}

const props = defineProps<Props>()
</script>

<template>
  <img :class="cn('h-6 w-6', props.class)" src="/logo.svg" alt="Reka Logo" />
</template>
