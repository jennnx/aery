<script setup lang="ts">
import HeadingSmall from '@core/components/common/HeadingSmall.vue'
import AppearanceTabs from '@/modules/settings/components/AppearanceTabs.vue'
import SettingsLayout from '@/modules/shared/layouts/settings/Layout.vue'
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
