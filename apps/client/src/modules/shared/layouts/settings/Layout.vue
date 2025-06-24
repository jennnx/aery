<script setup lang="ts">
import Heading from '@core/components/common/Heading.vue'
import { Button } from '@ui/button'
import { Separator } from '@ui/separator'
import { type NavItem } from '@core/types/components/navigation'
import { RouterLink, useRoute } from 'vue-router'

const sidebarNavItems: NavItem[] = [
  {
    title: 'Profile',
    href: '/settings/profile',
  },
  {
    title: 'Appearance',
    href: '/settings/appearance',
  },
]

const route = useRoute()
const currentPath = route.path
</script>

<template>
  <div class="px-4 py-6">
    <Heading title="Settings" description="Manage your profile and account settings" />

    <div class="flex flex-col space-y-8 md:space-y-0 lg:flex-row lg:space-y-0 lg:space-x-12">
      <aside class="w-full max-w-xl lg:w-48">
        <nav class="flex flex-col space-y-1 space-x-0">
          <Button
            v-for="item in sidebarNavItems"
            :key="item.href"
            variant="ghost"
            :class="['w-full justify-start', { 'bg-muted': currentPath === item.href }]"
            as-child
          >
            <RouterLink :to="item.href">
              {{ item.title }}
            </RouterLink>
          </Button>
        </nav>
      </aside>

      <Separator class="my-6 md:hidden" />

      <div class="flex-1 md:max-w-2xl">
        <section class="max-w-xl space-y-12">
          <slot />
        </section>
      </div>
    </div>
  </div>
</template>
