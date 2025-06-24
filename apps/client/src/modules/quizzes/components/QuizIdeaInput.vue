<script setup lang="ts">
import { ref } from 'vue'
import { Button } from '@ui/button'
import { Textarea } from '@ui/textarea'
import { Loader2 } from 'lucide-vue-next'

interface Props {
  isGenerating?: boolean
}

interface Emits {
  (e: 'generate', goal: string): void
}

const props = defineProps<Props>()
const emit = defineEmits<Emits>()

const userGoal = ref('')

function handleGenerate() {
  emit('generate', userGoal.value)
}
</script>

<template>
  <div class="space-y-4">
    <Textarea
      v-model="userGoal"
      placeholder="Describe your campaign goal (optional)"
      class="min-h-[120px] resize-none"
    />
    <Button 
      @click="handleGenerate" 
      :disabled="props.isGenerating"
      class="w-full"
    >
      <Loader2 v-if="props.isGenerating" class="mr-2 h-4 w-4 animate-spin" />
      {{ props.isGenerating ? 'Generating...' : 'Generate' }}
    </Button>
  </div>
</template>