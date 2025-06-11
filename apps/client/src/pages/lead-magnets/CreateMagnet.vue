<script setup lang="ts">
import PageContainer from '@/components/core/PageContainer.vue'
import PageHeading from '@/components/core/PageHeading.vue'
import LeadMagnetSection from '@/components/lead-magnets/LeadMagnetSection.vue'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import AppLayout from '@/layouts/AppLayout.vue'
import type { BreadcrumbItem, LeadMagnetCategory, LeadMagnetSubtype } from '@/types'
import { ref, onMounted } from 'vue'

const breadcrumbs: BreadcrumbItem[] = [
  {
    title: 'Lead Magnets',
    href: '/lead-magnets',
  },
  {
    title: 'Create Lead Magnet',
    href: '/lead-magnets/create',
  },
]

// Dummy categories data with subtypes
const categories = ref<
  (LeadMagnetCategory & {
    subtypes: (LeadMagnetSubtype & {
      enabled: boolean
    })[]
  })[]
>([
  {
    id: 1,
    name: 'Quiz',
    slug: 'quiz',
    description: 'Interactive quizzes to engage your audience',
    created_at: '2024-01-01T00:00:00Z',
    updated_at: '2024-01-01T00:00:00Z',
    subtypes: [
      {
        id: 1,
        category_id: 1,
        name: 'Multiple Choice Quiz',
        slug: 'multiple-choice-quiz',
        description: 'Traditional quiz with multiple choice questions',
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-01T00:00:00Z',
        enabled: true,
      },
      {
        id: 2,
        category_id: 1,
        name: 'Conversational Quiz',
        slug: 'conversational-quiz',
        description: 'Chat-like quiz experience with personalized results',
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-01T00:00:00Z',
        enabled: true,
      },
    ],
  },
  {
    id: 2,
    name: 'Downloadable',
    slug: 'downloadable',
    description: 'PDF downloads and digital resources',
    created_at: '2024-01-01T00:00:00Z',
    updated_at: '2024-01-01T00:00:00Z',
    subtypes: [
      {
        id: 3,
        category_id: 2,
        name: 'Checklist PDF',
        slug: 'checklist-pdf',
        description: 'Step-by-step checklist in PDF format',
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-01T00:00:00Z',
        enabled: true,
      },
      {
        id: 4,
        category_id: 2,
        name: 'Report PDF',
        slug: 'report-pdf',
        description: 'Detailed report or white paper',
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-01T00:00:00Z',
        enabled: true,
      },
      {
        id: 5,
        category_id: 2,
        name: 'eBook',
        slug: 'ebook',
        description: 'Comprehensive digital book',
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-01T00:00:00Z',
        enabled: false, // Coming soon
      },
    ],
  },
  {
    id: 3,
    name: 'Widget',
    slug: 'widget',
    description: 'Interactive tools and calculators',
    created_at: '2024-01-01T00:00:00Z',
    updated_at: '2024-01-01T00:00:00Z',
    subtypes: [
      {
        id: 6,
        category_id: 3,
        name: 'Calculator',
        slug: 'calculator',
        description: 'Custom calculator for your industry',
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-01T00:00:00Z',
        enabled: false, // Coming soon
      },
      {
        id: 7,
        category_id: 3,
        name: 'Assessment Tool',
        slug: 'assessment-tool',
        description: 'Interactive assessment with scoring',
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-01T00:00:00Z',
        enabled: false, // Coming soon
      },
    ],
  },
])

const selectedSubtype = ref<LeadMagnetSubtype | null>(null)
const form = ref({
  subtype_id: null as number | null,
  processing: false,
  errors: {
    subtype_id: '',
  },
})

const iconMap: Record<string, string> = {
  'multiple-choice-quiz': 'listChecks',
  'conversational-quiz': 'messageCircle',
  'checklist-pdf': 'fileCheck2',
  'report-pdf': 'fileText',
  ebook: 'bookOpen',
  calculator: 'calculator',
  'assessment-tool': 'clipboardCheck',
}

const pluralizeCategory = (name: string): string => {
  const pluralMap: Record<string, string> = {
    Quiz: 'Quizzes',
    Downloadable: 'Downloadables',
    Widget: 'Widgets & Tools',
  }
  return pluralMap[name] || name
}

const handleCardClick = (subtype: LeadMagnetSubtype & { enabled: boolean }, event: Event) => {
  event.stopPropagation()
  if (subtype.enabled) {
    if (selectedSubtype.value?.id === subtype.id) {
      selectedSubtype.value = null
      form.value.subtype_id = null
    } else {
      selectedSubtype.value = subtype
      form.value.subtype_id = subtype.id
    }
    form.value.errors.subtype_id = ''
  }
}

const handleCreate = () => {
  if (form.value.subtype_id != null) {
    form.value.processing = true
    form.value.errors.subtype_id = ''

    // Simulate API call
    setTimeout(() => {
      form.value.processing = false
      alert(`Creating ${selectedSubtype.value?.name}! This is a demo - no actual creation.`)

      // Reset form
      selectedSubtype.value = null
      form.value.subtype_id = null
    }, 1500)
  } else {
    form.value.errors.subtype_id = 'Please select a lead magnet type to create.'
  }
}

const clearSelection = () => {
  selectedSubtype.value = null
  form.value.subtype_id = null
  form.value.errors.subtype_id = ''
}

// Handle escape key to clear selection
const handleKeyDown = (event: KeyboardEvent) => {
  if (event.key === 'Escape') {
    clearSelection()
  }
}

// Set page title and add keyboard listener
onMounted(() => {
  document.title = 'Create Lead Magnet - Zen'
  document.addEventListener('keydown', handleKeyDown)
})
</script>

<template>
  <AppLayout :breadcrumbs="breadcrumbs">
    <PageContainer class="flex flex-col gap-8">
      <PageHeading>
        <template #title>Create Lead Magnet</template>
        <template #description>Choose a type of lead magnet to create for your audience</template>
        <template #action>
          <Button
            class="cursor-pointer"
            size="lg"
            variant="default"
            :disabled="!selectedSubtype || form.processing"
            @click="handleCreate"
          >
            {{ form.processing ? 'Creating...' : 'Create' }}
          </Button>
        </template>
      </PageHeading>

      <Alert v-if="form.errors.subtype_id" variant="destructive">
        <AlertDescription>
          {{ form.errors.subtype_id }}
        </AlertDescription>
      </Alert>

      <div class="flex flex-col gap-8">
        <LeadMagnetSection
          v-for="category in categories"
          :key="category.id"
          :category="category"
          :category-name-override="pluralizeCategory(category.name)"
          :selected-subtype="selectedSubtype"
          :icon-map="iconMap"
          @card-click="handleCardClick"
        />
      </div>
    </PageContainer>
  </AppLayout>
</template>
