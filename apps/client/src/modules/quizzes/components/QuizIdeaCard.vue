<script setup lang="ts">
import { computed } from 'vue'
import { Card, CardContent, CardHeader, CardTitle } from '@ui/card'
import { Badge } from '@ui/badge'
import { Trophy, Star, Sparkles } from 'lucide-vue-next'
import type { QuizIdea } from '../api/useQuizIdeas'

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
    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ')
}

function getArchetypeColor(archetype: string): string {
  const colors = {
    DIAGNOSTIC_ASSESSMENT: 'bg-blue-100 text-blue-800',
    RECOMMENDATION_SOLUTION: 'bg-green-100 text-green-800',
    PERSONALITY_ARCHETYPE: 'bg-purple-100 text-purple-800',
  }
  return colors[archetype as keyof typeof colors] || 'bg-gray-100 text-gray-800'
}

const recommendationIcon = computed(() => {
  const score = props.idea.recommendedScore ?? 0
  if (score >= 0.9) return Trophy
  if (score >= 0.8) return Star
  return Sparkles
})

const iconColor = computed(() => {
  const score = props.idea.recommendedScore ?? 0
  if (score >= 0.9) return 'text-yellow-500'
  if (score >= 0.8) return 'text-blue-500'
  return 'text-gray-400'
})
</script>

<template>
  <Card
    class="cursor-pointer hover:shadow-lg transition-all hover:-translate-y-1"
    @click="emit('click', idea)"
  >
    <CardHeader>
      <div class="flex items-start justify-between gap-2 mb-2">
        <CardTitle class="text-lg leading-tight max-h-12 overflow-hidden">
          {{ idea.title }}
        </CardTitle>
        <component
          :is="recommendationIcon"
          :class="['h-5 w-5 flex-shrink-0', iconColor]"
        />
      </div>
      <div class="flex items-center gap-2">
        <Badge variant="secondary" :class="getArchetypeColor(idea.archetype)">
          {{ formatSubtype(idea.subtype) }}
        </Badge>
        <span class="text-sm text-muted-foreground">
          {{ Math.round((idea.recommendedScore ?? 0) * 100) }}% match
        </span>
      </div>
    </CardHeader>
    <CardContent>
      <p class="text-sm text-muted-foreground leading-relaxed max-h-16 overflow-hidden">
        {{ idea.justification }}
      </p>
    </CardContent>
  </Card>
</template>