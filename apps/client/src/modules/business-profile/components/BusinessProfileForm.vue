<script setup lang="ts">
import { Button } from '@ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@ui/card'
import { Input } from '@ui/input'
import { Textarea } from '@ui/textarea'
import { Skeleton } from '@ui/skeleton'
import { toTypedSchema } from '@vee-validate/zod'
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormFieldArray,
} from '@ui/form'
import { computed } from 'vue'
import { useAuth } from '@auth/stores/auth.store'
import { useBusinessCategories } from '../api/useBusinessCategories'
import {
  useBusinessProfile,
  useUpdateBusinessProfile,
  updateBusinessProfileSchema,
  type UpdateBusinessProfile,
} from '../api/useBusinessProfile'
import BusinessCategoryComboBox from './BusinessCategoryComboBox.vue'
import { storeToRefs } from 'pinia'

// Store integration
const auth = useAuth()
const { activeBusinessProfileId: activeBusinessId } = storeToRefs(auth)

// Data composables
const { data: categoriesData } = useBusinessCategories()
const { data: currentBusinessProfile } = useBusinessProfile(activeBusinessId)
const updateMutation = useUpdateBusinessProfile()

// Categories mapping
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

// Form submission
const onSubmit = async (values: UpdateBusinessProfile) => {
  if (!currentBusinessProfile.value?.id) {
    console.error('No business profile selected')
    return
  }

  await updateMutation.mutateAsync({
    id: currentBusinessProfile.value.id,
    payload: {
      ...values,
      idealCustomerProfile: Array.isArray(values.idealCustomerProfile)
        ? values.idealCustomerProfile.filter((p: string) => p.trim())
        : [],
    },
  })
}

const pending = computed(() => updateMutation.asyncStatus.value === 'loading')
</script>

<template>
  <Card>
    <CardHeader>
      <CardTitle>Business Information</CardTitle>
      <CardDescription>
        Update your business details that will be displayed across your lead magnets
      </CardDescription>
    </CardHeader>
    <CardContent>
      <!-- Loading state while profile fetches -->
      <div v-if="!currentBusinessProfile" class="space-y-6">
        <div class="space-y-2">
          <Skeleton class="h-4 w-24" />
          <Skeleton class="h-10 w-full" />
        </div>
        <div class="space-y-2">
          <Skeleton class="h-4 w-20" />
          <Skeleton class="h-10 w-full" />
        </div>
        <div class="space-y-2">
          <Skeleton class="h-4 w-16" />
          <Skeleton class="h-10 w-full" />
        </div>
        <div class="space-y-2">
          <Skeleton class="h-4 w-32" />
          <Skeleton class="h-10 w-full" />
        </div>
        <div class="space-y-2">
          <Skeleton class="h-4 w-28" />
          <Skeleton class="h-24 w-full" />
        </div>
        <Skeleton class="h-10 w-32" />
      </div>

      <!-- Actual form when data is loaded -->
      <Form
        v-else
        :key="activeBusinessId ?? ''"
        :initial-values="currentBusinessProfile"
        :validation-schema="toTypedSchema(updateBusinessProfileSchema)"
        @submit="onSubmit"
        class="space-y-6"
      >
        <FormField v-slot="{ componentField }" name="name">
          <FormItem>
            <FormLabel>Business Name</FormLabel>
            <FormControl>
              <Input
                v-bind="componentField"
                placeholder="Enter your business name"
                :disabled="pending"
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="logoUrl">
          <FormItem>
            <FormLabel>Logo URL</FormLabel>
            <FormControl>
              <Input
                v-bind="componentField"
                type="url"
                placeholder="https://example.com/logo.png"
                :disabled="pending"
              />
            </FormControl>
            <FormDescription>Enter the URL of your business logo</FormDescription>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="websiteUrl">
          <FormItem>
            <FormLabel>Website</FormLabel>
            <FormControl>
              <Input
                v-bind="componentField"
                type="url"
                placeholder="https://example.com"
                :disabled="pending"
              />
            </FormControl>
            <FormDescription>Your business website URL</FormDescription>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="category">
          <FormItem>
            <FormLabel>Business Category</FormLabel>
            <FormControl>
              <BusinessCategoryComboBox
                v-bind="componentField"
                :categories="categories"
                :disabled="pending"
              />
            </FormControl>
            <FormDescription>
              This helps us provide better context for your lead magnets
            </FormDescription>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="businessOverview">
          <FormItem>
            <FormLabel>Business Overview</FormLabel>
            <FormControl>
              <Textarea
                v-bind="componentField"
                rows="4"
                placeholder="Short paragraph describing your business overview"
                :disabled="pending"
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="productAndPricingSummary">
          <FormItem>
            <FormLabel>Product & Pricing Summary</FormLabel>
            <FormControl>
              <Textarea
                v-bind="componentField"
                rows="3"
                placeholder="Describe your products / services and pricing"
                :disabled="pending"
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="brandVoiceTone">
          <FormItem>
            <FormLabel>Brand Voice & Tone</FormLabel>
            <FormControl>
              <Textarea
                v-bind="componentField"
                rows="2"
                placeholder="E.g. Friendly, professional, witty..."
                :disabled="pending"
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <div class="space-y-2">
          <label
            class="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
          >
            Ideal Customer Profiles
          </label>
          <FormFieldArray v-slot="{ fields, push, remove }" name="idealCustomerProfile">
            <div class="space-y-2">
              <div
                v-for="(field, index) in fields"
                :key="field.key"
                class="flex items-center gap-2"
              >
                <FormField v-slot="{ componentField }" :name="`idealCustomerProfile[${index}]`">
                  <FormItem class="flex-1">
                    <FormControl>
                      <Input
                        v-bind="componentField"
                        placeholder="e.g. Marketing Managers at SaaS startups"
                        :disabled="pending"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                </FormField>
                <Button
                  variant="destructive"
                  size="icon"
                  type="button"
                  :disabled="pending"
                  @click="remove(index)"
                >
                  ×
                </Button>
              </div>
              <Button
                variant="secondary"
                size="sm"
                type="button"
                :disabled="pending"
                @click="push('')"
              >
                Add Persona
              </Button>
            </div>
          </FormFieldArray>
        </div>

        <div class="flex items-center gap-3">
          <Button type="submit" :disabled="pending"> Save Changes </Button>
        </div>
      </Form>
    </CardContent>
  </Card>
</template>
