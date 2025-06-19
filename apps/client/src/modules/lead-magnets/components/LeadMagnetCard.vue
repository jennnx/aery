<script setup lang="ts">
import Icon from '@core/components/common/Icon.vue'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@ui/card'
import { cn } from '@core/lib/utils'
import type { LeadMagnetSubtype } from '@core/types'

type Props = {
  subtype: LeadMagnetSubtype & { enabled: boolean }
  selected?: boolean
  iconName?: string
}

const { subtype, selected = false, iconName = 'file' } = defineProps<Props>()

const emit = defineEmits<{
  click: [subtype: Props['subtype'], event: Event]
}>()

const handleClick = (event: Event) => {
  if (subtype.enabled) {
    emit('click', subtype, event)
  }
}
</script>

<template>
  <Card
    :class="
      cn(
        'relative h-full cursor-pointer overflow-visible transition-all duration-200',
        subtype.enabled ? 'hover:border-accent hover:shadow-md' : 'cursor-not-allowed opacity-60',
        selected && 'ring-primary ring-2 ring-offset-2',
      )
    "
    @click="handleClick"
  >
    <span
      v-if="!subtype.enabled"
      class="bg-muted text-muted-foreground border-background absolute -top-2 -right-2 z-10 inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-medium whitespace-nowrap shadow-sm"
    >
      Coming Soon
    </span>
    <CardHeader>
      <div class="flex items-center gap-3">
        <div
          class="border-primary/40 flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg border-2"
        >
          <Icon :name="iconName" class="text-primary h-5 w-5" />
        </div>
        <CardTitle class="text-foreground text-sm leading-tight font-medium">{{
          subtype.name
        }}</CardTitle>
      </div>
    </CardHeader>
    <CardContent>
      <CardDescription class="text-foreground text-xs leading-relaxed font-light">{{
        subtype.description
      }}</CardDescription>
    </CardContent>
  </Card>
</template>
