<script setup lang="ts">
import { computed } from 'vue'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@ui/dialog'
import { Button } from '@ui/button'
import { Trophy, Star, Sparkles, Target, Users, Lightbulb, Rocket, CheckCircle } from 'lucide-vue-next'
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
  if (score >= 0.9) return { 
    text: 'Highly Recommended', 
    icon: Trophy, 
    color: 'text-yellow-600 dark:text-yellow-400',
    bgColor: 'bg-yellow-50 dark:bg-yellow-900/20',
    borderColor: 'border-yellow-200 dark:border-yellow-800'
  }
  if (score >= 0.8) return { 
    text: 'Recommended', 
    icon: Star, 
    color: 'text-blue-600 dark:text-blue-400',
    bgColor: 'bg-blue-50 dark:bg-blue-900/20',
    borderColor: 'border-blue-200 dark:border-blue-800'
  }
  return { 
    text: 'Worth Considering', 
    icon: Sparkles, 
    color: 'text-muted-foreground',
    bgColor: 'bg-muted/50',
    borderColor: 'border-muted'
  }
})

const archetypeInfo = computed(() => {
  const info = {
    DIAGNOSTIC_ASSESSMENT: {
      label: 'Diagnostic & Assessment',
      description: 'Evaluates situations to identify problems or areas for improvement',
      color: 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-300',
      icon: CheckCircle,
    },
    RECOMMENDATION_SOLUTION: {
      label: 'Recommendation & Solution',
      description: 'Guides users to the most suitable product, service, or plan',
      color: 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-300',
      icon: Target,
    },
    PERSONALITY_ARCHETYPE: {
      label: 'Personality & Archetype',
      description: 'Categorizes users into types based on traits or preferences',
      color: 'bg-purple-100 text-purple-800 dark:bg-purple-900/20 dark:text-purple-300',
      icon: Users,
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
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ')
}
</script>

<template>
  <Dialog :open="open" @update:open="handleClose">
    <DialogContent class="max-w-5xl max-h-[90vh] overflow-y-auto">
      <DialogHeader class="space-y-6">
        <div class="flex items-start justify-between gap-6">
          <div class="space-y-4 flex-1">
            <DialogTitle class="text-3xl leading-tight pr-8">{{ idea.title }}</DialogTitle>
            <div class="flex items-center gap-3 text-sm text-muted-foreground">
              <span>{{ formatSubtype(idea.subtype) }}</span>
              <span>•</span>
              <span>{{ scorePercentage }}% compatibility</span>
            </div>
          </div>
        </div>
      </DialogHeader>

      <div class="space-y-8 py-6">
        <!-- Recommendation Level - Subtle -->
        <div class="flex items-center gap-3 text-sm">
          <component
            :is="recommendationLevel.icon"
            :class="['h-4 w-4', recommendationLevel.color]"
          />
          <span class="font-medium">{{ recommendationLevel.text }}</span>
          <span class="text-muted-foreground">
            ({{ scorePercentage }}% compatibility)
          </span>
        </div>

        <div class="space-y-8">
          <!-- Why This Quiz -->
          <div v-if="idea.justification">
            <h3 class="text-xl font-semibold mb-4">Why This Quiz?</h3>
            <p class="text-muted-foreground leading-relaxed text-base">
              {{ idea.justification }}
            </p>
          </div>

          <!-- Target Audience -->
          <div v-if="idea.targetAudience">
            <h3 class="text-xl font-semibold mb-4">Target Audience</h3>
            <p class="text-muted-foreground leading-relaxed text-base">
              {{ idea.targetAudience }}
            </p>
          </div>

          <!-- User Goal -->
          <div v-if="idea.userGoal">
            <h3 class="text-xl font-semibold mb-4">Your Campaign Goal</h3>
            <div class="p-4 rounded-lg bg-muted/30 border-l-4 border-primary">
              <p class="text-muted-foreground leading-relaxed text-base italic">
                "{{ idea.userGoal }}"
              </p>
            </div>
          </div>

          <!-- Quiz Type Info -->
          <div>
            <h3 class="text-xl font-semibold mb-4">About This Quiz Type</h3>
            <p class="text-muted-foreground leading-relaxed text-base">
              {{ archetypeInfo.description }}
            </p>
          </div>
        </div>

        <!-- Call to Action - Subtle -->
        <div class="pt-4 border-t">
          <div class="flex items-center gap-3 mb-3">
            <Rocket class="h-4 w-4 text-primary" />
            <h3 class="text-lg font-semibold">Ready to Build?</h3>
          </div>
          <p class="text-sm text-muted-foreground leading-relaxed">
            Deploy this quiz idea to start building your lead generation machine. Our AI will help you create engaging questions and compelling results.
          </p>
        </div>
      </div>

      <DialogFooter class="flex-col sm:flex-row gap-3 pt-6">
        <Button variant="outline" @click="handleClose" size="lg" class="flex-1 sm:flex-initial">
          Back to Ideas
        </Button>
        <Button @click="handleDeploy" size="lg" class="flex-1 sm:flex-initial px-8">
          <Rocket class="mr-2 h-4 w-4" />
          Deploy This Quiz
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
