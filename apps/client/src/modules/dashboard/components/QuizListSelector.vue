<script setup lang="ts">
import type { QuizListSelectorProps } from '../types/dashboard'

defineProps<QuizListSelectorProps>()
</script>

<template>
  <select class="w-full p-2 border rounded">
    <option value="">Select a quiz</option>
    <option v-for="quiz in quizzes" :key="quiz.id" :value="quiz.id">
      {{ quiz.title }}
    </option>
  </select>
</template>
