<script setup lang="ts">
import type { BreadcrumbItemType } from '@core/types'

interface Props {
  breadcrumbs?: BreadcrumbItemType[]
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
