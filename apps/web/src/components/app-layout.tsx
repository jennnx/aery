import { Separator } from '@aery/ui/components/separator';
import { SidebarProvider, SidebarTrigger } from '@aery/ui/components/sidebar';
import { Tooltip, TooltipContent, TooltipTrigger } from '@aery/ui/components/tooltip';
import { Outlet } from 'react-router';
import AppBreadcrumb from '@/components/app-breadcrumb';
import { AppSidebar } from '@/components/app-sidebar';
import { getOS } from '@/lib/get-operating-system';
import { BusinessProfileSelector } from './common/business-profile-selector';
import { UniversalMainPadding } from './common/universal-main-padding';

function AppHeader() {
  return (
    <header className="bg-background flex h-14 shrink-0 items-center gap-2 border-b border-border/50 transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12">
      <UniversalMainPadding className="py-0">
        <div className="flex h-full items-center justify-between">
          <div className="flex items-center gap-2">
            <Tooltip>
              <TooltipTrigger asChild={true}>
                <SidebarTrigger className="-ml-1 text-muted-foreground hover:text-foreground" />
              </TooltipTrigger>
              <TooltipContent>
                <span>{getOS() === 'macOS' ? '⌘' : 'Ctrl'} + B</span>
              </TooltipContent>
            </Tooltip>
            <Separator
              orientation="vertical"
              className="mx-2 data-[orientation=vertical]:h-4 bg-border/60"
            />
            <AppBreadcrumb />
          </div>
          <BusinessProfileSelector />
        </div>
      </UniversalMainPadding>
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
