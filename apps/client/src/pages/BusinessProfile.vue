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
import { ChevronDown, Plus } from 'lucide-vue-next'
import { computed, ref, onMounted, watch } from 'vue'
import { useAuth } from '@/stores/auth'
import { useBusinessCategories } from '@/composables/useBusinessCategories'
import { useBusinessProfile, useUpdateBusinessProfile } from '@/composables/useBusinessProfile'

// Store integration
const auth = useAuth()

// Queries
const { data: categoriesData } = useBusinessCategories()

const activeBusinessId = computed(() => auth.activeBusinessProfileId)
const { data: fullProfile } = useBusinessProfile(activeBusinessId.value)
const updateMutation = useUpdateBusinessProfile()

const businessProfiles = computed(() => auth.businessProfiles)

const currentBusinessProfile = computed(() => fullProfile.value)

// Categories mapping computed
const categories = computed<Record<string, string>>(() => {
  return (
    categoriesData.value?.reduce(
      (acc: Record<string, string>, c: { slug: string; name: string }) => {
        acc[c.slug] = c.name
        return acc
      },
      {} as Record<string, string>,
    ) || {}
  )
})

// Form data
const form = ref({
  name: '',
  logoUrl: '',
  websiteUrl: '',
  category: '',
  businessOverview: '',
  productAndPricingSummary: '',
  brandVoiceTone: '',
  idealCustomerProfiles: [] as string[],
  processing: false,
  errors: {
    name: '',
    logoUrl: '',
    websiteUrl: '',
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
    form.value.logoUrl = currentBusinessProfile.value.logoUrl || ''
    form.value.websiteUrl = currentBusinessProfile.value.websiteUrl || ''
    form.value.category = currentBusinessProfile.value.category || ''
    form.value.businessOverview = currentBusinessProfile.value.businessOverview || ''
    form.value.productAndPricingSummary =
      currentBusinessProfile.value.productAndPricingSummary || ''
    form.value.brandVoiceTone = (currentBusinessProfile.value as any).brandVoiceTone || ''
    form.value.idealCustomerProfiles = [
      ...(currentBusinessProfile.value.idealCustomerProfile || []),
    ]
  }
}

const handleSubmit = async () => {
  if (!currentBusinessProfile.value?.id) {
    console.error('No business profile selected')
    return
  }

  form.value.processing = true
  form.value.errors = { name: '', logoUrl: '', websiteUrl: '', category: '' }

  // Simple validation (client side)
  if (!form.value.name.trim()) {
    form.value.errors.name = 'Business name is required'
    form.value.processing = false
    return
  }

  try {
    await updateMutation.mutateAsync({
      id: currentBusinessProfile.value.id,
      payload: {
        name: form.value.name,
        logoUrl: form.value.logoUrl,
        websiteUrl: form.value.websiteUrl,
        category: form.value.category,
        businessOverview: form.value.businessOverview,
        productAndPricingSummary: form.value.productAndPricingSummary,
        brandVoiceTone: form.value.brandVoiceTone,
        idealCustomerProfile: form.value.idealCustomerProfiles.filter((p) => p.trim().length > 0),
      },
    })

    form.value.processing = false
    alert('Business profile updated successfully!')
  } catch (error) {
    console.error(error)
    form.value.processing = false
  }
}

const switchBusinessProfile = async (profileId: string) => {
  if (profileId === activeBusinessId.value) return
  switchForm.value.processing = true
  await setActiveBusiness(profileId)
  switchForm.value.processing = false
}

const createBusinessProfile = () => {
  alert('Creating new business profiles is currently disabled.')
}

// Watch for changes to current profile and sync form values
watch(
  () => currentBusinessProfile.value,
  () => {
    updateFormFromProfile()
  },
  { immediate: true },
)

// Set page title
onMounted(() => {
  document.title = 'Business Profile - Zen'
})

// setter for activeBusinessId
const setActiveBusiness = async (id: string) => {
  await auth.setActiveBusinessProfile(id)
}
</script>

<template>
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
                v-model="form.logoUrl"
                type="text"
                placeholder="https://example.com/logo.png"
                :disabled="form.processing"
              />
              <p v-if="form.errors.logoUrl" class="text-destructive text-sm">
                {{ form.errors.logoUrl }}
              </p>
              <p class="text-muted-foreground text-sm">Enter the URL of your business logo</p>
            </div>

            <div class="space-y-2">
              <Label for="website">Website</Label>
              <Input
                id="website"
                v-model="form.websiteUrl"
                type="url"
                placeholder="https://example.com"
                :disabled="form.processing"
              />
              <p v-if="form.errors.websiteUrl" class="text-destructive text-sm">
                {{ form.errors.websiteUrl }}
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

            <div class="space-y-2">
              <Label for="overview">Business Overview</Label>
              <textarea
                id="overview"
                v-model="form.businessOverview"
                rows="4"
                class="w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                :disabled="form.processing"
                placeholder="Short paragraph describing your business overview"
              ></textarea>
            </div>

            <div class="space-y-2">
              <Label for="pricing-summary">Product & Pricing Summary</Label>
              <textarea
                id="pricing-summary"
                v-model="form.productAndPricingSummary"
                rows="3"
                class="w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                :disabled="form.processing"
                placeholder="Describe your products / services and pricing"
              ></textarea>
            </div>

            <div class="space-y-2">
              <Label for="brand-voice">Brand Voice & Tone</Label>
              <textarea
                id="brand-voice"
                v-model="form.brandVoiceTone"
                rows="2"
                class="w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                :disabled="form.processing"
                placeholder="E.g. Friendly, professional, witty..."
              ></textarea>
            </div>

            <div class="space-y-2">
              <Label>Ideal Customer Profiles</Label>
              <div class="space-y-2">
                <div
                  v-for="(persona, idx) in form.idealCustomerProfiles"
                  :key="idx"
                  class="flex items-center gap-2"
                >
                  <Input
                    v-model="form.idealCustomerProfiles[idx]"
                    placeholder="e.g. Marketing Managers at SaaS startups"
                    :disabled="form.processing"
                  />
                  <Button
                    variant="destructive"
                    size="icon"
                    type="button"
                    @click="form.idealCustomerProfiles.splice(idx, 1)"
                    :disabled="form.processing"
                  >
                    &times;
                  </Button>
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  type="button"
                  @click="form.idealCustomerProfiles.push('')"
                  :disabled="form.processing"
                >
                  Add Persona
                </Button>
              </div>
            </div>

            <div class="flex items-center gap-3">
              <Button type="submit" :disabled="form.processing"> Save Changes </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  </PageContainer>
</template>
