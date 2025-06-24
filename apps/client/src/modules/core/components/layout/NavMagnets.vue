<script setup lang="ts">
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from '@ui/sidebar'
import { RouterLink, useRoute } from 'vue-router'
import { PenLine } from 'lucide-vue-next'

const items = [
  {
    title: 'Quizzes',
    href: '/quizzes',
    icon: PenLine,
  },
] as const

const route = useRoute()
</script>

<template>
  <SidebarGroup class="px-2 py-0">
    <SidebarGroupLabel>Quizzes</SidebarGroupLabel>
    <SidebarMenu>
      <SidebarMenuItem v-for="item in items" :key="item.title">
        <SidebarMenuButton as-child :is-active="item.href === route.path" :tooltip="item.title">
          <RouterLink :to="item.href">
            <component :is="item.icon" />
            <span>{{ item.title }}</span>
          </RouterLink>
        </SidebarMenuButton>
      </SidebarMenuItem>
    </SidebarMenu>
  </SidebarGroup>
</template>
