<script setup lang="ts">
import PageContainer from '@/modules/core/components/common/PageContainer.vue'
import PageHeading from '@/modules/core/components/common/PageHeading.vue'
import { useQuiz } from '../api/useQuiz'
import { useRoute } from 'vue-router'

const route = useRoute()
const quizId = route.params.id as string

const { data: quiz, isPending: isLoading, error } = useQuiz(quizId)
</script>

<template>
  <PageContainer>
    <div v-if="isLoading">Loading...</div>
    <div v-else-if="error">Error: {{ error.message }}</div>
    <div v-else-if="quiz">
      <PageHeading>
        <template #title>Edit {{ quiz.title }}</template>
      </PageHeading>
      <!-- Form will go here -->
      <pre>{{ quiz }}</pre>
    </div>
  </PageContainer>
</template>
