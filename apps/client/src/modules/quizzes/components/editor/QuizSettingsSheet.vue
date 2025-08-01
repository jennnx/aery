<script setup lang="ts">
import { SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@ui/sheet'
import { useUpdateQuiz } from '../../api/useUpdateQuiz'
import { Form, FormField, FormItem, FormLabel, FormControl, FormDescription } from '@ui/form'
import { updateQuizSettingsSchema } from '../../api/useUpdateQuiz'
import { Input } from '@ui/input'
import { Button } from '@ui/button'
import { toTypedSchema } from '@vee-validate/zod'
import type { QuizDetail } from '../../api/useQuiz'
import { Textarea } from '@ui/textarea'
import { computed } from 'vue'

interface Emits {
  (e: 'update:open', value: boolean): void
}

defineEmits<Emits>()

const props = defineProps<{
  quiz: QuizDetail
}>()

const updateMutation = useUpdateQuiz(computed(() => props.quiz.id))
</script>

<template>
  <SheetContent @update:open="$emit('update:open', $event)" side="right">
    <SheetHeader class="pt-8 px-6">
      <SheetTitle class="text-lg">Quiz Settings</SheetTitle>
      <SheetDescription>
        These internal settings will be used to help guide the AI when generating content. It will
        not be visible to the user.
      </SheetDescription>
    </SheetHeader>
    <!-- Content section -->
    <Form
      :initial-values="props.quiz"
      :validation-schema="toTypedSchema(updateQuizSettingsSchema)"
      @submit="updateMutation.mutate"
      class="space-y-6 px-8"
    >
      <FormField v-slot="{ componentField }" name="title">
        <FormItem>
          <FormLabel>Title</FormLabel>
          <FormControl>
            <Input v-bind="componentField" />
          </FormControl>
          <FormDescription> The title of the quiz visible to you and the Aery AI. </FormDescription>
        </FormItem>
      </FormField>
      <FormField v-slot="{ componentField }" name="campaignObjective">
        <FormItem>
          <FormLabel>Campaign Objective</FormLabel>
          <FormControl>
            <Textarea v-bind="componentField" />
          </FormControl>
          <FormDescription>
            What you as a business owner want to achieve with this campaign.
          </FormDescription>
        </FormItem>
      </FormField>
      <FormField v-slot="{ componentField }" name="quizObjective">
        <FormItem>
          <FormLabel>Quiz Objective</FormLabel>
          <FormControl>
            <Textarea v-bind="componentField" />
          </FormControl>
          <FormDescription> The experience this quiz will provide to the user. </FormDescription>
        </FormItem>
      </FormField>
      <FormField v-slot="{ componentField }" name="targetAudience">
        <FormItem>
          <FormLabel>Target Audience</FormLabel>
          <FormControl>
            <Textarea v-bind="componentField" />
          </FormControl>
        </FormItem>
      </FormField>
      <div class="flex justify-end">
        <Button type="submit" :disabled="updateMutation.asyncStatus.value === 'loading'">
          {{ updateMutation.asyncStatus.value === 'loading' ? 'Saving...' : 'Save' }}
        </Button>
      </div>
    </Form>
  </SheetContent>
</template>
