// Initialize environment variables before anything else
import './env'
import './assets/main.css'

import { createApp } from 'vue'
import { createPinia } from 'pinia'
import router from './router'
import { PiniaColada } from '@pinia/colada'
import { PiniaColadaRetry } from '@pinia/colada-plugin-retry'
import { PiniaColadaAutoRefetch } from '@pinia/colada-plugin-auto-refetch'

import App from './App.vue'
import { useAuth } from '@auth/stores/auth.store'

const app = createApp(App)

app.use(createPinia())
app.use(router)
app.use(PiniaColada, {
  plugins: [
    PiniaColadaRetry({ retry: 0 }), // Default retry config
    PiniaColadaAutoRefetch({ autoRefetch: false }), // Disabled globally
  ],
})

useAuth().initialize()

app.mount('#app')
