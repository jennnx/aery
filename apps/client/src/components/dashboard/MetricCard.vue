<script setup lang="ts">
import InfoTooltip from '@/components/common/InfoTooltip.vue'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import type { MetricCardProps } from '@/types/dashboard'

defineProps<MetricCardProps>()

// Temporary mock trends for visualization
const mockTrends: Record<string, { value: string; isPositive: boolean }> = {
  'Total Quiz Starts': { value: '+12.5%', isPositive: true },
  'Quiz Completion Rate': { value: '+3.2%', isPositive: true },
  'New Leads Acquired': { value: '-5.1%', isPositive: false },
  'Average Lead Score': { value: '+8.0%', isPositive: true },
}

const getTrend = (title: string) => mockTrends[title] || { value: '—', isPositive: true }
</script>

<template>
  <Card class="gap-0">
    <CardHeader>
      <div class="flex items-center justify-between gap-2">
        <div class="flex items-center gap-2 text-gray-500 dark:text-gray-400">
          <CardTitle class="text-sm/6 font-medium">{{ title }}</CardTitle>
          <InfoTooltip :content="tooltip" size="sm" />
        </div>
        <dd
          class="text-xs font-medium"
          :class="
            getTrend(title).isPositive
              ? 'text-green-600 dark:text-green-500'
              : 'text-red-600 dark:text-red-500'
          "
        >
          {{ getTrend(title).value }}
        </dd>
      </div>
    </CardHeader>
    <CardContent>
      <div class="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
        <dd class="w-full flex-none text-3xl font-medium tracking-tight">
          <template v-if="value === null">—</template>
          <template v-else-if="format === 'percentage'">{{ value }}%</template>
          <template v-else-if="format === 'score'">{{ value }}/100</template>
          <template v-else>{{ value.toLocaleString() }}</template>
        </dd>
      </div>
    </CardContent>
  </Card>
</template>
