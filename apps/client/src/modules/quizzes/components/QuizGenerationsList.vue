<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { Card, CardContent, CardHeader, CardTitle } from '@ui/card'
import { Button } from '@ui/button'
import { Badge } from '@ui/badge'
import { Skeleton } from '@ui/skeleton'
import { Clock, Users, Target, ChevronRight } from 'lucide-vue-next'
import type { QuizGeneration } from '../api/useQuizGenerations'

interface Props {
  generations?: QuizGeneration[]
  isLoading?: boolean
}

interface Emits {
  (e: 'back'): void
}

const props = defineProps<Props>()
const emit = defineEmits<Emits>()
const router = useRouter()

const sortedGenerations = computed(() => {
  if (!props.generations) return []
  return [...props.generations].sort(
    (a, b) => new Date(b.generatedAt).getTime() - new Date(a.generatedAt).getTime(),
  )
})

function formatDate(dateString: string) {
  const date = new Date(dateString)
  const now = new Date()
  const diffInHours = (now.getTime() - date.getTime()) / (1000 * 60 * 60)

  if (diffInHours < 24) {
    return `${Math.floor(diffInHours)}h ago`
  } else if (diffInHours < 48) {
    return 'Yesterday'
  } else {
    return date.toLocaleDateString()
  }
}

function handleGenerationClick(generation: QuizGeneration) {
  // Navigate to generation ideas grid page
  router.push(`/quizzes/ideas/${generation.id}`)
}
</script>

<template>
  <div class="mt-8">
    <div class="mb-6 flex items-center justify-between">
      <div>
        <h2 class="text-2xl font-semibold">Previous Quiz Ideas</h2>
        <p class="text-muted-foreground">Browse ideas you've generated before</p>
      </div>
      <Button variant="outline" @click="emit('back')"> Back to Start </Button>
    </div>

    <!-- Loading State -->
    <div v-if="props.isLoading" class="space-y-4">
      <div v-for="i in 3" :key="i">
        <Card>
          <CardHeader>
            <Skeleton class="h-5 w-1/3 mb-2" />
            <Skeleton class="h-4 w-1/2" />
          </CardHeader>
          <CardContent>
            <Skeleton class="h-16 w-full" />
          </CardContent>
        </Card>
      </div>
    </div>

    <!-- Generations List -->
    <div v-else-if="sortedGenerations.length > 0" class="space-y-4">
      <Card
        v-for="generation in sortedGenerations"
        :key="generation.id"
        class="cursor-pointer hover:shadow-lg transition-all hover:-translate-y-1"
        @click="handleGenerationClick(generation)"
      >
        <CardHeader>
          <div class="flex items-start justify-between">
            <div>
              <CardTitle class="flex items-center gap-2">
                <Clock class="h-4 w-4 text-muted-foreground" />
                {{ formatDate(generation.generatedAt) }}
                <Badge variant="secondary"> {{ generation.quizIdeas?.length || 0 }} ideas </Badge>
              </CardTitle>
            </div>
            <ChevronRight class="h-5 w-5 text-muted-foreground" />
          </div>
        </CardHeader>
        <CardContent>
          <div v-if="generation.campaignGoal" class="mb-3">
            <div class="flex items-center gap-2 mb-1">
              <Target class="h-4 w-4 text-primary" />
              <span class="text-sm font-medium">Campaign Goal</span>
            </div>
            <p class="text-sm text-muted-foreground italic">{{ generation.campaignGoal }}</p>
          </div>

          <div v-if="generation.quizIdeas && generation.quizIdeas.length > 0">
            <div class="flex items-center gap-2 mb-2">
              <Users class="h-4 w-4 text-primary" />
              <span class="text-sm font-medium">Top Ideas</span>
            </div>
            <div class="space-y-1">
              <div
                v-for="idea in generation.quizIdeas.slice(0, 2)"
                :key="idea.id"
                class="text-sm text-muted-foreground"
              >
                • {{ idea.title }}
              </div>
              <div v-if="generation.quizIdeas.length > 2" class="text-sm text-muted-foreground">
                • And {{ generation.quizIdeas.length - 2 }} more...
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>

    <!-- Empty State -->
    <div v-else class="text-center py-12">
      <div class="max-w-md mx-auto">
        <h3 class="text-lg font-semibold mb-2">No quiz ideas yet</h3>
        <p class="text-muted-foreground mb-4">
          You haven't generated any quiz ideas yet. Create your first set of AI-powered quiz ideas
          to get started.
        </p>
        <Button @click="emit('back')"> Generate Your First Ideas </Button>
      </div>
    </div>
  </div>
</template>
