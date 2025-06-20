<script setup lang="ts">
import PageContainer from '@core/components/common/PageContainer.vue'
import PageHeading from '@core/components/common/PageHeading.vue'
import { Button } from '@ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@ui/dropdown-menu'
import { ChevronDown, Loader2 } from 'lucide-vue-next'
import { computed, ref } from 'vue'
import { useAuth } from '@auth/stores/auth.store'
import BusinessProfileForm from '../components/BusinessProfileForm.vue'
import BusinessProfileSummaryCard from '../components/BusinessProfileSummaryCard.vue'
import { storeToRefs } from 'pinia'
import { useDeleteBusinessProfile } from '../api/useDeleteBusinessProfile'
import NewBusinessProfileLauncher from '../components/NewBusinessProfileLauncher.vue'
import { useBusinessProfileSummary } from '../composables/useBusinessProfileSummary'
import GenerateSummaryAlert from '../components/GenerateSummaryAlert.vue'

// Store integration
const auth = useAuth()
const { activeBusinessProfileId } = storeToRefs(auth)

// Data Composables
const {
  profile: currentBusinessProfile,
  isRegenerating,
  regenerateSummary,
} = useBusinessProfileSummary(activeBusinessProfileId)
const deleteMutation = useDeleteBusinessProfile()

// View mode state
const isEditMode = ref(false)
const isDeleting = computed(() => deleteMutation.asyncStatus.value === 'loading')

// Computed properties
const hasSummary = computed(() => !!currentBusinessProfile.value?.summary)
const shouldShowSummary = computed(() => hasSummary.value && !isEditMode.value)

const switchBusinessProfile = async (profileId: string) => {
  if (profileId === activeBusinessProfileId.value) return
  await auth.setActiveBusinessProfile(profileId)
  isEditMode.value = false // Reset to summary view on switch
}

function handleDeleteProfile() {
  if (!currentBusinessProfile.value) return
  if (confirm(`Are you sure you want to delete ${currentBusinessProfile.value.name}?`)) {
    deleteMutation.mutate(currentBusinessProfile.value.id)
  }
}

function handleEditProfile() {
  isEditMode.value = true
}

function handleRegenerateSummary() {
  if (!currentBusinessProfile.value) return
  regenerateSummary(currentBusinessProfile.value.id)
}
</script>

<template>
  <PageContainer>
    <PageHeading>
      <template #title>Business Profile</template>
      <template #description>Manage your business information and settings</template>
      <template #action>
        <div class="flex items-center gap-2">
          <NewBusinessProfileLauncher />
          <DropdownMenu>
            <DropdownMenuTrigger as-child>
              <Button variant="outline" class="flex items-center gap-2">
                {{ currentBusinessProfile?.name || 'Select Business' }}
                <ChevronDown class="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" class="w-56">
              <DropdownMenuItem
                v-for="profile in auth.businessProfiles"
                :key="profile.id"
                class="cursor-pointer"
                :class="{ 'bg-accent': profile.id === currentBusinessProfile?.id }"
                :disabled="deleteMutation.asyncStatus.value === 'loading'"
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
      <Transition name="fade-scale" mode="out-in">
        <!-- Summary View -->
        <div v-if="shouldShowSummary && currentBusinessProfile?.summary">
          <BusinessProfileSummaryCard
            :business-name="currentBusinessProfile.name"
            :summary="currentBusinessProfile.summary"
            :is-regenerating="isRegenerating"
            :on-edit="handleEditProfile"
            :on-regenerate="handleRegenerateSummary"
          />
        </div>

        <!-- Edit Form View -->
        <div v-else>
          <div v-if="isEditMode" class="flex justify-between items-center mb-4">
            <Button
              variant="outline"
              @click="isEditMode = false"
              :disabled="!hasSummary"
            >
              ← Back to Summary
            </Button>
          </div>
          <GenerateSummaryAlert
            v-else-if="!hasSummary && currentBusinessProfile"
            :is-regenerating="isRegenerating"
            @regenerate="handleRegenerateSummary"
          />
          <BusinessProfileForm />
        </div>
      </Transition>
    </div>

    <div class="mt-8 border-t pt-6">
      <div class="flex justify-end">
        <Button
          variant="destructive"
          :disabled="!currentBusinessProfile || isDeleting"
          @click="handleDeleteProfile"
        >
          <span v-if="isDeleting">Deleting...</span>
          <span v-else">Delete Business</span>
        </Button>
      </div>
    </div>
  </PageContainer>
</template>

<style scoped>
.fade-scale-enter-active,
.fade-scale-leave-active {
  transition: all 0.2s ease-in-out;
}
.fade-scale-enter-from,
.fade-scale-leave-to {
  opacity: 0;
  transform: scale(0.95);
}
</style>
