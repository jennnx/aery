<script setup lang="ts">
import { ref, computed } from 'vue'
import { useScroll } from '@vueuse/core'
import type { QuizDetail } from '../../api/useQuiz'
import { useCanvas, type CanvasMode } from '../../composables/useCanvas'
import BuildView from './views/BuildView.vue'
import LogicView from './views/LogicView.vue'
import ConfigurationView from './views/ConfigurationView.vue'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@ui/tabs'

defineProps<{
  quiz: QuizDetail
}>()

const { mode, switchMode } = useCanvas()

function updateMode(newMode: string | number) {
  const mode = newMode as CanvasMode
  switchMode(mode)
}

// Scroll-based animation logic
const scrollContainer = ref<HTMLElement>()
const { y } = useScroll(scrollContainer)
const SCROLL_THRESHOLD = 50 // pixels of leeway

const isScrolled = computed(() => y.value > SCROLL_THRESHOLD)

// Dynamic classes based on scroll state
const tabsListClasses = computed(() => {
  const baseClasses =
    'grid grid-cols-3 border-b w-full mx-auto sticky top-0 z-10 transition-all duration-600 ease-in-out'

  if (isScrolled.value) {
    return `${baseClasses} max-w-xl rounded-xl`
  } else {
    return `${baseClasses} max-w-4xl rounded` // Need explicit max width to enable width interpolation
  }
})
</script>

<template>
  <div class="flex flex-1 flex-col mt-4 lg:mt-8">
    <Tabs
      :model-value="mode"
      @update:model-value="updateMode"
      class="flex flex-col h-full overflow-y-auto"
      ref="scrollContainer"
    >
      <TabsList :class="tabsListClasses">
        <TabsTrigger value="build" :class="isScrolled ? 'rounded-xl' : 'rounded'"
          >Build</TabsTrigger
        >
        <TabsTrigger value="logic" :class="isScrolled ? 'rounded-xl' : 'rounded'"
          >Logic</TabsTrigger
        >
        <TabsTrigger value="configuration" :class="isScrolled ? 'rounded-xl' : 'rounded'">
          Configuration
        </TabsTrigger>
      </TabsList>
      <TabsContent value="build" class="mt-0">
        <BuildView :quiz="quiz" />
      </TabsContent>
      <TabsContent value="logic" class="mt-0">
        <LogicView :quiz="quiz" />
      </TabsContent>
      <TabsContent value="configuration" class="mt-0">
        <ConfigurationView :quiz="quiz" />
      </TabsContent>
    </Tabs>
  </div>
</template>
