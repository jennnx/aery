<script setup lang="ts">
import { Button } from '@ui/button'
import { useGenerateQuizIdeas } from '../api/useGenerateQuizIdeas'
import { ref } from 'vue'

const ideas = ref()

const { mutateAsync, asyncStatus } = useGenerateQuizIdeas()

async function generate() {
  const result = await mutateAsync({
    userGoal: 'Help our customers decide which of our services is right for them.',
    businessProfileId: 'clxvi911h000008l5gsksg23p',
  })
  ideas.value = result
}
</script>

<template>
  <div class="p-8">
    <h1 class="text-2xl font-bold">New Quiz Wizard</h1>
    <p class="text-muted-foreground">TODO: Build the new quiz wizard here.</p>

    <div class="mt-8">
      <Button @click="generate" :disabled="asyncStatus === 'loading'">
        {{ asyncStatus === 'loading' ? 'Generating...' : 'Generate Ideas' }}
      </Button>
    </div>

    <div v-if="ideas" class="mt-8">
      <h2 class="text-xl font-bold">Generated Ideas</h2>
      <pre class="p-4 mt-4 bg-background rounded-md">{{ ideas }}</pre>
    </div>
  </div>
</template>
