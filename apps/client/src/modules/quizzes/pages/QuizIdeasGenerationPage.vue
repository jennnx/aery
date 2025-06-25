<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import PageContainer from '@core/components/common/PageContainer.vue'
import PageHeading from '@core/components/common/PageHeading.vue'
import { Button } from '@ui/button'
import { Badge } from '@ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@ui/card'
import { Skeleton } from '@ui/skeleton'
import { AlertCircle, ArrowLeft, Lightbulb, RefreshCw, Sparkles, Clock } from 'lucide-vue-next'
import QuizIdeaCard from '../components/QuizIdeaCard.vue'
import QuizIdeaDetailModal from '../components/QuizIdeaDetailModal.vue'
import { useQuizGeneration, type QuizGenerationWithIdeas } from '../api/useQuizGeneration'
import type { QuizIdea } from '../api/useQuizIdeas'

const route = useRoute()
const router = useRouter()

const generationId = computed(() => {
  const id = route.params.id
  return typeof id === 'string' ? id : id[0]
})

const { data: generation, isLoading, error, refetch } = useQuizGeneration(generationId.value)

const ideas = computed(() => generation.value?.quizIdeas ?? [])
const businessProfileName = computed(() => {
  const gen = generation.value as QuizGenerationWithIdeas | null
  return (
    (gen as unknown as { businessProfile?: { name: string } })?.businessProfile?.name ||
    'Portland Rock Gym'
  )
})
const generationDate = computed(() => {
  if (!generation.value?.generatedAt) return ''
  return new Date(generation.value.generatedAt).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
})

// Modal state
const selectedIdea = ref<QuizIdea | null>(null)

function handleIdeaClick(idea: QuizIdea) {
  selectedIdea.value = idea
}

function goBack() {
  router.back()
}

function handleDeploy(idea: QuizIdea) {
  // TODO: Navigate to quiz builder
  console.log('Deploy quiz:', idea)
  selectedIdea.value = null
}
</script>

<template>
  <PageContainer>
    <PageHeading>
      <template #title>
        <div v-if="isLoading">Loading Quiz Ideas...</div>
        <div v-else-if="error">Error Loading Quiz Ideas</div>
        <div v-else-if="generation">Quiz Ideas for {{ businessProfileName }}</div>
        <div v-else>Quiz Ideas</div>
      </template>
      <template #description>
        <div v-if="!isLoading && !error && generation" class="flex items-center gap-4 text-sm">
          <div class="flex items-center gap-1">
            <Clock class="h-4 w-4 text-muted-foreground" />
            <span>Generated {{ generationDate }}</span>
          </div>
          <div v-if="generation?.campaignGoal" class="flex items-center gap-1">
            <Lightbulb class="h-4 w-4 text-muted-foreground" />
            <span>Goal: {{ generation.campaignGoal }}</span>
          </div>
          <Badge variant="outline" class="flex items-center gap-1">
            <Sparkles class="h-3 w-3" />
            {{ ideas.length }} ideas generated
          </Badge>
        </div>
        <div v-else>AI-generated quiz concepts for your marketing campaigns</div>
      </template>
      <template #action>
        <div class="flex items-center gap-2">
          <Button variant="outline" size="sm" @click="refetch" :disabled="isLoading">
            <RefreshCw class="mr-2 h-4 w-4" :class="{ 'animate-spin': isLoading }" />
            Refresh
          </Button>
          <Button variant="outline" @click="goBack">
            <ArrowLeft class="mr-2 h-4 w-4" />
            Back
          </Button>
        </div>
      </template>
    </PageHeading>

    <!-- Loading State -->
    <div v-if="isLoading" class="space-y-6">
      <div class="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <div v-for="i in 6" :key="i" class="space-y-3">
          <Card>
            <CardHeader>
              <Skeleton class="h-6 w-3/4" />
              <div class="flex gap-2 mt-2">
                <Skeleton class="h-5 w-20" />
                <Skeleton class="h-5 w-16" />
              </div>
            </CardHeader>
            <CardContent>
              <div class="space-y-2">
                <Skeleton class="h-4 w-full" />
                <Skeleton class="h-4 w-2/3" />
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>

    <!-- Error State -->
    <div v-else-if="error" class="flex items-center justify-center py-12">
      <Card class="w-full max-w-md">
        <CardContent class="pt-6">
          <div class="text-center">
            <AlertCircle class="h-12 w-12 text-destructive mx-auto mb-4" />
            <CardTitle class="text-destructive mb-2">Failed to load quiz ideas</CardTitle>
            <CardDescription class="mb-4">
              There was an error loading this generation. Please try again.
            </CardDescription>
            <div class="flex gap-2 justify-center">
              <Button variant="outline" @click="refetch">
                <RefreshCw class="mr-2 h-4 w-4" />
                Retry
              </Button>
              <Button variant="outline" @click="goBack">
                <ArrowLeft class="mr-2 h-4 w-4" />
                Go Back
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>

    <!-- Idea Detail Modal -->
    <QuizIdeaDetailModal
      v-if="selectedIdea"
      :open="Boolean(selectedIdea)"
      :idea="selectedIdea"
      @close="selectedIdea = null"
      @deploy="handleDeploy"
    />

    <!-- Ideas Grid -->
    <div v-else-if="generation && ideas.length > 0" class="space-y-6">
      <!-- Generation Info -->
      <Card v-if="generation?.campaignGoal" class="bg-muted/30">
        <CardHeader>
          <CardTitle class="flex items-center gap-2 text-base">
            <Lightbulb class="h-5 w-5 text-primary" />
            Campaign Goal
          </CardTitle>
        </CardHeader>
        <CardContent>
          <CardDescription class="text-sm italic">
            "{{ generation.campaignGoal }}"
          </CardDescription>
        </CardContent>
      </Card>

      <!-- Ideas Grid -->
      <div class="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <QuizIdeaCard v-for="idea in ideas" :key="idea.id" :idea="idea" @click="handleIdeaClick" />
      </div>
    </div>

    <!-- Empty State -->
    <div
      v-else-if="generation && ideas.length === 0"
      class="flex items-center justify-center py-12"
    >
      <Card class="w-full max-w-md">
        <CardContent class="pt-6">
          <div class="text-center">
            <div class="rounded-full bg-muted p-3 mx-auto mb-4 w-fit">
              <Lightbulb class="h-8 w-8 text-muted-foreground" />
            </div>
            <CardTitle class="mb-2">No Quiz Ideas Yet</CardTitle>
            <CardDescription class="mb-4">
              This generation doesn't have any quiz ideas. Try generating new ideas or check back
              later.
            </CardDescription>
            <div class="flex gap-2 justify-center">
              <Button variant="outline" @click="refetch">
                <RefreshCw class="mr-2 h-4 w-4" />
                Refresh
              </Button>
              <Button variant="outline" @click="goBack">
                <ArrowLeft class="mr-2 h-4 w-4" />
                Go Back
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  </PageContainer>
</template>
