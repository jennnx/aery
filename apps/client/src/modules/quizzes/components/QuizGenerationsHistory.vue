<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { Skeleton } from '@ui/skeleton'
import QuizGenerationCard from './QuizGenerationCard.vue'
import type { QuizGeneration } from '../api/useQuizGenerations'

interface Props {
  generations?: QuizGeneration[]
  isLoading?: boolean
}

const props = defineProps<Props>()
const router = useRouter()

const sortedGenerations = computed(() => {
  if (!props.generations) return []
  return [...props.generations].sort(
    (a, b) => new Date(b.generatedAt).getTime() - new Date(a.generatedAt).getTime(),
  )
})

function handleGenerationClick(generation: QuizGeneration) {
  router.push(`/quizzes/ideas/${generation.id}`)
}
</script>

<template>
  <div class="space-y-4">
    <!-- Loading State -->
    <div v-if="props.isLoading" class="space-y-4">
      <div v-for="i in 3" :key="i" class="p-6 rounded-lg border">
        <div class="flex items-start justify-between mb-3">
          <Skeleton class="h-4 w-16" />
          <Skeleton class="h-5 w-20" />
        </div>
        <Skeleton class="h-4 w-full mb-2" />
        <Skeleton class="h-4 w-3/4" />
      </div>
    </div>

    <!-- Generations List -->
    <div v-else-if="sortedGenerations.length > 0" class="space-y-4">
      <QuizGenerationCard
        v-for="generation in sortedGenerations"
        :key="generation.id"
        :generation="generation"
        @click="handleGenerationClick(generation)"
      />
    </div>

    <!-- Empty State -->
    <div v-else class="text-center py-16">
      <p class="text-muted-foreground">No previous ideas</p>
    </div>
  </div>
</template>