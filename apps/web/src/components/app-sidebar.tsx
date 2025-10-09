'use client';

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from '@aery/ui/components/sidebar.tsx';
import type * as React from 'react';
import { Link } from 'react-router';
import { NavBottom } from '@/components/nav-bottom';
import { NavMain, NewQuizButton } from '@/components/nav-main';
import { NavUser } from '@/components/nav-user';

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  return (
    <Sidebar collapsible="offcanvas" {...props}>
      <SidebarHeader className="px-3">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              asChild={true}
              className="my-2 !bg-transparent data-[slot=sidebar-menu-button]:!py-4"
            >
              <Link to="/" aria-label="Go to home">
                <picture>
                  <source srcSet="/aery_logo_full.webp" type="image/webp" />
                  <img
                    src="/aery_logo_full.png"
                    alt="Aery"
                    className="h-20 w-auto"
                    decoding="async"
                    fetchPriority="high"
                    draggable="false"
                  />
                </picture>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
        <NewQuizButton />
      </SidebarHeader>
      <SidebarContent className="px-1">
        <NavMain />
        <div className="mt-auto">
          <NavBottom />
        </div>
      </SidebarContent>
      <SidebarFooter>
        <NavUser />
      </SidebarFooter>
    </Sidebar>
  );
}
