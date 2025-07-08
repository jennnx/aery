<script setup lang="ts">
import AppContent from '@core/components/layout/AppContent.vue'
import AppShell from '@core/components/layout/AppShell.vue'
import AppSidebar from '@core/components/layout/AppSidebar.vue'
import { RouterView } from 'vue-router'
</script>

<template>
  <AppShell variant="sidebar">
    <AppSidebar />
    <AppContent variant="sidebar">
      <!-- No breadcrumb header - pages provide their own -->
      <RouterView />
    </AppContent>
  </AppShell>
</template>
