<script setup lang="ts">
import BusinessCategoryComboBox from '@/components/common/BusinessCategoryComboBox.vue'
import PageContainer from '@/components/core/PageContainer.vue'
import PageHeading from '@/components/core/PageHeading.vue'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import AppLayout from '@/layouts/AppLayout.vue'
import type { BreadcrumbItem } from '@/types'
import { ChevronDown, Plus } from 'lucide-vue-next'
import { computed, ref, onMounted } from 'vue'

const breadcrumbs: BreadcrumbItem[] = [
  {
    title: 'Business Profile',
    href: '/business-profile',
  },
]

// Dummy business profiles data
const businessProfiles = ref([
  {
    id: 1,
    name: 'Acme Corporation',
    logo: 'https://via.placeholder.com/100x100?text=ACME',
    website: 'https://acme.com',
    category: 'technology',
  },
  {
    id: 2,
    name: 'Tech Solutions Inc',
    logo: 'https://via.placeholder.com/100x100?text=TECH',
    website: 'https://techsolutions.com',
    category: 'consulting',
  },
])

const activeBusinessId = ref(1)
const currentBusinessProfile = computed(
  () =>
    businessProfiles.value.find((profile) => profile.id === activeBusinessId.value) ||
    businessProfiles.value[0],
)

// Dummy categories data
const categories = ref({
  technology: 'Technology',
  consulting: 'Consulting',
  ecommerce: 'E-commerce',
  healthcare: 'Healthcare',
  education: 'Education',
  finance: 'Finance',
  marketing: 'Marketing',
  retail: 'Retail',
  manufacturing: 'Manufacturing',
  'real-estate': 'Real Estate',
})

// Form data
const form = ref({
  name: currentBusinessProfile.value?.name || '',
  logo: currentBusinessProfile.value?.logo || '',
  website: currentBusinessProfile.value?.website || '',
  category: currentBusinessProfile.value?.category || '',
  processing: false,
  errors: {
    name: '',
    logo: '',
    website: '',
    category: '',
  },
})

const createForm = ref({
  processing: false,
})

const switchForm = ref({
  business_profile_id: 0,
  processing: false,
})

// Watch for changes to the current business profile and update form values
const updateFormFromProfile = () => {
  if (currentBusinessProfile.value) {
    form.value.name = currentBusinessProfile.value.name || ''
    form.value.logo = currentBusinessProfile.value.logo || ''
    form.value.website = currentBusinessProfile.value.website || ''
    form.value.category = currentBusinessProfile.value.category || ''
  }
}

const handleSubmit = () => {
  if (!currentBusinessProfile.value?.id) {
    console.error('No business profile selected')
    return
  }

  form.value.processing = true
  form.value.errors = { name: '', logo: '', website: '', category: '' }

  // Dummy validation
  if (!form.value.name.trim()) {
    form.value.errors.name = 'Business name is required'
    form.value.processing = false
    return
  }

  // Simulate API call
  setTimeout(() => {
    // Update the current business profile with form data
    const profileIndex = businessProfiles.value.findIndex(
      (p) => p.id === currentBusinessProfile.value?.id,
    )
    if (profileIndex !== -1) {
      businessProfiles.value[profileIndex] = {
        ...businessProfiles.value[profileIndex],
        name: form.value.name,
        logo: form.value.logo,
        website: form.value.website,
        category: form.value.category,
      }
    }

    form.value.processing = false
    alert('Business profile updated successfully!')
  }, 1000)
}

const switchBusinessProfile = (profileId: number) => {
  if (profileId === activeBusinessId.value) return // Don't switch to the same profile

  switchForm.value.processing = true

  // Simulate API call
  setTimeout(() => {
    activeBusinessId.value = profileId
    updateFormFromProfile()
    switchForm.value.processing = false
  }, 500)
}

const createBusinessProfile = () => {
  createForm.value.processing = true

  // Simulate API call
  setTimeout(() => {
    const newId = Math.max(...businessProfiles.value.map((p) => p.id)) + 1
    const newProfile = {
      id: newId,
      name: `New Business ${newId}`,
      logo: '',
      website: '',
      category: '',
    }

    businessProfiles.value.push(newProfile)
    activeBusinessId.value = newId
    updateFormFromProfile()
    createForm.value.processing = false
    alert('New business profile created!')
  }, 1000)
}

// Set page title and initialize form
onMounted(() => {
  document.title = 'Business Profile - Zen'
  updateFormFromProfile()
})
</script>

<template>
  <AppLayout :breadcrumbs="breadcrumbs">
    <PageContainer>
      <PageHeading>
        <template #title>Business Profile</template>
        <template #description>Manage your business information and settings</template>
        <template #action>
          <div class="flex items-center gap-2">
            <Button
              size="sm"
              variant="ghost"
              class="flex items-center"
              @click="createBusinessProfile"
              :disabled="createForm.processing"
            >
              <Plus class="h-4 w-4" />
              <span>New Business</span>
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger as-child>
                <Button variant="outline" class="flex items-center gap-2">
                  {{ currentBusinessProfile?.name || 'Select Business' }}
                  <ChevronDown class="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" class="w-56">
                <DropdownMenuItem
                  v-for="profile in businessProfiles"
                  :key="profile.id"
                  class="cursor-pointer"
                  :class="{ 'bg-accent': profile.id === currentBusinessProfile?.id }"
                  :disabled="switchForm.processing"
                  @click="switchBusinessProfile(profile.id)"
                >
                  {{ profile.name }}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </template>
      </PageHeading>

      <div class="mt-6">
        <Card>
          <CardHeader>
            <CardTitle>Business Information</CardTitle>
            <CardDescription>
              Update your business details that will be displayed across your lead magnets
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form @submit.prevent="handleSubmit" class="space-y-6">
              <div class="space-y-2">
                <Label for="name">Business Name</Label>
                <Input
                  id="name"
                  v-model="form.name"
                  type="text"
                  placeholder="Enter your business name"
                  :disabled="form.processing"
                />
                <p v-if="form.errors.name" class="text-destructive text-sm">
                  {{ form.errors.name }}
                </p>
              </div>

              <div class="space-y-2">
                <Label for="logo">Logo URL</Label>
                <Input
                  id="logo"
                  v-model="form.logo"
                  type="text"
                  placeholder="https://example.com/logo.png"
                  :disabled="form.processing"
                />
                <p v-if="form.errors.logo" class="text-destructive text-sm">
                  {{ form.errors.logo }}
                </p>
                <p class="text-muted-foreground text-sm">Enter the URL of your business logo</p>
              </div>

              <div class="space-y-2">
                <Label for="website">Website</Label>
                <Input
                  id="website"
                  v-model="form.website"
                  type="url"
                  placeholder="https://example.com"
                  :disabled="form.processing"
                />
                <p v-if="form.errors.website" class="text-destructive text-sm">
                  {{ form.errors.website }}
                </p>
                <p class="text-muted-foreground text-sm">Your business website URL</p>
              </div>

              <div class="space-y-2">
                <Label for="category">Business Category</Label>
                <BusinessCategoryComboBox
                  v-model="form.category"
                  :categories="categories"
                  :disabled="form.processing"
                />
                <p v-if="form.errors.category" class="text-destructive text-sm">
                  {{ form.errors.category }}
                </p>
                <p class="text-muted-foreground text-sm">
                  This helps us provide better context for your lead magnets
                </p>
              </div>

              <div class="flex items-center gap-3">
                <Button type="submit" :disabled="form.processing"> Save Changes </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </PageContainer>
  </AppLayout>
</template>
