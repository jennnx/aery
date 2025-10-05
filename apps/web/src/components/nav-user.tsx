import { useAuth } from '@workos-inc/authkit-react';
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from '@aery/ui/components/avatar';
import {
  SidebarMenu,
  SidebarMenuItem,
  useSidebar,
} from '@aery/ui/components/sidebar';
import { useAuthState } from '../hooks/use-auth-state';
import { UserMenu } from './user-menu';

export function NavUser() {
  useSidebar();
  const { user } = useAuth();
  const { planTier } = useAuthState();

  const name =
    [user?.firstName, user?.lastName].filter(Boolean).join(' ') ||
    user?.email ||
    'User';
  const avatar = user?.profilePictureUrl ?? '';
  const initials = (user?.firstName?.[0] ?? '') + (user?.lastName?.[0] ?? '');

  const planDisplay = planTier
    ? `${planTier.charAt(0).toUpperCase()}${planTier.slice(1)} Plan`
    : 'Free Plan';

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <UserMenu
          triggerClassName="peer/menu-button hover:bg-sidebar-accent hover:text-sidebar-accent-foreground flex h-12 w-full items-center gap-2 rounded-md p-2 text-left text-sm outline-hidden"
          trigger={
            <>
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
            </>
          }
        />
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
