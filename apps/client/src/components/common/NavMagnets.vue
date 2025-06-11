<script setup lang="ts">
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from '@/components/ui/sidebar'
import { RouterLink, useRoute } from 'vue-router'
import { ImageDown, PenLine, Wrench } from 'lucide-vue-next'

const items = [
  {
    title: 'Quizzes',
    href: '/lead-magnets/create',
    icon: PenLine,
  },
  {
    title: 'Downloadables',
    href: '/lead-magnets/create',
    icon: ImageDown,
  },
  {
    title: 'Tools & Widgets',
    href: '/lead-magnets/create',
    icon: Wrench,
  },
] as const

const route = useRoute()
</script>

<template>
  <SidebarGroup class="px-2 py-0">
    <SidebarGroupLabel>Lead Magnets</SidebarGroupLabel>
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
