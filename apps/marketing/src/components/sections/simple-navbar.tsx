'use client';

import Link from 'next/link';
import { ThemeToggle } from '@/components/theme-toggle';

export function SimpleNavbar() {
  return (
    <header className="sticky top-0 z-40 w-full border-b bg-background/80 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4">
        <Link href="/" className="flex items-center gap-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/aery_logo.svg" alt="Aery" className="h-6 w-auto" />
          <span className="text-primary text-sm font-semibold">Aery</span>
        </Link>
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="text-muted-foreground text-sm hover:text-primary"
          >
            Home
          </Link>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}

