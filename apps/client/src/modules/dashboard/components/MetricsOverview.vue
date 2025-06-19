<script setup lang="ts">
import MetricCard from '@/modules/dashboard/components/MetricCard.vue'
import type { MetricsOverviewProps } from '../types/dashboard'

defineProps<MetricsOverviewProps>()
</script>

<template>
  <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
    <MetricCard
      v-for="metric in metrics"
      :key="metric.id"
      :title="metric.title"
      :value="metric.value"
      :format="metric.format"
      :tooltip="metric.tooltip"
    />
  </div>
</template>
