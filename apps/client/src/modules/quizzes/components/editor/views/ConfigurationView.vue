<script setup lang="ts">
import type { QuizDetail } from '@/modules/quizzes/api/useQuiz'

defineProps<{
  quiz: QuizDetail
}>()
</script>

<template>
  <div class="flex flex-col h-auto p-6 space-y-6 bg-background text-foreground">
    <div class="space-y-2">
      <h2 class="text-lg font-semibold">Quiz Configuration</h2>
      <p class="text-muted-foreground">
        Configure advanced settings for your quiz: {{ quiz.title }}.
      </p>
    </div>
    <div class="flex-1 overflow-auto">
      <!-- Placeholder for future config editor -->
      <div class="rounded-lg border border-border p-4 text-center text-muted-foreground">
        Configuration editor coming soon
      </div>
    </div>
  </div>
</template>
