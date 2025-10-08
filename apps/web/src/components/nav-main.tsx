import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from '@aery/ui/components/sidebar';
import type { LucideIcon } from 'lucide-react';
import { Briefcase, Home, ListChecks, Plus, Users } from 'lucide-react';
import * as React from 'react';
import { NavLink, useLocation } from 'react-router';

export type NavItem = {
  title: string;
  to: string;
  icon: LucideIcon;
};

type NavMainProps = {
  items?: ReadonlyArray<NavItem>;
};

// Default items if none provided
const DEFAULT_ITEMS: ReadonlyArray<NavItem> = [
  { title: 'Home', to: '/', icon: Home },
  { title: 'Profiles', to: '/profiles', icon: Briefcase },
  { title: 'Quizzes', to: '/quizzes', icon: ListChecks },
  { title: 'Leads', to: '/leads', icon: Users },
] as const;

export function NavMain({ items = DEFAULT_ITEMS }: NavMainProps) {
  const location = useLocation();
  return (
    <SidebarGroup>
      <SidebarGroupContent className="flex flex-col gap-2">
        {/* New Quiz quick action lives in the header per spec; leaving list clean */}
        <SidebarMenu>
          {items.map(item => {
            const isRoot = item.to === '/';
            const isActive = isRoot
              ? location.pathname === '/'
              : location.pathname.startsWith(item.to);
            return (
              <SidebarMenuItem key={item.title}>
                <SidebarMenuButton
                  asChild
                  tooltip={item.title}
                  isActive={isActive}
                >
                  <NavLink to={item.to}>
                    <item.icon />
                    <span>{item.title}</span>
                  </NavLink>
                </SidebarMenuButton>
              </SidebarMenuItem>
            );
          })}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  );
}

export function NewQuizButton() {
  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <SidebarMenuButton
          asChild
          tooltip="New Quiz"
          className="bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground active:bg-primary/90 active:text-primary-foreground duration-200 ease-linear"
        >
          <NavLink to="/quizzes/new">
            <Plus />
            <span>New Quiz</span>
          </NavLink>
        </SidebarMenuButton>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
