<script setup lang="ts">
import HeadingSmall from '@/components/core/HeadingSmall.vue'
import AppearanceTabs from '@/components/settings/AppearanceTabs.vue'
import SettingsLayout from '@/layouts/settings/Layout.vue'
import { onMounted } from 'vue'

// Set page title
onMounted(() => {
  document.title = 'Appearance settings - Zen'
})
</script>

<template>
  <SettingsLayout>
    <div class="space-y-6">
      <HeadingSmall
        title="Appearance settings"
        description="Update your account's appearance settings"
      />
      <AppearanceTabs />
    </div>
  </SettingsLayout>
</template>
