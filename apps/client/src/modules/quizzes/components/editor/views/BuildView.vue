<script setup lang="ts">
import type { QuizDetail } from '../../../api/useQuiz'

defineProps<{
  quiz: QuizDetail
}>()
</script>

<template>
  <div class="flex flex-col h-auto p-6 space-y-6 bg-background text-foreground">
    <div class="space-y-2">
      <h2 class="text-lg font-semibold">Build Your Quiz</h2>
      <p class="text-muted-foreground">
        Here you can build and edit the questions for your quiz: {{ quiz.title }}.
      </p>
    </div>
    <div class="flex-1 overflow-auto">
      <!-- Placeholder for future question editor -->
      <div class="rounded-lg border border-border p-4 text-center text-muted-foreground">
        Question editor coming soon
      </div>
      <!-- Tall content for scroll testing (remove later) -->
      <div class="h-[200vh]">Simulated long content (e.g., 40 questions) to test scrolling...</div>
    </div>
  </div>
</template>
