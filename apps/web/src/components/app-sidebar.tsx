'use client';

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from '@aery/ui/components/sidebar';
import type * as React from 'react';
import { Link } from 'react-router';
import { NavBottom } from '@/components/nav-bottom';
import { NavMain, NewQuizButton } from '@/components/nav-main';
import { NavUser } from '@/components/nav-user';

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  return (
    <Sidebar collapsible="offcanvas" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              asChild={true}
              className="mt-4 mb-3 !bg-transparent hover:!bg-transparent data-[slot=sidebar-menu-button]:!h-auto data-[slot=sidebar-menu-button]:!py-1"
            >
              <Link to="/" aria-label="Go to home">
                <picture>
                  <source srcSet="/aery_logo_horizontal.webp" type="image/webp" />
                  <img
                    src="/aery_logo_horizontal.webp"
                    alt="Aery"
                    className="h-7 w-auto"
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
      <SidebarContent>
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
