<script setup lang="ts">
import PageContainer from '@/modules/core/components/common/PageContainer.vue'
import PageHeading from '@/modules/core/components/common/PageHeading.vue'
import { useQuiz } from '../api/useQuiz'
import { useRoute, useRouter } from 'vue-router'
import { Button } from '@ui/button'

const route = useRoute()
const router = useRouter()
const quizId = route.params.id as string

const { data: quiz, isPending: isLoading, error } = useQuiz(quizId)

function goToEdit() {
  router.push({ name: 'quizzes.edit', params: { id: quizId } })
}
</script>

<template>
  <PageContainer>
    <div v-if="isLoading">Loading...</div>
    <div v-else-if="error">Error: {{ error.message }}</div>
    <div v-else-if="quiz">
      <PageHeading>
        <template #title>{{ quiz.title }}</template>
        <template #action>
          <Button @click="goToEdit">Edit Quiz</Button>
        </template>
      </PageHeading>
      <pre>{{ quiz }}</pre>
    </div>
  </PageContainer>
</template>
