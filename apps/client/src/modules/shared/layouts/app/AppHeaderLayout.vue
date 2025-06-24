<script setup lang="ts">
import AppContent from '@core/components/layout/AppContent.vue'
import AppHeader from '@core/components/layout/AppHeader.vue'
import AppShell from '@core/components/layout/AppShell.vue'
import type { BreadcrumbItem } from '@core/types/components/navigation'

interface Props {
  breadcrumbs?: BreadcrumbItem[]
}

withDefaults(defineProps<Props>(), {
  breadcrumbs: () => [],
})
</script>

<template>
  <AppShell class="flex-col">
    <AppHeader :breadcrumbs="breadcrumbs" />
    <AppContent>
      <slot />
    </AppContent>
  </AppShell>
</template>
