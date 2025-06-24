<script setup lang="ts">
import { computed } from 'vue'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@ui/dialog'
import { Button } from '@ui/button'
import { Badge } from '@ui/badge'
import { Separator } from '@ui/separator'
import { Trophy, Star, Sparkles, Target, Users, Lightbulb, Rocket } from 'lucide-vue-next'
import type { QuizIdea } from '../api/useQuizIdeas'

interface Props {
  idea: QuizIdea
  open: boolean
}

interface Emits {
  (e: 'close'): void
  (e: 'deploy', idea: QuizIdea): void
}

const props = defineProps<Props>()
const emit = defineEmits<Emits>()

// Computed
const scorePercentage = computed(() => Math.round((props.idea.recommendedScore ?? 0) * 100))

const recommendationLevel = computed(() => {
  const score = props.idea.recommendedScore ?? 0
  if (score >= 0.9) return { text: 'Highly Recommended', icon: Trophy, color: 'text-yellow-500' }
  if (score >= 0.8) return { text: 'Recommended', icon: Star, color: 'text-blue-500' }
  return { text: 'Worth Considering', icon: Sparkles, color: 'text-gray-500' }
})

const archetypeInfo = computed(() => {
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
  return info[props.idea.archetype as keyof typeof info] || info.DIAGNOSTIC_ASSESSMENT
})

// Methods
function handleClose() {
  emit('close')
}

function handleDeploy() {
  emit('deploy', props.idea)
}

function formatSubtype(subtype: string): string {
  return subtype
    .split('_')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ')
}
</script>

<template>
  <Dialog :open="open" @update:open="handleClose">
    <DialogContent class="max-w-2xl">
      <DialogHeader>
        <div class="flex items-start justify-between gap-4">
          <div class="space-y-2">
            <DialogTitle class="text-2xl pr-8">{{ idea.title }}</DialogTitle>
            <div class="flex items-center gap-2">
              <Badge :class="archetypeInfo.color">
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
      </DialogHeader>

      <div class="space-y-6 py-4">
        <!-- Recommendation Level -->
        <div class="flex items-center gap-2 p-4 rounded-lg bg-muted/50">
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
        <div>
          <h3 class="font-semibold mb-2">Quiz Type</h3>
          <p class="text-sm text-muted-foreground">{{ archetypeInfo.description }}</p>
        </div>

        <Separator />

        <!-- Why This Quiz -->
        <div v-if="idea.justification">
          <div class="flex items-center gap-2 mb-2">
            <Lightbulb class="h-5 w-5 text-primary" />
            <h3 class="font-semibold">Why This Quiz?</h3>
          </div>
          <p class="text-sm leading-relaxed">{{ idea.justification }}</p>
        </div>

        <!-- Target Audience -->
        <div v-if="idea.targetAudience">
          <div class="flex items-center gap-2 mb-2">
            <Users class="h-5 w-5 text-primary" />
            <h3 class="font-semibold">Target Audience</h3>
          </div>
          <p class="text-sm leading-relaxed">{{ idea.targetAudience }}</p>
        </div>

        <!-- User Goal -->
        <div v-if="idea.userGoal">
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
            <div>
              <h4 class="font-semibold mb-1">Ready to Build?</h4>
              <p class="text-sm text-muted-foreground">
                Deploy this quiz idea to start building your lead generation machine. 
                Our AI will help you create engaging questions and compelling results.
              </p>
            </div>
          </div>
        </div>
      </div>

      <DialogFooter>
        <Button variant="outline" @click="handleClose">
          Back to Ideas
        </Button>
        <Button @click="handleDeploy">
          Deploy This Quiz
          <Rocket class="ml-2 h-4 w-4" />
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>