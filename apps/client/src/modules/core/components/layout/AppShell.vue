<script setup lang="ts">
import { SidebarProvider } from '@ui/sidebar'
import { useRoute } from 'vue-router'
import { computed } from 'vue'

interface Props {
  variant?: 'header' | 'sidebar'
}

defineProps<Props>()

const route = useRoute()

// We use two separate localStorage keys to maintain the sidebar state
// for the general app and for focused "edit" views.
const isEditView = computed(() => route.name === 'quizzes.edit')
const storageKey = computed(() =>
  isEditView.value ? 'edit-view-sidebar-state' : 'general-sidebar-state',
)

// The default state is also different.
// Collapsed for edit views, expanded for general views.
const defaultOpenState = computed(() => !isEditView.value)
</script>

<template>
  <div v-if="variant === 'header'" class="flex min-h-screen w-full flex-col">
    <slot />
  </div>
  <SidebarProvider v-else :default-open="defaultOpenState" :storage-key="storageKey">
    <slot />
  </SidebarProvider>
</template>
