<script setup lang="ts">
import { TableCell, TableRow } from '@/modules/core/components/ui/table'
import type { Quiz } from '../api/useQuizzes'
import { computed } from 'vue'
import { format } from 'date-fns'
import { useRouter } from 'vue-router'

const props = defineProps<{
  quiz: Quiz[number]
}>()

const router = useRouter()

const formattedDate = computed(() => {
  if (!props.quiz.createdAt) return ''
  return format(new Date(props.quiz.createdAt), 'PPP')
})

function goToQuizDetail() {
  router.push({ name: 'quizzes.detail', params: { id: props.quiz.id } })
}
</script>

<template>
  <TableRow class="cursor-pointer" @click="goToQuizDetail">
    <TableCell class="font-medium">
      {{ quiz.title }}
    </TableCell>
    <TableCell>{{ quiz.status }}</TableCell>
    <TableCell>{{ formattedDate }}</TableCell>
    <TableCell class="text-right"> ... </TableCell>
  </TableRow>
</template>
