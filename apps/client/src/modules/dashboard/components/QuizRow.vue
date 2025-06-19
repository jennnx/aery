<script setup lang="ts">
import type { QuizRowProps } from '../types/dashboard'

defineProps<QuizRowProps>()
</script>

<template>
  <tr class="border-b" :class="{ 'bg-muted': selected }">
    <td class="px-4 py-2">{{ quiz.title }}</td>
    <td class="px-4 py-2">{{ quiz.starts }}</td>
    <td class="px-4 py-2">{{ quiz.leads }}</td>
    <td class="px-4 py-2">{{ quiz.completionRate }}%</td>
    <td class="px-4 py-2">{{ quiz.lastActivity?.toLocaleDateString() || 'Never' }}</td>
  </tr>
</template>
