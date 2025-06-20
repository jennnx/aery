<script setup lang="ts">
import type { BusinessProfileSummary } from '@summon-aery/zen-server'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@ui/card'
import { Button } from '@ui/button'
import { Check, Edit, Sparkles } from 'lucide-vue-next'
import { Loader2 } from 'lucide-vue-next'

interface Props {
  businessName: string
  summary: BusinessProfileSummary
  isRegenerating?: boolean
  onEdit?: () => void
  onRegenerate?: () => void
}

defineProps<Props>()
</script>

<template>
  <Card>
    <CardHeader>
      <div class="flex items-start justify-between gap-4">
        <div class="flex-1 space-y-1.5">
          <CardTitle class="text-2xl">
            Here's what we know about
            <span class="text-primary italic">{{ businessName }}</span>
          </CardTitle>
          <CardDescription class="text-lg leading-relaxed">
            {{ summary.elevatorPitch }}
          </CardDescription>
        </div>
        <div class="flex items-center gap-2">
          <Button
            v-if="onRegenerate"
            @click="onRegenerate"
            variant="outline"
            :disabled="isRegenerating"
          >
            <Loader2 v-if="isRegenerating" class="mr-2 h-4 w-4 animate-spin" />
            <Sparkles v-else class="mr-2 h-4 w-4" />
            {{ isRegenerating ? 'Regenerating...' : 'Regenerate' }}
          </Button>
          <Button v-if="onEdit" @click="onEdit">
            <Edit class="mr-2 h-4 w-4" />
            Edit Profile
          </Button>
        </div>
      </div>
    </CardHeader>
    <CardContent class="space-y-8">
      <!-- Core Value Props -->
      <div v-if="summary.coreValueProps.length > 0" class="space-y-4">
        <h3 class="text-lg font-medium text-foreground">What makes you special:</h3>
        <div class="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <div
            v-for="(prop, index) in summary.coreValueProps"
            :key="index"
            class="flex items-start space-x-4 rounded-lg border bg-background p-4"
          >
            <div
              class="flex size-6 flex-shrink-0 items-center justify-center rounded-full bg-green-500/10 text-green-600 dark:text-green-400"
            >
              <Check class="h-4 w-4" />
            </div>
            <p class="text-sm text-muted-foreground">{{ prop }}</p>
          </div>
        </div>
      </div>

      <!-- Two Column Layout for Offerings and Segments -->
      <div class="grid gap-8 lg:grid-cols-2">
        <!-- Key Offerings -->
        <div v-if="summary.keyOfferings.length > 0" class="space-y-4">
          <h3 class="text-lg font-medium text-foreground">Your main offerings:</h3>
          <div class="space-y-3">
            <div
              v-for="(offering, index) in summary.keyOfferings"
              :key="index"
              class="flex items-baseline space-x-3"
            >
              <div
                class="flex size-5 flex-shrink-0 items-center justify-center rounded-full bg-blue-500/10"
              >
                <span class="text-xs font-semibold text-blue-600 dark:text-blue-400">{{
                  offering.name.charAt(0).toUpperCase()
                }}</span>
              </div>
              <div>
                <h4 class="font-medium text-foreground">{{ offering.name }}</h4>
                <p class="text-sm text-muted-foreground">{{ offering.description }}</p>
              </div>
            </div>
          </div>
        </div>

        <!-- Target Segments -->
        <div v-if="summary.targetSegments.length > 0" class="space-y-4">
          <h3 class="text-lg font-medium text-foreground">Your ideal customers:</h3>
          <div class="space-y-3">
            <div
              v-for="(segment, index) in summary.targetSegments"
              :key="index"
              class="flex items-baseline space-x-3"
            >
              <div
                class="flex size-5 flex-shrink-0 items-center justify-center rounded-full bg-purple-500/10"
              >
                <span class="text-xs font-semibold text-purple-600 dark:text-purple-400">{{
                  segment.title.charAt(0).toUpperCase()
                }}</span>
              </div>
              <div>
                <h4 class="font-medium text-foreground">{{ segment.title }}</h4>
                <p class="text-sm text-muted-foreground">{{ segment.description }}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Differentiators -->
      <div v-if="summary.differentiators.length > 0" class="space-y-4">
        <h3 class="text-lg font-medium text-foreground">What sets you apart:</h3>
        <div class="flex flex-wrap gap-2">
          <span
            v-for="(diff, index) in summary.differentiators"
            :key="index"
            class="inline-flex items-center rounded-full bg-teal-500/10 px-3 py-1 text-sm font-medium text-teal-700 dark:text-teal-300"
          >
            {{ diff }}
          </span>
        </div>
      </div>

      <!-- Brand Personality -->
      <div v-if="summary.brandPersonality" class="space-y-4 border-t pt-8">
        <h3 class="text-lg font-medium text-foreground">Your brand personality:</h3>
        <div class="space-y-3">
          <div>
            <span class="text-sm font-medium text-foreground">Tone: </span>
            <span class="text-sm text-muted-foreground">{{ summary.brandPersonality.tone }}</span>
          </div>
          <div v-if="summary.brandPersonality.attributes.length > 0">
            <span class="text-sm font-medium text-foreground">Key attributes: </span>
            <div class="mt-2 flex flex-wrap gap-2">
              <span
                v-for="(attribute, index) in summary.brandPersonality.attributes"
                :key="index"
                class="inline-flex items-center rounded bg-indigo-500/10 px-2 py-1 text-xs font-medium text-indigo-700 dark:text-indigo-300"
              >
                {{ attribute }}
              </span>
            </div>
          </div>
        </div>
      </div>
    </CardContent>
    <CardFooter>
      <div class="flex w-full items-center justify-between">
        <p class="text-sm text-muted-foreground">Something doesn't look right?</p>
        <Button v-if="onEdit" @click="onEdit" variant="link" class="text-sm">
          See the full details →
        </Button>
      </div>
    </CardFooter>
  </Card>
</template>
