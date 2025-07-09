<script setup lang="ts">
import { useQuiz } from '../api/useQuiz'
import { useRoute } from 'vue-router'
import QuizEditorLayout from '../components/editor/QuizEditorLayout.vue'

const route = useRoute()
const quizId = route.params.id as string

const { data: quiz, isPending: isLoading, error } = useQuiz(quizId)
</script>

<template>
  <div v-if="isLoading" class="flex h-full items-center justify-center">
    <div class="text-muted-foreground">Loading quiz...</div>
  </div>
  <div v-else-if="error" class="flex h-full items-center justify-center">
    <div class="text-destructive">Error: {{ error.message }}</div>
  </div>
  <div v-else-if="quiz" class="h-full">
    <QuizEditorLayout :quiz="quiz" />
  </div>
</template>
