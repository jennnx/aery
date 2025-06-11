// Initialize environment variables before anything else
import "./env"
import './assets/main.css'

import { createApp } from 'vue'
import { createPinia } from 'pinia'
import router from './router'

import App from './App.vue'
import { useAuth } from './stores/auth'

const app = createApp(App)

app.use(createPinia())
app.use(router)

useAuth().initialize();

app.mount('#app')
