import * as React from 'react';
import { useAuth } from '@workos-inc/authkit-react';
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from '@aery/ui/components/avatar';
import Menu from '@aery/ui/components/dropdown-menu';
import {
  SidebarMenu,
  SidebarMenuItem,
  useSidebar,
} from '@aery/ui/components/sidebar';
import { LogOut } from 'lucide-react';
import { useAuthState } from '../hooks/use-auth-state';

export function NavUser() {
  useSidebar();
  const { user, signOut } = useAuth();
  const { planTier } = useAuthState();

  const name =
    [user?.firstName, user?.lastName].filter(Boolean).join(' ') ||
    user?.email ||
    'User';
  const email = user?.email ?? '';
  const avatar = user?.profilePictureUrl ?? '';
  const initials = (user?.firstName?.[0] ?? '') + (user?.lastName?.[0] ?? '');

  const planDisplay = planTier
    ? `${planTier.charAt(0).toUpperCase()}${planTier.slice(1)} Plan`
    : 'Free Plan';

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <Menu.Root>
          <Menu.Trigger className="peer/menu-button hover:bg-sidebar-accent hover:text-sidebar-accent-foreground flex h-12 w-full items-center gap-2 rounded-md p-2 text-left text-sm outline-hidden">
            <Avatar className="h-8 w-8 rounded-lg">
              <AvatarImage src={avatar} alt={name} />
              <AvatarFallback className="rounded-lg">
                {initials || 'U'}
              </AvatarFallback>
            </Avatar>
            <div className="grid flex-1 text-left text-sm leading-tight">
              <span className="truncate font-medium">{name}</span>
              <span className="text-muted-foreground truncate text-xs">
                {planDisplay}
              </span>
            </div>
          </Menu.Trigger>
          <Menu.Portal>
            <Menu.Positioner className="z-50">
              <Menu.Popup className="min-w-56">
                <Menu.Item disabled className="cursor-default opacity-100">
                  <div className="flex items-center gap-2 p-1.5 text-left text-sm">
                    <Avatar className="h-8 w-8 rounded-lg">
                      <AvatarImage src={avatar} alt={name} />
                      <AvatarFallback className="rounded-lg">
                        {initials || 'U'}
                      </AvatarFallback>
                    </Avatar>
                    <div className="grid flex-1 text-left text-sm leading-tight">
                      <span className="truncate font-medium">{name}</span>
                      <span className="text-muted-foreground truncate text-xs">
                        {email}
                      </span>
                      <span className="text-muted-foreground truncate text-xs">
                        {planDisplay}
                      </span>
                    </div>
                  </div>
                </Menu.Item>
                <Menu.Separator />
                <Menu.Item onClick={() => signOut()} className="gap-2">
                  <LogOut />
                  Log out
                </Menu.Item>
              </Menu.Popup>
            </Menu.Positioner>
          </Menu.Portal>
        </Menu.Root>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
