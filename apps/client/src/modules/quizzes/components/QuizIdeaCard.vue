<script setup lang="ts">
import { computed } from 'vue'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@ui/card'
import { Badge } from '@ui/badge'
import { Eye, Sparkles } from 'lucide-vue-next'
import type { QuizIdea } from '../api/useQuizIdeas'
import { TooltipProvider, Tooltip, TooltipTrigger, TooltipContent } from '@ui/tooltip'

interface Props {
  idea: QuizIdea
}

interface Emits {
  (e: 'click', idea: QuizIdea): void
}

const props = defineProps<Props>()
const emit = defineEmits<Emits>()

function formatSubtype(subtype: string): string {
  return subtype
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ')
}

const confidenceBadge = computed(() => {
  const score = props.idea.recommendedScore ?? 0
  const percentage = Math.round(score * 100)

  // 8 different confidence ranges with appropriate colors
  if (score >= 0.95)
    return {
      text: `${percentage}% match`,
      class: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/20 dark:text-emerald-300',
    }
  if (score >= 0.9)
    return {
      text: `${percentage}% match`,
      class: 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-300',
    }
  if (score >= 0.85)
    return {
      text: `${percentage}% match`,
      class: 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-300',
    }
  if (score >= 0.8)
    return {
      text: `${percentage}% match`,
      class: 'bg-cyan-100 text-cyan-800 dark:bg-cyan-900/20 dark:text-cyan-300',
    }
  if (score >= 0.75)
    return {
      text: `${percentage}% match`,
      class: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-300',
    }
  if (score >= 0.7)
    return {
      text: `${percentage}% match`,
      class: 'bg-orange-100 text-orange-800 dark:bg-orange-900/20 dark:text-orange-300',
    }
  if (score >= 0.6)
    return {
      text: `${percentage}% match`,
      class: 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-300',
    }
  return {
    text: `${percentage}% match`,
    class: 'bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-300',
  }
})
</script>

<template>
  <Card
    class="group cursor-pointer transition-all duration-200 hover:shadow-md hover:-translate-y-0.5 border-border hover:border-primary/20"
    @click="emit('click', idea)"
  >
    <CardHeader>
      <!-- Small header with quiz type -->
      <div class="mb-3 flex justify-between items-center">
        <span class="text-xs font-medium text-muted-foreground tracking-wide">
          {{ formatSubtype(idea.subtype) }}
        </span>
        <TooltipProvider v-if="idea.quizType === 'DYNAMIC'">
          <Tooltip>
            <TooltipTrigger>
              <Sparkles class="h-4 w-4 text-muted-foreground" />
            </TooltipTrigger>
            <TooltipContent class="bg-background text-foreground border-muted border-1">
              <h4 class="text-xs font-medium pb-1">Dynamic Quiz</h4>
              <p class="text-xs">
                This quiz will use AI to generate a custom deliverable for each user that takes your
                quiz.
              </p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>

      <CardTitle
        class="text-lg leading-tight line-clamp-2 group-hover:text-primary transition-colors mb-3"
      >
        {{ idea.title }}
      </CardTitle>

      <CardDescription class="text-sm leading-relaxed line-clamp-3 text-muted-foreground">
        {{ idea.shortDescription }}
      </CardDescription>
    </CardHeader>

    <CardFooter class="pb-2 flex flex-grow flex-1">
      <div class="flex items-end w-full h-full justify-between">
        <!-- Confidence badge on bottom left -->
        <Badge :class="confidenceBadge.class" variant="secondary">
          {{ confidenceBadge.text }}
        </Badge>

        <!-- View action on bottom right -->
        <div
          class="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity text-primary"
        >
          <Eye class="h-3 w-3" />
          <span class="text-xs">View</span>
        </div>
      </div>
    </CardFooter>
  </Card>
</template>
