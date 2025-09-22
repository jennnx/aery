'use client';

import * as React from 'react';

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from '@aery/ui/components/sidebar';
import { NavMain, NewQuizButton } from '@/components/nav-main';
import { NavBottom } from '@/components/nav-bottom';
import { NavUser } from '@/components/nav-user';

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  return (
    <Sidebar collapsible="offcanvas" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              asChild
              className="my-2 !bg-transparent data-[slot=sidebar-menu-button]:!py-4"
            >
              <a href="#">
                <img
                  src="/aery_logo_full.webp"
                  alt="Aery"
                  className="h-20 w-auto"
                />
              </a>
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
