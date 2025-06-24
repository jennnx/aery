<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import PageContainer from '@core/components/common/PageContainer.vue'
import PageHeading from '@core/components/common/PageHeading.vue'
import { Button } from '@ui/button'
import { Skeleton } from '@ui/skeleton'
import QuizIdeaCard from '../components/QuizIdeaCard.vue'
import QuizIdeaDetailModal from '../components/QuizIdeaDetailModal.vue'
import { useQuizGeneration } from '../api/useQuizGeneration'

const route = useRoute()
const router = useRouter()

const generationId = computed(() => route.params.id as string)

const { data: generation, isLoading, error, refetch } = useQuizGeneration(generationId.value)

const ideas = computed(() => (generation.value as any)?.quizIdeas ?? [])

// Modal state
const selectedIdea = ref<any | null>(null)

function handleIdeaClick(idea: any) {
  selectedIdea.value = idea
}

function goBack() {
  router.back()
}
</script>

<template>
  <PageContainer>
    <PageHeading>
      <template #title>Quiz Ideas</template>
      <template #description> AI-generated quiz concepts for your marketing campaigns </template>
      <template #action>
        <Button variant="outline" @click="goBack">Back</Button>
      </template>
    </PageHeading>

    <!-- Loading State -->
    <div v-if="isLoading" class="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      <div v-for="i in 6" :key="i" class="space-y-2">
        <Skeleton class="h-40 w-full" />
      </div>
    </div>

    <!-- Error State -->
    <div v-else-if="error" class="text-center py-12">
      <p class="text-red-600 mb-4">Failed to load quiz ideas.</p>
      <Button variant="outline" @click="refetch">Retry</Button>
    </div>

    <!-- Idea Detail Modal -->
    <QuizIdeaDetailModal
      v-if="selectedIdea"
      :open="Boolean(selectedIdea)"
      :idea="selectedIdea"
      @close="selectedIdea = null"
      @deploy="(idea) => console.log('Deploy quiz', idea)"
    />

    <!-- Ideas Grid -->
    <div v-else-if="generation" class="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      <QuizIdeaCard v-for="idea in ideas" :key="idea.id" :idea="idea" @click="handleIdeaClick" />
    </div>

    <!-- Empty State -->
    <div v-if="generation && ideas.length === 0" class="text-center py-12">
      <p class="text-muted-foreground mb-4">No quiz ideas found for this generation.</p>
      <Button variant="outline" @click="goBack">Back</Button>
    </div>
  </PageContainer>
</template>
