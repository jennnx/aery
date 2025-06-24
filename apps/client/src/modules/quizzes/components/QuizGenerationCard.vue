<script setup lang="ts">
import { Badge } from '@ui/badge'
import { Target } from 'lucide-vue-next'
import type { QuizGeneration } from '../api/useQuizGenerations'

interface Props {
  generation: QuizGeneration
}

const props = defineProps<Props>()

function formatDate(dateString: string) {
  const date = new Date(dateString)
  const now = new Date()
  const diffInHours = (now.getTime() - date.getTime()) / (1000 * 60 * 60)

  if (diffInHours < 1) {
    return 'Just now'
  } else if (diffInHours < 24) {
    return `${Math.floor(diffInHours)}h ago`
  } else if (diffInHours < 48) {
    return 'Yesterday'
  } else {
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  }
}
</script>

<template>
  <div class="p-6 rounded-lg border hover:shadow-sm transition-all cursor-pointer">
    <div class="flex items-start justify-between mb-3">
      <span class="text-sm text-muted-foreground">{{ formatDate(generation.generatedAt) }}</span>
      <Badge variant="secondary" class="text-xs">
        {{ generation.quizIdeas?.length || 0 }} ideas
      </Badge>
    </div>
    
    <div v-if="generation.campaignGoal" class="mb-4">
      <div class="flex items-start gap-2">
        <Target class="h-4 w-4 text-muted-foreground mt-0.5 flex-shrink-0" />
        <p class="text-sm text-muted-foreground line-clamp-2">{{ generation.campaignGoal }}</p>
      </div>
    </div>
    
    <div v-if="generation.quizIdeas && generation.quizIdeas.length > 0" class="space-y-1">
      <p 
        v-for="(idea, index) in generation.quizIdeas.slice(0, 2)" 
        :key="idea.id"
        class="text-sm text-muted-foreground truncate"
      >
        {{ idea.title }}
      </p>
      <p v-if="generation.quizIdeas.length > 2" class="text-sm text-muted-foreground opacity-70">
        +{{ generation.quizIdeas.length - 2 }} more
      </p>
    </div>
  </div>
</template>