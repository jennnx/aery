<script setup lang="ts">
import { Sidebar, SidebarContent, SidebarFooter } from '@ui/sidebar'
import NavFooter from './NavFooter.vue'
import NavHome from './NavHome.vue'
import NavMagnets from './NavMagnets.vue'
import NavUser from '@auth/components/NavUser.vue'
import AppSidebarMenuHeader from './AppSidebarMenuHeader.vue'
import { type NavItem } from '@core/types/components/navigation'
import { HelpCircle, MessageSquare } from 'lucide-vue-next'

const footerNavItems: NavItem[] = [
  {
    title: 'Help & Support',
    href: 'https://help.example.com',
    icon: HelpCircle,
  },
  {
    title: 'Give Feedback',
    href: 'https://feedback.example.com',
    icon: MessageSquare,
  },
]
</script>

<template>
  <Sidebar collapsible="icon" variant="inset">
    <AppSidebarMenuHeader />

    <SidebarContent>
      <NavHome />
      <NavMagnets />
    </SidebarContent>

    <SidebarFooter>
      <NavFooter :items="footerNavItems" />
      <NavUser />
    </SidebarFooter>
  </Sidebar>
</template>
