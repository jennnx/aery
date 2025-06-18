// Initialize environment variables before anything else
import "./env"
import './assets/main.css'

import { createApp } from 'vue'
import { createPinia } from 'pinia'
import router from './router'
import { PiniaColada } from '@pinia/colada'

import App from './App.vue'
import { useAuth } from '@auth/stores/auth.store'

const app = createApp(App)

app.use(createPinia())
app.use(router)
app.use(PiniaColada, {})

useAuth().initialize();

app.mount('#app')
