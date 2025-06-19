<script setup lang="ts">
import UsageProgressBar from '@/modules/dashboard/components/UsageProgressBar.vue'
import type { PlanUsageIndicatorsProps } from '../types/dashboard'

defineProps<PlanUsageIndicatorsProps>()
</script>

<template>
  <div class="space-y-4">
    <UsageProgressBar
      label="AI Credits"
      :current="aiCredits.used"
      :limit="aiCredits.limit"
      unit="credits"
    />
    <UsageProgressBar label="Leads" :current="leads.used" :limit="leads.limit" unit="leads" />
  </div>
</template>
