<script setup lang="ts">
import AggregateMetricsPanel from '@/modules/dashboard/components/AggregateMetricsPanel.vue'
import type { QuizPerformanceHubProps } from '../types/dashboard'

defineProps<QuizPerformanceHubProps>()
</script>

<template>
  <div class="space-y-6">
    <AggregateMetricsPanel :metrics="aggregateMetrics" />
    <div>
      <h3 class="text-lg font-semibold mb-4">Quiz Performance</h3>
      <div class="space-y-2">
        <div v-for="quiz in quizzes" :key="quiz.id" class="p-4 border rounded-lg">
          <h4 class="font-medium">{{ quiz.title }}</h4>
          <div class="grid grid-cols-3 gap-4 mt-2 text-sm">
            <div>Starts: {{ quiz.starts }}</div>
            <div>Leads: {{ quiz.leads }}</div>
            <div>Rate: {{ quiz.completionRate }}%</div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
