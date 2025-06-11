<script setup lang="ts">
import LeadRow from '@/components/dashboard/LeadRow.vue'
import type { RecentLeadsTableProps } from '@/types/dashboard'

defineProps<RecentLeadsTableProps>()
</script>

<template>
  <div class="overflow-x-auto">
    <table class="w-full">
      <thead>
        <tr class="border-b">
          <th class="px-4 py-2 text-left">Name</th>
          <th class="px-4 py-2 text-left">Email</th>
          <th class="px-4 py-2 text-left">Score</th>
          <th class="px-4 py-2 text-left">Quiz</th>
          <th class="px-4 py-2 text-left">Date</th>
        </tr>
      </thead>
      <tbody>
        <LeadRow v-for="lead in leads" :key="lead.id" :lead="lead" />
      </tbody>
    </table>
  </div>
</template>
