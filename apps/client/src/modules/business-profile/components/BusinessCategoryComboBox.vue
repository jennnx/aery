<script setup lang="ts">
import { Button } from '@ui/button'
import {
  Combobox,
  ComboboxAnchor,
  ComboboxEmpty,
  ComboboxGroup,
  ComboboxInput,
  ComboboxItem,
  ComboboxItemIndicator,
  ComboboxList,
  ComboboxTrigger,
} from '@ui/combobox'
import { cn } from '@core/lib/utils'
import { Check, ChevronsUpDown } from 'lucide-vue-next'
import { computed } from 'vue'

interface Props {
  categories: Record<string, string>
  modelValue?: string
  disabled?: boolean
}

interface Emits {
  (event: 'update:modelValue', value: string): void
}

const props = defineProps<Props>()
const emit = defineEmits<Emits>()

// Transform categories object into array format like the example
const categoryOptions = computed(() => {
  return Object.entries(props.categories).map(([value, label]) => ({
    value,
    label,
  }))
})

// Find the selected category object
const selectedCategory = computed(() => {
  return categoryOptions.value.find((option) => option.value === props.modelValue)
})

// Handle value updates
const handleUpdate = (category: { value: string; label: string } | null) => {
  emit('update:modelValue', category?.value || '')
}
</script>

<template>
  <Combobox :model-value="selectedCategory" @update:model-value="handleUpdate" by="value">
    <ComboboxAnchor as-child>
      <ComboboxTrigger as-child>
        <Button
          variant="outline"
          class="w-full justify-between"
          :disabled="disabled"
          :class="{ 'text-muted-foreground': !selectedCategory }"
        >
          {{ selectedCategory?.label ?? 'Select a business category...' }}
          <ChevronsUpDown class="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </ComboboxTrigger>
    </ComboboxAnchor>

    <ComboboxList align="start">
      <ComboboxInput
        class="h-10 rounded-none focus-visible:ring-0"
        placeholder="Search categories..."
      />

      <ComboboxEmpty> No category found. </ComboboxEmpty>

      <ComboboxGroup class="max-h-[200px] overflow-y-auto">
        <ComboboxItem v-for="category in categoryOptions" :key="category.value" :value="category">
          {{ category.label }}

          <ComboboxItemIndicator>
            <Check :class="cn('ml-auto h-4 w-4')" />
          </ComboboxItemIndicator>
        </ComboboxItem>
      </ComboboxGroup>
    </ComboboxList>
  </Combobox>
</template>
