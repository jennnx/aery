<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { useAuth } from '@auth/stores/auth.store'
import { useRouter } from 'vue-router'
import { useGenerateQuizIdeas } from '../api/useGenerateQuizIdeas'
import { useQuizGenerations } from '../api/useQuizGenerations'
import PageContainer from '@core/components/common/PageContainer.vue'
import PageHeading from '@core/components/common/PageHeading.vue'
import QuizIdeaInput from '../components/QuizIdeaInput.vue'
import QuizGenerationsHistory from '../components/QuizGenerationsHistory.vue'

const auth = useAuth()
const { activeBusinessProfileId } = storeToRefs(auth)
const router = useRouter()

const { mutateAsync: generateIdeas, asyncStatus: generateStatus } = useGenerateQuizIdeas()
const { data: generations, isLoading: loadingGenerations } = useQuizGenerations()

async function handleGenerateIdeas(userGoal: string) {
  if (!activeBusinessProfileId.value) {
    return
  }

  try {
    const result = await generateIdeas({
      businessProfileId: activeBusinessProfileId.value,
      userGoal: userGoal || undefined,
    })

    // Navigate to the first idea of the new generation
    if (result?.generation) {
      router.push(`/quizzes/ideas/${result.generation.id}`)
    }
  } catch (error) {
    console.error('Failed to generate ideas:', error)
  }
}
</script>

<template>
  <PageContainer>
    <PageHeading>
      <template #title>Create New Quiz</template>
      <template #description>Generate AI-powered quiz ideas for your business</template>
    </PageHeading>

    <div class="mt-8 flex gap-6">
      <div class="flex-1 max-w-md">
        <QuizIdeaInput
          :is-generating="generateStatus === 'loading'"
          @generate="handleGenerateIdeas"
        />
      </div>

      <div class="w-px self-stretch bg-border" />

      <div class="flex-1">
        <h3 class="mb-4 text-sm font-medium text-muted-foreground">Previous Generations</h3>
        <QuizGenerationsHistory :generations="generations" :is-loading="loadingGenerations" />
      </div>
    </div>
  </PageContainer>
</template>
