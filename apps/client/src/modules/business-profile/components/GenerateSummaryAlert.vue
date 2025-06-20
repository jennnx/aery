<script setup lang="ts">
import { Button } from '@ui/button'
import { Alert, AlertDescription, AlertTitle } from '@ui/alert'
import { Loader2, WandSparklesIcon } from 'lucide-vue-next'

defineProps<{
  isRegenerating?: boolean
}>()

const emit = defineEmits<{
  (e: 'regenerate'): void
}>()
</script>

<template>
  <Alert class="mb-6">
    <WandSparklesIcon />
    <AlertTitle class="font-semibold">Your Business Summary is Missing</AlertTitle>
    <AlertDescription class="flex flex-col items-start gap-2 mt-1">
      <p>
        Let our AI create a summary to give you a quick overview of how we understand your business.
      </p>
      <Button variant="outline" @click="emit('regenerate')" :disabled="isRegenerating">
        <Loader2 v-if="isRegenerating" class="mr-2 h-4 w-4 animate-spin" />
        {{ isRegenerating ? 'Generating...' : 'Generate AI Summary' }}
      </Button>
    </AlertDescription>
  </Alert>
</template>
