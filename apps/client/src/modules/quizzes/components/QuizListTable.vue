<script setup lang="ts">
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/modules/core/components/ui/table'
import { useQuizzes } from '../api/useQuizzes'
import QuizListRow from './QuizListRow.vue'

const { data: quizzes, isPending: isLoading, error } = useQuizzes()
</script>

<template>
  <Table>
    <TableHeader>
      <TableRow>
        <TableHead>Title</TableHead>
        <TableHead>Status</TableHead>
        <TableHead>Created At</TableHead>
        <TableHead class="text-right" />
      </TableRow>
    </TableHeader>
    <TableBody>
      <template v-if="isLoading">
        <TableRow>
          <TableCell :colspan="4" class="text-center"> Loading... </TableCell>
        </TableRow>
      </template>
      <template v-else-if="error">
        <TableRow>
          <TableCell :colspan="4" class="text-center text-red-500">
            {{ error.message }}
          </TableCell>
        </TableRow>
      </template>
      <template v-else-if="quizzes && quizzes.length > 0">
        <QuizListRow v-for="quiz in quizzes" :key="quiz.id" :quiz="quiz" />
      </template>
      <template v-else>
        <TableRow>
          <TableCell :colspan="4" class="text-center"> No quizzes found. </TableCell>
        </TableRow>
      </template>
    </TableBody>
  </Table>
</template>
