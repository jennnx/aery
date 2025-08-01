<script setup lang="ts">
import { RouterView } from 'vue-router'
import { initializeTheme } from '@/modules/settings/composables/useAppearance'
import { onMounted, ref } from 'vue'
import { useAuth } from '@auth/stores/auth.store'
import Splash from './pages/Splash.vue'
import { Toaster } from '@ui/sonner'
import 'vue-sonner/style.css'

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
  <Toaster />
  <RouterView v-if="minSplashElapsed && auth.isInitialized" />
  <Splash v-else />
</template>
