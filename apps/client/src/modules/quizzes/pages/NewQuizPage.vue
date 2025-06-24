<script setup lang="ts">
import { onMounted } from 'vue'
import { storeToRefs } from 'pinia'
import { useAuth } from '@auth/stores/auth.store'
import { useRouter } from 'vue-router'
import { useGenerateQuizIdeas } from '../api/useGenerateQuizIdeas'
import { useQuizGenerations } from '../api/useQuizGenerations'
import PageContainer from '@core/components/common/PageContainer.vue'
import PageHeading from '@core/components/common/PageHeading.vue'
import QuizIdeaInput from '../components/QuizIdeaInput.vue'
import QuizGenerationsHistory from '../components/QuizGenerationsHistory.vue'

// Store integration
const auth = useAuth()
const { activeBusinessProfileId } = storeToRefs(auth)
const router = useRouter()

// Data fetching
const { mutateAsync: generateIdeas, asyncStatus: generateStatus } = useGenerateQuizIdeas()
const {
  data: generations,
  isLoading: loadingGenerations,
  refetch: refetchGenerations,
} = useQuizGenerations()

// Load generations on mount
onMounted(() => {
  refetchGenerations()
})

// Methods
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

    <div class="mt-8 max-w-3xl space-y-12">
      <QuizIdeaInput 
        :is-generating="generateStatus === 'loading'"
        @generate="handleGenerateIdeas"
      />

      <QuizGenerationsHistory
        :generations="generations"
        :is-loading="loadingGenerations"
      />
    </div>
  </PageContainer>
</template>