<script setup lang="ts">
import AppLayout from '@/modules/shared/layouts/app/AppSidebarLayout.vue'
import type { BreadcrumbItem } from '@core/types/components/navigation'

interface Props {
  breadcrumbs?: BreadcrumbItem[]
}

withDefaults(defineProps<Props>(), {
  breadcrumbs: () => [],
})
</script>

<template>
  <AppLayout :breadcrumbs="breadcrumbs">
    <slot />
  </AppLayout>
</template>
