<script setup lang="ts">
import PageContainer from '@/modules/core/components/common/PageContainer.vue'
import PageHeading from '@/modules/core/components/common/PageHeading.vue'
import QuizListTable from '../components/QuizListTable.vue'
</script>

<template>
  <PageContainer>
    <PageHeading>
      <template #title>Generated Quizzes</template>
    </PageHeading>
    <QuizListTable />
  </PageContainer>
</template>
