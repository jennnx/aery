<script setup lang="ts">
import { Button } from '@ui/button'
import { ArrowLeft, Settings } from 'lucide-vue-next'
import { useRouter } from 'vue-router'
import type { QuizDetail } from '../../api/useQuiz'
import SidebarTrigger from '@/modules/core/components/ui/sidebar/SidebarTrigger.vue'

interface Props {
  quiz: QuizDetail
}

interface Emits {
  (e: 'open-settings'): void
}

defineProps<Props>()
defineEmits<Emits>()

const router = useRouter()
</script>

<template>
  <header class="flex h-16 items-center border-b rounded-t-xl bg-background px-4">
    <!-- Left side - Back button -->
    <div class="flex items-center gap-2">
      <SidebarTrigger class="-ml-1" />
      <Button
        variant="ghost"
        size="icon"
        data-testid="editor-back-button"
        @click="router.push(`/quizzes/${quiz.id}`)"
      >
        <ArrowLeft class="h-4 w-4" />
      </Button>
    </div>

    <!-- Center - Quiz name -->
    <div class="flex-1 text-center">
      <span
        class="text-sm font-medium text-foreground cursor-pointer"
        @click="$emit('open-settings')"
        >{{ quiz.title }}</span
      >
    </div>

    <!-- Right side - Action buttons -->
    <div class="flex items-center gap-2">
      <Button variant="outline" size="sm"> Preview </Button>
      <Button variant="default" size="sm"> Deploy </Button>
      <Button
        variant="ghost"
        size="icon"
        data-testid="editor-settings-button"
        @click="$emit('open-settings')"
      >
        <Settings class="h-4 w-4" />
      </Button>
    </div>
  </header>
</template>
