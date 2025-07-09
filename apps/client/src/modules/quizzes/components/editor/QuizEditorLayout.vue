<script setup lang="ts">
import { ref } from 'vue'
import type { QuizDetail } from '../../api/useQuiz'
import QuizEditorTopBar from './QuizEditorTopBar.vue'
import QuizChatPanel from './QuizChatPanel.vue'
import { Drawer, DrawerContent, DrawerTitle, DrawerDescription } from '@ui/drawer'

interface Props {
  quiz: QuizDetail
}

defineProps<Props>()

const isDrawerOpen = ref(false)
</script>

<template>
  <div class="flex h-full w-full flex-col">
    <!-- Floating Top Bar -->
    <QuizEditorTopBar :quiz="quiz" @open-settings="isDrawerOpen = true" />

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
      <Drawer v-model:open="isDrawerOpen" direction="right">
        <DrawerContent class="w-96">
          <div class="p-4">
            <DrawerTitle class="mb-2 text-lg font-semibold">Quiz Settings</DrawerTitle>
            <DrawerDescription class="text-muted-foreground">
              Configure your quiz preferences and options
            </DrawerDescription>
            <div class="mt-4">
              <p class="text-muted-foreground">Right panel content placeholder</p>
            </div>
          </div>
        </DrawerContent>
      </Drawer>
    </div>
  </div>
</template>
