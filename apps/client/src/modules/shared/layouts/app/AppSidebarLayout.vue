<script setup lang="ts">
import AppContent from '@core/components/layout/AppContent.vue'
import AppShell from '@core/components/layout/AppShell.vue'
import AppSidebar from '@core/components/layout/AppSidebar.vue'
import PageBreadcrumbMenu from '@core/components/common/PageBreadcrumbMenu.vue'
import type { BreadcrumbItem } from '@core/types/components/navigation'
import { RouterView, useRoute } from 'vue-router'
import { computed } from 'vue'

const route = useRoute()

// Read breadcrumbs from current route meta and dynamically replace
// any route parameters (e.g., :id) with their actual values.
const breadcrumbs = computed(() => {
  const items = (route.meta?.breadcrumbs as BreadcrumbItem[]) || []
  return items.map((item) => {
    let href = item.href
    if (href) {
      for (const key in route.params) {
        href = href.replace(`:${key}`, route.params[key] as string)
      }
    }
    return {
      ...item,
      href,
    }
  })
})
</script>

<template>
  <AppShell variant="sidebar">
    <AppSidebar />
    <AppContent variant="sidebar">
      <PageBreadcrumbMenu :breadcrumbs="breadcrumbs" />
      <div class="@container/app mx-auto w-full max-w-[100rem] px-4 sm:px-6 lg:px-8">
        <RouterView />
      </div>
    </AppContent>
  </AppShell>
</template>
