<script setup lang="ts">
import type { LeadRowProps } from '../types/dashboard'

defineProps<LeadRowProps>()
</script>

<template>
  <tr class="border-b">
    <td class="px-4 py-2">{{ lead.name || 'Anonymous' }}</td>
    <td class="px-4 py-2">{{ lead.email }}</td>
    <td class="px-4 py-2">{{ lead.score }}/100</td>
    <td class="px-4 py-2">{{ lead.quizTitle }}</td>
    <td class="px-4 py-2">{{ lead.createdAt.toLocaleDateString() }}</td>
  </tr>
</template>
