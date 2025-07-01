<template>
  <div class="user-card">
    <div v-if="isLoading">Loading...</div>
    <div v-else-if="error">Error: {{ error.message }}</div>
    <div v-else-if="data" class="user-info">
      <h2>{{ data.user.firstName }} {{ data.user.lastName }}</h2>
      <p>{{ data.user.email }}</p>
      <p>Session: {{ data.sessionId }}</p>
      <p>Active Profile: {{ data.activeBusinessProfileId }}</p>
      <div v-if="data.businessProfiles.length">
        <h3>Business Profiles:</h3>
        <ul>
          <li v-for="profile in data.businessProfiles" :key="profile.id">
            {{ profile.name }}
          </li>
        </ul>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { client } from '@/modules/core/lib/client'
import type { InferResponseType } from 'hono/client'

// Type for the /api/me response
type MeResponse = InferResponseType<typeof client.api.me.$get>

const data = ref<MeResponse | null>(null)
const isLoading = ref(true)
const error = ref<Error | null>(null)

onMounted(async () => {
  try {
    const response = await client.api.me.$get()
    if (!response.ok) {
      throw new Error('Failed to fetch user info')
    }
    data.value = await response.json()
  } catch (e) {
    error.value = e instanceof Error ? e : new Error('Unknown error')
  } finally {
    isLoading.value = false
  }
})
</script>
