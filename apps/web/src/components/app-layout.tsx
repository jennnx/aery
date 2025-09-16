import * as React from 'react';
import { Outlet } from 'react-router';
import { SidebarProvider, SidebarTrigger } from '@aery/ui/components/sidebar';
import { AppSidebar } from '@/components/app-sidebar';
import { UniversalMainPadding } from './common/universal-main-padding';
import { Separator } from '@aery/ui/components/separator';
import {
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@aery/ui/components/breadcrumb';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@aery/ui/components/tooltip';
import { getOS } from '@/lib/get-operating-system';

function AppHeader() {
  return (
    <header className="flex h-16 shrink-0 items-center gap-2 transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12">
      <UniversalMainPadding>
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
          <Breadcrumb>
            <BreadcrumbList>
              <BreadcrumbItem className="hidden md:block">
                <BreadcrumbLink href="#">
                  Building Your Application
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator className="hidden md:block" />
              <BreadcrumbItem>
                <BreadcrumbPage>Data Fetching</BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
        </div>
      </UniversalMainPadding>
    </header>
  );
}

function LayoutShell() {
  return (
    <div className="min-h-screen w-full">
      <AppHeader />
      <main>
        <UniversalMainPadding>
          <Outlet />
        </UniversalMainPadding>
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
