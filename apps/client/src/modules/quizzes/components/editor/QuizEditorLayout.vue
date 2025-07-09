<script setup lang="ts">
import { ref } from 'vue'
import type { QuizDetail } from '../../api/useQuiz'
import QuizEditorTopBar from './QuizEditorTopBar.vue'
import QuizChatPanel from './QuizChatPanel.vue'
import QuizSettingsSheet from './QuizSettingsSheet.vue'
import { Sheet } from '@ui/sheet'

interface Props {
  quiz: QuizDetail
}

defineProps<Props>()
const isSheetOpen = ref(false)
</script>

<template>
  <!-- Sheet provider for injection -->
  <Sheet :open="isSheetOpen" @update:open="isSheetOpen = $event">
    <div class="flex h-full w-full flex-col">
      <!-- Floating Top Bar -->
      <QuizEditorTopBar :quiz="quiz" @open-settings="isSheetOpen = true" />

      <!-- Main Content Area -->
      <div class="flex flex-1 h-full overflow-hidden">
        <!-- Chat Panel - Hidden on mobile, visible on md+ -->
        <div class="hidden w-96 border-r md:block h-full">
          <QuizChatPanel />
        </div>

        <!-- Preview Panel - Main content area -->
        <div class="flex flex-1 items-center justify-center bg-muted/30">
          <div class="text-center">
            <div class="text-muted-foreground mb-2 text-lg">Quiz Preview</div>
            <div class="text-muted-foreground text-sm">{{ quiz.title }}</div>
          </div>
        </div>

        <!-- Settings Drawer -->
        <QuizSettingsSheet :quiz="quiz" />
      </div>
    </div>
  </Sheet>
</template>
