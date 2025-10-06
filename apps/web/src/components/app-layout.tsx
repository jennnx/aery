import * as React from 'react';
import { Outlet } from 'react-router';
import { SidebarProvider, SidebarTrigger } from '@aery/ui/components/sidebar';
import { AppSidebar } from '@/components/app-sidebar';
import { UniversalMainPadding } from './common/universal-main-padding';
import { Separator } from '@aery/ui/components/separator';
import AppBreadcrumb from '@/components/app-breadcrumb';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@aery/ui/components/tooltip';
import { getOS } from '@/lib/get-operating-system';
import { BusinessProfileSelector } from './common/business-profile-selector';

function AppHeader() {
  return (
    <header className="bg-background/95 border-foreground/10 flex h-16 shrink-0 items-center gap-2 border-b transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12">
      <UniversalMainPadding>
        <div className="flex h-full items-center justify-between">
          <div className="flex items-center gap-2">
            <Tooltip>
              <TooltipTrigger asChild>
                <SidebarTrigger className="-ml-1" />
              </TooltipTrigger>
              <TooltipContent>
                <span>{getOS() === 'macOS' ? '⌘' : 'Ctrl'} + B</span>
              </TooltipContent>
            </Tooltip>
            <Separator
              orientation="vertical"
              className="mr-2 data-[orientation=vertical]:h-4"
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
