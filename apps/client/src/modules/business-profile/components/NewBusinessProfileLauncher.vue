<script setup lang="ts">
import { ref } from 'vue'
import { Button } from '@ui/button'
import NewBusinessProfileDialog from './NewBusinessProfileDialog.vue'
import { Plus } from 'lucide-vue-next'

const open = ref(false)
</script>

<template>
  <div>
    <Button size="sm" variant="ghost" class="flex items-center" @click="open = true">
      <Plus class="h-4 w-4" />
      <span>New Business</span>
    </Button>

    <NewBusinessProfileDialog v-model:open="open" />
  </div>
</template>
