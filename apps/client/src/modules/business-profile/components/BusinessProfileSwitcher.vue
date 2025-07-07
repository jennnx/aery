<script setup lang="ts">
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@ui/dropdown-menu'
import { SidebarMenuButton } from '@ui/sidebar'
import { cn } from '@core/lib/utils'
import { ArrowLeftRight, Check, ChevronsUpDown } from 'lucide-vue-next'
import { computed } from 'vue'
import TextLink from '@core/components/common/TextLink.vue'
import { useAuth } from '@auth/stores/auth.store'
import { storeToRefs } from 'pinia'

const auth = useAuth()
const { businessProfiles, activeBusinessProfileId: activeBusinessId } = storeToRefs(auth)

const selectedOrg = computed(() => {
  return (
    businessProfiles.value.find((bp) => bp.id === activeBusinessId.value) ??
    businessProfiles.value[0]
  )
})

const switchToProfile = async (profileId: string) => {
  if (profileId === activeBusinessId.value) return
  await auth.setActiveBusinessProfile(profileId)
}
</script>

<template>
  <DropdownMenu v-if="businessProfiles.length >= 1">
    <DropdownMenuTrigger as-child>
      <SidebarMenuButton
        size="sm"
        :class="cn('hover:bg-sidebar-accent/50 h-full w-full min-w-0 cursor-pointer')"
        tooltip="Switch Profiles"
      >
        <span class="w-full min-w-0 truncate text-sm">{{ selectedOrg.name }}</span>
        <ChevronsUpDown
          class="text-muted-foreground h-4 w-4 flex-shrink-0 group-data-[collapsible=icon]:hidden"
        />
        <ArrowLeftRight class="h-4 w-4 hidden group-data-[collapsible=icon]:block" />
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
