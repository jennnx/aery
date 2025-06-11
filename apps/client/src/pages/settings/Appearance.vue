<script setup lang="ts">
import HeadingSmall from '@/components/core/HeadingSmall.vue'
import AppearanceTabs from '@/components/settings/AppearanceTabs.vue'
import { type BreadcrumbItem } from '@/types'
import AppLayout from '@/layouts/AppLayout.vue'
import SettingsLayout from '@/layouts/settings/Layout.vue'
import { onMounted } from 'vue'

const breadcrumbItems: BreadcrumbItem[] = [
  {
    title: 'Appearance settings',
    href: '/settings/appearance',
  },
]

// Set page title
onMounted(() => {
  document.title = 'Appearance settings - Zen'
})
</script>

<template>
  <AppLayout :breadcrumbs="breadcrumbItems">
    <SettingsLayout>
      <div class="space-y-6">
        <HeadingSmall
          title="Appearance settings"
          description="Update your account's appearance settings"
        />
        <AppearanceTabs />
      </div>
    </SettingsLayout>
  </AppLayout>
</template>
