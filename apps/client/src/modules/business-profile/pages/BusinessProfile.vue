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
import { ChevronDown } from 'lucide-vue-next'
import { computed, ref } from 'vue'
import { useAuth } from '@auth/stores/auth.store'
import { useBusinessProfile } from '../api/useBusinessProfile'
import NewBusinessProfileLauncher from '../components/NewBusinessProfileLauncher.vue'
import BusinessProfileForm from '../components/BusinessProfileForm.vue'
import { storeToRefs } from 'pinia'
import { useDeleteBusinessProfile } from '../api/useDeleteBusinessProfile'

// Store integration
const auth = useAuth()
const { activeBusinessProfileId: activeBusinessId } = storeToRefs(auth)

// Data Composables
const { data: currentBusinessProfile } = useBusinessProfile(activeBusinessId)
const deleteMutation = useDeleteBusinessProfile()
const isDeleting = computed(() => deleteMutation.asyncStatus.value === 'loading')

const switchForm = ref({
  business_profile_id: 0,
  processing: false,
})

const switchBusinessProfile = async (profileId: string) => {
  if (profileId === activeBusinessId.value) return
  switchForm.value.processing = true
  await auth.setActiveBusinessProfile(profileId)
  switchForm.value.processing = false
}

function handleDeleteProfile() {
  if (!currentBusinessProfile.value) return
  if (confirm(`Are you sure you want to delete ${currentBusinessProfile.value.name}?`)) {
    deleteMutation.mutate(currentBusinessProfile.value.id)
  }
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
      <BusinessProfileForm />
    </div>

    <div class="mt-8 border-t pt-6">
      <div class="flex justify-end">
        <Button
          variant="destructive"
          :disabled="!currentBusinessProfile || isDeleting"
          @click="handleDeleteProfile"
        >
          <span v-if="isDeleting">Deleting...</span>
          <span v-else>Delete Business</span>
        </Button>
      </div>
    </div>
  </PageContainer>
</template>
