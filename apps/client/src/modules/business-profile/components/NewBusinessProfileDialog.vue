<script setup lang="ts">
import { ref, computed, watch, watchEffect } from 'vue'
import { Dialog, DialogContent, DialogTitle } from '@ui/dialog'
import { Button } from '@ui/button'
import { Input } from '@ui/input'
import { Label } from '@ui/label'
import { Progress } from '@ui/progress'
import { useQueryCache } from '@pinia/colada'
import { useVerifyBusinessUrl } from '../api/useVerifyBusinessUrl'
import { useCreateBusinessProfile } from '../api/useCreateBusinessProfile'
import { useStartProfilingJob } from '../api/useStartProfilingJob'
import { useProfilingStatus } from '../api/useProfilingStatus'
import { BUSINESS_PROFILE_SUMMARY_QUERY_KEY } from '../composables/useBusinessProfileSummary'
import { useAuth } from '@auth/stores/auth.store'
import { Loader2 } from 'lucide-vue-next'

const props = defineProps<{ open: boolean }>()
const emits = defineEmits<{ 'update:open': [boolean]; complete: [] }>()

const localOpen = ref(props.open)
watch(
  () => props.open,
  (val) => {
    localOpen.value = val
  },
)
watch(localOpen, (val) => emits('update:open', val))

const step = ref<'input' | 'progress' | 'error'>('input')
const url = ref('')
const name = ref('')
const errorMessage = ref('')
const progress = ref(0)
const queryEnabled = computed(
  () => step.value === 'progress' && !!createdProfileId.value && progress.value !== 100,
)

const verifyMutation = useVerifyBusinessUrl()
const createMutation = useCreateBusinessProfile()
const startProfilingMutation = useStartProfilingJob()
const verifyLoading = computed(() => verifyMutation.asyncStatus.value === 'loading')
const createLoading = computed(() => createMutation.asyncStatus.value === 'loading')

const createdProfileId = ref<string | null>(null)
const cache = useQueryCache()

const profilingQuery = useProfilingStatus(createdProfileId, {
  enabled: queryEnabled,
})

watchEffect(() => {
  const queryData = profilingQuery.data.value
  if (queryData?.progress) {
    progress.value = queryData.progress
  }
  if (queryData?.status === 'completed' && queryData.profile) {
    // The job is done and we have the final profile data.
    // Seed the cache for the main page's query.
    cache.setQueryData(BUSINESS_PROFILE_SUMMARY_QUERY_KEY(queryData.profile.id), queryData.profile)
    handleCompleted()
  }
})

async function handleCompleted() {
  const auth = useAuth()
  // Refresh auth state first to get fresh list of profiles
  await auth.initialize()
  if (createdProfileId.value) {
    await auth.setActiveBusinessProfile(createdProfileId.value)
  }
  emits('complete')
  localOpen.value = false
}

async function handleStart() {
  errorMessage.value = ''
  // Basic validation
  if (!url.value.trim()) {
    errorMessage.value = 'Website URL is required'
    return
  }
  if (!name.value.trim()) {
    errorMessage.value = 'Business name is required'
    return
  }
  // Verify URL
  const verifyResult = await verifyMutation.mutateAsync({ url: url.value.trim() })
  if (!verifyResult.valid) {
    errorMessage.value = verifyResult.error || 'Invalid website URL'
    return
  }
  // Create business profile
  const profile = await createMutation.mutateAsync({
    name: name.value.trim(),
    websiteUrl: url.value.trim(),
  })
  createdProfileId.value = profile.id
  // Trigger profiling job
  await startProfilingMutation.mutateAsync({ id: profile.id })
  step.value = 'progress'
}
</script>

<template>
  <Dialog v-model:open="localOpen">
    <DialogContent class="max-w-3xl w-[90vw]">
      <template v-if="step === 'input'">
        <div class="space-y-6">
          <DialogTitle>Create New Business Profile</DialogTitle>

          <div class="space-y-2">
            <Label for="website">Website URL</Label>
            <Input id="website" v-model="url" placeholder="https://example.com" />
          </div>

          <div class="space-y-2">
            <Label for="name">Business Name</Label>
            <Input id="name" v-model="name" placeholder="Acme Inc." />
          </div>

          <p v-if="errorMessage" class="text-destructive text-sm">{{ errorMessage }}</p>

          <div class="flex items-center gap-3">
            <Button
              type="button"
              @click="handleStart"
              :disabled="verifyLoading || createLoading || url.length === 0 || name.length === 0"
            >
              Start Profiling
            </Button>
            <Button variant="ghost" type="button" @click="localOpen = false"> Cancel </Button>
          </div>
        </div>
      </template>

      <template v-else-if="step === 'progress'">
        <div class="space-y-6">
          <div class="flex items-center gap-2">
            <Loader2 class="animate-spin" />
            <h2 class="text-xl font-semibold">Profiling your business...</h2>
          </div>
          <Progress :model-value="progress" />
          <p class="text-muted-foreground text-sm">
            This may take a minute or two. Feel free to stay on this page.
          </p>
        </div>
      </template>

      <template v-else>
        <div class="space-y-4">
          <h2 class="text-xl font-semibold text-destructive">Something went wrong</h2>
          <p>{{ errorMessage }}</p>
          <Button @click="step = 'input'">Try Again</Button>
        </div>
      </template>
    </DialogContent>
  </Dialog>
</template>
