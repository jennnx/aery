<script setup lang="ts">
import UserInfo from '@/modules/settings/components/UserInfo.vue'
import {
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from '@ui/dropdown-menu'
import type { User } from '@auth/types/auth.types'
import { RouterLink } from 'vue-router'
import { LogOut, Settings } from 'lucide-vue-next'
import { useAuth } from '@auth/stores/auth.store'

interface Props {
  user: User
}

const auth = useAuth()

const handleLogout = async () => {
  await auth.logOut()
}

defineProps<Props>()
</script>

<template>
  <DropdownMenuLabel class="p-0 font-normal">
    <div class="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
      <UserInfo :user="user" :show-email="true" />
    </div>
  </DropdownMenuLabel>
  <DropdownMenuSeparator />
  <DropdownMenuGroup>
    <DropdownMenuItem :as-child="true">
      <RouterLink class="block w-full" to="/settings/profile" as="button">
        <Settings class="mr-2 h-4 w-4" />
        Settings
      </RouterLink>
    </DropdownMenuItem>
  </DropdownMenuGroup>
  <DropdownMenuSeparator />
  <DropdownMenuItem as="button" class="w-full" @click="handleLogout">
    <LogOut class="mr-2 h-4 w-4" />
    Log out
  </DropdownMenuItem>
</template>
