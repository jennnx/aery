<script setup lang="ts">
import type { AggregateMetricsPanelProps } from '../types/dashboard'

defineProps<AggregateMetricsPanelProps>()
</script>

<template>
  <div class="grid grid-cols-2 gap-4 md:grid-cols-4">
    <div class="text-center">
      <div class="text-2xl font-bold">{{ metrics.liveQuizzes }}</div>
      <div class="text-sm text-muted-foreground">Live Quizzes</div>
    </div>
    <div class="text-center">
      <div class="text-2xl font-bold">{{ metrics.totalStarts.toLocaleString() }}</div>
      <div class="text-sm text-muted-foreground">Total Starts</div>
    </div>
    <div class="text-center">
      <div class="text-2xl font-bold">{{ metrics.totalLeads.toLocaleString() }}</div>
      <div class="text-sm text-muted-foreground">Total Leads</div>
    </div>
    <div class="text-center">
      <div class="text-2xl font-bold">{{ metrics.completionRate }}%</div>
      <div class="text-sm text-muted-foreground">Completion Rate</div>
    </div>
  </div>
</template>
