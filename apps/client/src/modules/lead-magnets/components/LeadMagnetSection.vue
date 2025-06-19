<script setup lang="ts">
import type { LeadMagnetCategory, LeadMagnetSubtype } from '@core/types'
import LeadMagnetCard from './LeadMagnetCard.vue'

type Props = {
  category: LeadMagnetCategory & {
    subtypes: (LeadMagnetSubtype & {
      enabled: boolean
    })[]
  }
  selectedSubtype?: LeadMagnetSubtype | null
  iconMap?: Record<string, string>
  categoryNameOverride?: string
}

const { iconMap = {} } = defineProps<Props>()

const emit = defineEmits<{
  cardClick: [subtype: LeadMagnetSubtype & { enabled: boolean }, event: Event]
}>()

const handleCardClick = (subtype: LeadMagnetSubtype & { enabled: boolean }, event: Event) => {
  emit('cardClick', subtype, event)
}
</script>

<template>
  <section class="space-y-4">
    <h2 class="text-lg font-semibold">{{ categoryNameOverride || category.name }}</h2>
    <div class="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      <LeadMagnetCard
        v-for="subtype in category.subtypes"
        :key="subtype.id"
        :subtype="subtype"
        :selected="selectedSubtype?.id === subtype.id"
        :icon-name="iconMap[subtype.slug] || 'file'"
        @click="handleCardClick"
      />
    </div>
  </section>
</template>
