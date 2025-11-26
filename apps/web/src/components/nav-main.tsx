import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from '@aery/ui/components/sidebar';
import type { LucideIcon } from 'lucide-react';
import { Briefcase, Home, ListChecks, Plus, Users } from 'lucide-react';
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
    <SidebarGroup className="pt-4">
      <SidebarGroupContent>
        <SidebarMenu className="gap-0.5">
          {items.map(item => {
            const isRoot = item.to === '/';
            const isActive = isRoot
              ? location.pathname === '/'
              : location.pathname.startsWith(item.to);
            return (
              <SidebarMenuItem key={item.title}>
                <SidebarMenuButton asChild={true} tooltip={item.title} isActive={isActive}>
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
          asChild={true}
          tooltip="New Quiz"
          className="border border-primary/20 bg-primary/5 text-primary hover:bg-primary hover:text-primary-foreground hover:border-primary active:bg-primary/90 active:text-primary-foreground transition-all duration-200 [&>svg]:opacity-100"
        >
          <NavLink to="/quizzes/new">
            <Plus className="size-4" />
            <span className="text-[16px] font-medium">New Quiz</span>
          </NavLink>
        </SidebarMenuButton>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
