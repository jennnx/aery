<script setup lang="ts">
import { Line } from 'vue-chartjs'
import {
  Chart as ChartJS,
  Title,
  Tooltip,
  Legend,
  LineElement,
  CategoryScale,
  LinearScale,
  PointElement,
  Filler,
  type ChartData,
  type ChartOptions,
} from 'chart.js'

// Register Chart.js components (Filler is what makes it an area chart)
ChartJS.register(
  Title,
  Tooltip,
  Legend,
  LineElement,
  CategoryScale,
  LinearScale,
  PointElement,
  Filler,
)

interface AreaChartProps {
  data: ChartData<'line'>
  options?: ChartOptions<'line'>
  height?: string
}

withDefaults(defineProps<AreaChartProps>(), {
  options: () => ({}),
  height: '100%',
})
</script>

<template>
  <div :style="{ height }" class="w-full">
    <Line :data="data" :options="options" />
  </div>
</template>
