<script setup lang="ts">
import type { BreadcrumbItem } from '@core/types/components/navigation'

interface Props {
  breadcrumbs?: BreadcrumbItem[]
}

defineProps<Props>()
</script>

<template>
  <header class="bg-background border-b">
    <div class="flex h-16 items-center px-4">
      <h1 class="text-lg font-semibold">App Header</h1>
      <!-- TODO: Implement full header functionality -->
    </div>
  </header>
</template>
