<script setup lang="ts">
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { SidebarMenuButton } from '@/components/ui/sidebar'
import { cn } from '@/lib/utils'
import { Check, ChevronsUpDown } from 'lucide-vue-next'
import { computed, ref } from 'vue'
import TextLink from '../core/TextLink.vue'
import { RouterLink } from 'vue-router'

// Dummy business profiles data
const businessProfiles = [
  { id: 1, name: 'TechCorp Solutions', category: 'Technology' },
  { id: 2, name: 'Digital Marketing Co', category: 'Marketing' },
  { id: 3, name: 'StartupHub Inc', category: 'Business Services' },
]

const activeBusinessId = ref(1)
const selectedOrg = computed(
  () => businessProfiles.find((bp) => bp.id === activeBusinessId.value) ?? businessProfiles[0],
)

const switchToProfile = (profileId: number) => {
  if (profileId === activeBusinessId.value) return // Don't switch to the same profile
  activeBusinessId.value = profileId
  console.log(`Switched to business profile: ${profileId}`)
}
</script>

<template>
  <DropdownMenu v-if="businessProfiles.length >= 1">
    <DropdownMenuTrigger as-child>
      <SidebarMenuButton
        size="sm"
        :class="
          cn(
            'hover:bg-sidebar-accent/50 h-full w-full min-w-0 cursor-pointer group-data-[collapsible=icon]:hidden',
          )
        "
      >
        <span class="w-full min-w-0 truncate text-sm">{{ selectedOrg.name }}</span>
        <ChevronsUpDown class="text-muted-foreground h-4 w-4 flex-shrink-0" />
      </SidebarMenuButton>
    </DropdownMenuTrigger>
    <DropdownMenuContent class="w-56" align="start">
      <DropdownMenuLabel
        class="flex items-center justify-between px-2 py-1.5 text-xs font-semibold"
      >
        <span>Business Profiles</span>
        <TextLink to="/business-profile" variant="primary" :tabindex="-1" @click.stop>
          Edit
        </TextLink>
      </DropdownMenuLabel>
      <DropdownMenuSeparator />
      <DropdownMenuItem
        v-for="org in businessProfiles"
        :key="org.id"
        class="cursor-pointer text-xs font-medium"
        @click="switchToProfile(org.id)"
      >
        <Check
          :class="
            cn('mr-1 h-4 w-4 stroke-3', selectedOrg.id === org.id ? 'opacity-100' : 'opacity-0')
          "
        />
        <span>{{ org.name }}</span>
      </DropdownMenuItem>
    </DropdownMenuContent>
  </DropdownMenu>
</template>
