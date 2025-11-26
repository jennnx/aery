import { SidebarProvider, SidebarTrigger } from '@aery/ui/components/sidebar';
import { Tooltip, TooltipContent, TooltipTrigger } from '@aery/ui/components/tooltip';
import { Outlet } from 'react-router';
import AppBreadcrumb from '@/components/app-breadcrumb';
import { AppSidebar } from '@/components/app-sidebar';
import { getOS } from '@/lib/get-operating-system';
import { BusinessProfileSelector } from './common/business-profile-selector';

function AppHeader() {
  return (
    <header className="relative z-10 flex h-14 shrink-0 items-center transition-[height] duration-200 ease-out group-has-data-[collapsible=icon]/sidebar-wrapper:h-12">
      {/* Subtle bottom fade instead of hard border */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-border/40 to-transparent" />

      <div className="flex h-full w-full items-center justify-between px-4 md:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <Tooltip>
            <TooltipTrigger asChild={true}>
              <SidebarTrigger className="-ml-1 size-8 rounded-md text-muted-foreground/70 transition-colors duration-150 hover:bg-muted/60 hover:text-foreground" />
            </TooltipTrigger>
            <TooltipContent side="bottom" sideOffset={8}>
              <span className="text-xs">{getOS() === 'macOS' ? '⌘' : 'Ctrl'} + B</span>
            </TooltipContent>
          </Tooltip>
          <AppBreadcrumb />
        </div>
        <BusinessProfileSelector />
      </div>
    </header>
  );
}

function LayoutShell() {
  return (
    <div className="flex h-screen w-full flex-col">
      <AppHeader />
      <main className="flex-1 overflow-y-auto">
        <div className="h-full w-full">
          <Outlet />
        </div>
      </main>
    </div>
  );
}

export default function AppLayout() {
  return (
    <SidebarProvider>
      <AppSidebar />
      <LayoutShell />
    </SidebarProvider>
  );
}
