<script setup lang="ts">
import AppContent from '@/components/common/AppContent.vue'
import AppShell from '@/components/common/AppShell.vue'
import AppSidebar from '@/components/common/AppSidebar.vue'
import PageBreadcrumbMenu from '@/components/common/PageBreadcrumbMenu.vue'
import type { BreadcrumbItemType } from '@/types'
import { RouterView, useRoute } from 'vue-router'
import { computed } from 'vue'

// Read breadcrumbs from current route meta. Fallback to empty array.
const route = useRoute()
const breadcrumbs = computed(() => (route.meta?.breadcrumbs as BreadcrumbItemType[]) || [])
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
