<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { client } from '@core/lib/client'
import { useQuery } from '@pinia/colada'
import PageContainer from '@core/components/common/PageContainer.vue'
import PageHeading from '@core/components/common/PageHeading.vue'
import { Button } from '@ui/button'
import { Badge } from '@ui/badge'
import { Separator } from '@ui/separator'
import { Trophy, Star, Sparkles, Target, Users, Lightbulb, Rocket, ArrowLeft } from 'lucide-vue-next'

const route = useRoute()
const router = useRouter()

const ideaId = computed(() => route.params.id as string)

// Fetch quiz idea
const { data: idea, isLoading, error } = useQuery({
  key: () => ['quizIdea', ideaId.value],
  query: async () => {
    const response = await client.api['quiz-idea']['generations'][':id'].$get({ 
      param: { id: ideaId.value } 
    })
    if (!response.ok) throw new Error('Failed to fetch quiz idea')
    const result = await response.json()
    return result.data
  },
})

// Computed properties
const scorePercentage = computed(() => Math.round((idea.value?.recommendedScore ?? 0) * 100))

const recommendationLevel = computed(() => {
  const score = idea.value?.recommendedScore ?? 0
  if (score >= 0.9) return { text: 'Highly Recommended', icon: Trophy, color: 'text-yellow-500' }
  if (score >= 0.8) return { text: 'Recommended', icon: Star, color: 'text-blue-500' }
  return { text: 'Worth Considering', icon: Sparkles, color: 'text-gray-500' }
})

const archetypeInfo = computed(() => {
  if (!idea.value) return null
  const info = {
    DIAGNOSTIC_ASSESSMENT: {
      label: 'Diagnostic & Assessment',
      description: 'Evaluates situations to identify problems or areas for improvement',
      color: 'bg-blue-100 text-blue-800',
    },
    RECOMMENDATION_SOLUTION: {
      label: 'Recommendation & Solution',
      description: 'Guides users to the most suitable product, service, or plan',
      color: 'bg-green-100 text-green-800',
    },
    PERSONALITY_ARCHETYPE: {
      label: 'Personality & Archetype',
      description: 'Categorizes users into types based on traits or preferences',
      color: 'bg-purple-100 text-purple-800',
    },
  }
  return info[idea.value.archetype as keyof typeof info] || info.DIAGNOSTIC_ASSESSMENT
})

// Methods
function goBack() {
  router.back()
}

function handleDeployQuiz() {
  // TODO: Navigate to quiz builder with selected idea
  console.log('Deploy quiz:', idea.value)
  // router.push(`/quizzes/build/${idea.value.id}`)
}

function formatSubtype(subtype: string): string {
  return subtype
    .split('_')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ')
}
</script>

<template>
  <PageContainer>
    <PageHeading>
      <template #title>
        <div v-if="isLoading">Loading Quiz Idea...</div>
        <div v-else-if="error">Error Loading Quiz Idea</div>
        <div v-else>{{ idea?.title }}</div>
      </template>
      <template #description>
        <div v-if="!isLoading && !error">Quiz idea details and deployment options</div>
      </template>
      <template #action>
        <Button variant="outline" @click="goBack">
          <ArrowLeft class="mr-2 h-4 w-4" />
          Back
        </Button>
      </template>
    </PageHeading>

    <!-- Loading State -->
    <div v-if="isLoading" class="flex items-center justify-center py-12">
      <div class="text-muted-foreground">Loading quiz idea...</div>
    </div>

    <!-- Error State -->
    <div v-else-if="error" class="flex items-center justify-center py-12">
      <div class="text-center">
        <div class="text-red-600 mb-2">Failed to load quiz idea</div>
        <Button variant="outline" @click="goBack">Go Back</Button>
      </div>
    </div>

    <!-- Quiz Idea Content -->
    <div v-else-if="idea" class="max-w-4xl">
      <div class="bg-white rounded-lg shadow-sm border p-8">
        <!-- Header -->
        <div class="flex items-start justify-between gap-4 mb-6">
          <div class="space-y-2">
            <h1 class="text-3xl font-bold">{{ idea.title }}</h1>
            <div class="flex items-center gap-2">
              <Badge v-if="archetypeInfo" :class="archetypeInfo.color">
                {{ archetypeInfo.label }}
              </Badge>
              <Badge variant="outline">
                {{ formatSubtype(idea.subtype) }}
              </Badge>
            </div>
          </div>
          <div class="flex flex-col items-center text-center">
            <component
              :is="recommendationLevel.icon"
              :class="['h-8 w-8 mb-1', recommendationLevel.color]"
            />
            <span class="text-2xl font-bold">{{ scorePercentage }}%</span>
            <span class="text-xs text-muted-foreground">match</span>
          </div>
        </div>

        <!-- Recommendation Level -->
        <div class="flex items-center gap-2 p-4 rounded-lg bg-muted/50 mb-6">
          <component
            :is="recommendationLevel.icon"
            :class="['h-5 w-5', recommendationLevel.color]"
          />
          <span class="font-medium">{{ recommendationLevel.text }}</span>
          <span class="text-sm text-muted-foreground">
            - This quiz idea scores {{ scorePercentage }}% for your business profile
          </span>
        </div>

        <!-- Quiz Type Info -->
        <div class="mb-6">
          <h3 class="font-semibold mb-2">Quiz Type</h3>
          <p class="text-sm text-muted-foreground">{{ archetypeInfo?.description }}</p>
        </div>

        <Separator class="my-6" />

        <!-- Why This Quiz -->
        <div v-if="idea.justification" class="mb-6">
          <div class="flex items-center gap-2 mb-2">
            <Lightbulb class="h-5 w-5 text-primary" />
            <h3 class="font-semibold">Why This Quiz?</h3>
          </div>
          <p class="text-sm leading-relaxed">{{ idea.justification }}</p>
        </div>

        <!-- Target Audience -->
        <div v-if="idea.targetAudience" class="mb-6">
          <div class="flex items-center gap-2 mb-2">
            <Users class="h-5 w-5 text-primary" />
            <h3 class="font-semibold">Target Audience</h3>
          </div>
          <p class="text-sm leading-relaxed">{{ idea.targetAudience }}</p>
        </div>

        <!-- User Goal -->
        <div v-if="idea.userGoal" class="mb-6">
          <div class="flex items-center gap-2 mb-2">
            <Target class="h-5 w-5 text-primary" />
            <h3 class="font-semibold">Your Goal</h3>
          </div>
          <p class="text-sm leading-relaxed italic">{{ idea.userGoal }}</p>
        </div>

        <!-- Call to Action -->
        <div class="p-4 rounded-lg bg-primary/5 border border-primary/20">
          <div class="flex items-start gap-3">
            <Rocket class="h-5 w-5 text-primary mt-0.5" />
            <div class="flex-1">
              <h4 class="font-semibold mb-1">Ready to Build?</h4>
              <p class="text-sm text-muted-foreground mb-4">
                Deploy this quiz idea to start building your lead generation machine. 
                Our AI will help you create engaging questions and compelling results.
              </p>
              <div class="flex gap-3">
                <Button @click="handleDeployQuiz">
                  Deploy This Quiz
                  <Rocket class="ml-2 h-4 w-4" />
                </Button>
                <Button variant="outline" @click="goBack">
                  Browse More Ideas
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </PageContainer>
</template>