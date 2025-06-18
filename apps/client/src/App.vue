<script setup lang="ts">
import { RouterView } from 'vue-router'
import { initializeTheme } from '@/modules/settings/composables/useAppearance'
import { computed, onMounted, ref } from 'vue'
import { useAuth } from '@auth/stores/auth.store'
import Splash from './pages/Splash.vue'

const auth = useAuth()
const minSplashElapsed = ref(false)

onMounted(async () => {
  initializeTheme()

  new Promise((resolve) =>
    setTimeout(() => {
      minSplashElapsed.value = true
      resolve(true)
    }, 500),
  )
})
</script>

<template>
  <RouterView v-if="minSplashElapsed && auth.isInitialized" />
  <Splash v-else />
</template>
