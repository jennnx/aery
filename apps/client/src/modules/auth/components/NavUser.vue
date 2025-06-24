<script setup lang="ts">
import UserInfo from '@/modules/settings/components/UserInfo.vue'
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '@ui/dropdown-menu'
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar } from '@ui/sidebar'
import { type User } from '@auth/types/auth.types'
import { ChevronsUpDown } from 'lucide-vue-next'
import UserMenuContent from './UserMenuContent.vue'

// Use our dummy user data
const user: User = {
  id: '2',
  email: 'john@example.com',
  firstName: 'John',
  lastName: 'Doe',
  profilePictureUrl: 'https://via.placeholder.com/150',
  workosId: '123',
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
}

const { isMobile, state } = useSidebar()
</script>

<template>
  <SidebarMenu>
    <SidebarMenuItem>
      <DropdownMenu>
        <DropdownMenuTrigger as-child>
          <SidebarMenuButton
            size="lg"
            class="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
          >
            <UserInfo :user="user" />
            <ChevronsUpDown class="ml-auto size-4" />
          </SidebarMenuButton>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          class="w-(--reka-dropdown-menu-trigger-width) min-w-56 rounded-lg"
          :side="isMobile ? 'bottom' : state === 'collapsed' ? 'left' : 'bottom'"
          align="end"
          :side-offset="4"
        >
          <UserMenuContent :user="user" />
        </DropdownMenuContent>
      </DropdownMenu>
    </SidebarMenuItem>
  </SidebarMenu>
</template>
