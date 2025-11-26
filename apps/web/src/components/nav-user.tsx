import { Avatar, AvatarFallback, AvatarImage } from '@aery/ui/components/avatar';
import { SidebarMenu, SidebarMenuItem, useSidebar } from '@aery/ui/components/sidebar';
import { useAuth } from '@workos-inc/authkit-react';
import { useAppAuth } from '../hooks/use-app-auth';
import { UserMenu } from './user-menu';

export function NavUser() {
  useSidebar();
  const { user } = useAuth();
  const { planTier } = useAppAuth();

  const name = [user?.firstName, user?.lastName].filter(Boolean).join(' ') || user?.email || 'User';
  const avatar = user?.profilePictureUrl ?? '';
  const initials = (user?.firstName?.[0] ?? '') + (user?.lastName?.[0] ?? '');

  const planDisplay = planTier
    ? `${planTier.charAt(0).toUpperCase()}${planTier.slice(1)} Plan`
    : 'Free Plan';

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <UserMenu
          triggerClassName="peer/menu-button hover:bg-sidebar-accent/70 transition-colors duration-150 flex h-11 w-full items-center gap-2.5 rounded-lg p-2 px-2.5 text-left text-sm outline-hidden"
          trigger={
            <>
              <Avatar className="h-8 w-8 rounded-lg">
                <AvatarImage src={avatar} alt={name} />
                <AvatarFallback className="rounded-lg">{initials || 'U'}</AvatarFallback>
              </Avatar>
              <div className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-medium">{name}</span>
                <span className="text-muted-foreground truncate text-xs">{planDisplay}</span>
              </div>
            </>
          }
        />
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
