<script setup lang="ts">
import AreaChart from '@core/components/common/AreaChart.vue'
import type { LeadTrendChartProps } from '../types/dashboard'
import { computed } from 'vue'

const props = defineProps<LeadTrendChartProps>()

// Convert data to Chart.js format
const chartData = computed(() => ({
  labels: props.currentMonth.map((item) => item.date),
  datasets: [
    {
      label: 'Current Month',
      data: props.currentMonth.map((item) => item.count),
      borderColor: 'rgb(59, 130, 246)',
      backgroundColor: 'rgba(59, 130, 246, 0.1)',
      fill: true,
    },
    {
      label: 'Previous Month',
      data: props.previousMonth.map((item) => item.count),
      borderColor: 'rgb(156, 163, 175)',
      backgroundColor: 'rgba(156, 163, 175, 0.1)',
      fill: true,
    },
  ],
}))

const chartOptions = computed(() => ({
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: {
      position: 'top' as const,
    },
    title: {
      display: true,
      text: 'Lead Trends',
    },
  },
  scales: {
    y: {
      beginAtZero: true,
    },
  },
}))
</script>

<template>
  <div class="h-64">
    <AreaChart :data="chartData" :options="chartOptions" />
  </div>
</template>
