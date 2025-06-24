<script setup lang="ts">
import { ref, computed } from 'vue'
import { useEventListener } from '@vueuse/core'
import { Button } from '@ui/button'
import { Textarea } from '@ui/textarea'
import { Card, CardContent, CardDescription, CardFooter, CardHeader } from '@ui/card'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@ui/collapsible'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@ui/tooltip'
import { Loader2, Plus, Sparkles } from 'lucide-vue-next'

interface Props {
  isGenerating?: boolean
}

interface Emits {
  (e: 'generate', goal: string): void
}

const props = defineProps<Props>()
const emit = defineEmits<Emits>()

const userGoal = ref('')
const isExpanded = ref(false)
const textareaRef = ref<HTMLTextAreaElement>()

const hasGoal = computed(() => userGoal.value.trim().length > 0)

function handleGenerate() {
  emit('generate', userGoal.value)
}

function clearGoal() {
  userGoal.value = ''
  isExpanded.value = false
}

// Focus textarea when expanded
function onOpenChange(open: boolean) {
  isExpanded.value = open
  if (open) {
    setTimeout(() => textareaRef.value?.focus(), 100)
  }
}

// Keyboard shortcut: Cmd/Ctrl + Enter
useEventListener('keydown', (e: KeyboardEvent) => {
  if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && !props.isGenerating) {
    handleGenerate()
  }
})
</script>

<template>
  <Card>
    <CardHeader>
      <CardDescription>
        Aery will analyze your business profile and generate quiz ideas tailored to your audience
      </CardDescription>
    </CardHeader>

    <CardContent>
      <TooltipProvider :delay-duration="300">
        <Tooltip>
          <TooltipTrigger as-child>
            <Button
              @click="handleGenerate"
              :disabled="props.isGenerating"
              variant="default"
              class="w-full"
              size="lg"
            >
              <Sparkles v-if="!props.isGenerating" class="mr-2 h-4 w-4" />
              <Loader2 v-if="props.isGenerating" class="mr-2 h-4 w-4 animate-spin" />
              {{ props.isGenerating ? 'Generating Ideas...' : 'Generate Quiz Ideas' }}
            </Button>
          </TooltipTrigger>
          <TooltipContent>
            <p class="text-xs">Press ⌘+Enter to generate</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    </CardContent>

    <!-- Optional campaign goal in CardFooter -->
    <Collapsible v-model:open="isExpanded" @update:open="onOpenChange">
      <CardFooter class="flex-col space-y-0 p-0">
        <div class="w-full px-6 py-3">
          <TooltipProvider :delay-duration="300">
            <Tooltip>
              <TooltipTrigger as-child>
                <CollapsibleTrigger as-child>
                  <button
                    class="group flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground transition-colors"
                  >
                    <div
                      class="rounded-full border border-muted-foreground/20 p-0.5 group-hover:border-muted-foreground/40 transition-colors"
                    >
                      <Plus class="h-3 w-3" />
                    </div>
                    <span>Add specific campaign goal (optional)</span>
                  </button>
                </CollapsibleTrigger>
              </TooltipTrigger>
              <TooltipContent side="right" class="max-w-xs">
                <p class="text-xs">
                  Have a specific marketing objective? Add details for more targeted quiz
                  suggestions
                </p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>

        <CollapsibleContent class="w-full">
          <div class="px-6 space-y-3">
            <Textarea
              ref="textareaRef"
              v-model="userGoal"
              placeholder="Capture bottom-of-funnel leads for upcoming Labor Day sale"
              class="min-h-[80px] resize-none text-sm"
            />
            <div class="flex justify-end">
              <button
                v-if="hasGoal"
                @click="clearGoal"
                class="text-xs text-muted-foreground hover:text-foreground transition-colors"
              >
                Clear goal
              </button>
            </div>
          </div>
        </CollapsibleContent>
      </CardFooter>
    </Collapsible>
  </Card>
</template>
