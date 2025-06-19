<script setup lang="ts">
import {
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from '@ui/sidebar'
import { RouterLink } from 'vue-router'
import { ArrowLeftRight, CirclePlus } from 'lucide-vue-next'
import AppLogoIcon from './AppLogoIcon.vue'
import BusinessProfileSwitcher from '@/modules/business-profile/components/BusinessProfileSwitcher.vue'
</script>

<template>
  <SidebarHeader>
    <SidebarMenu class="flex flex-col gap-4 group-data-[collapsible=icon]:gap-2">
      <!-- Expanded state: horizontal layout -->
      <div
        class="flex w-full min-w-0 flex-row items-center gap-1 group-data-[collapsible=icon]:flex-col group-data-[collapsible=icon]:gap-0"
      >
        <SidebarMenuItem class="flex-shrink-0">
          <div class="flex items-center gap-2">
            <RouterLink to="/dashboard" class="flex-shrink-0">
              <div
                class="bg-sidebar text-sidebar-primary-foreground flex aspect-square size-8 items-center justify-center rounded-md"
              >
                <AppLogoIcon class="size-5" />
              </div>
            </RouterLink>
          </div>
        </SidebarMenuItem>
        <!-- Business Profile Switcher: Full-width / icon -->
        <SidebarMenuItem
          class="flex h-full min-w-0 flex-1 items-center group-data-[collapsible=icon]:hidden"
        >
          <BusinessProfileSwitcher />
        </SidebarMenuItem>
        <SidebarMenuItem class="hidden group-data-[collapsible=icon]:flex">
          <SidebarMenuButton tooltip="Switch Profiles">
            <ArrowLeftRight class="h-4 w-4" />
          </SidebarMenuButton>
        </SidebarMenuItem>
      </div>

      <SidebarMenuItem>
        <SidebarMenuButton variant="primary" as-child tooltip="New Lead Magnet">
          <RouterLink to="/lead-magnets/create" class="flex items-center gap-2">
            <CirclePlus class="w-8" />
            <span>New Lead Magnet</span>
          </RouterLink>
        </SidebarMenuButton>
      </SidebarMenuItem>
    </SidebarMenu>
  </SidebarHeader>
</template>
