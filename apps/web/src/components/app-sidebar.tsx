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
import { Sparkles } from 'lucide-react';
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
              className="data-[slot=sidebar-menu-button]:!p-1.5"
            >
              <a href="#">
                <Sparkles className="!size-5" />
                <span className="text-base font-semibold">Aery</span>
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
