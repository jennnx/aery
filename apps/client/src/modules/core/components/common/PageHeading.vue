<script setup lang="ts">
import type { VNode } from 'vue'

defineSlots<{
  title: () => VNode
  description: () => VNode
  action: () => VNode
}>()
</script>

<template>
  <div class="flex items-center justify-between pb-4">
    <div class="space-y-0.5">
      <h1 class="min-w-0 text-4xl font-semibold tracking-tight">
        <slot name="title" />
      </h1>
      <p v-if="$slots.description" class="text-muted-foreground text-sm">
        <slot name="description" />
      </p>
    </div>
    <template v-if="$slots.action">
      <slot name="action" />
    </template>
  </div>
</template>
