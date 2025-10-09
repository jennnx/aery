import type { Metadata, Viewport } from 'next';
import { Inter, Roboto_Mono } from 'next/font/google';
import { PostHogProvider } from '@/components/PostHogProvider';
import { ThemeProvider } from '@/components/theme-provider';
import { siteConfig } from '@/lib/site';
import './globals.css';

const interSans = Inter({
  variable: '--font-inter-sans',
  subsets: ['latin'],
});

const robotoMono = Roboto_Mono({
  variable: '--font-roboto-mono',
  subsets: ['latin'],
});

export const viewport: Viewport = {
  themeColor: 'black',
};

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: {
    default: siteConfig.name,
    template: `%s - ${siteConfig.name}`,
  },
  description: siteConfig.description,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning={true}>
      <body
        className={`${interSans.variable} ${robotoMono.variable} bg-background font-sans antialiased`}
      >
        <PostHogProvider>
          <ThemeProvider
            attribute="class"
            defaultTheme="system"
            enableSystem={true}
            disableTransitionOnChange={true}
          >
            <div className="relative mx-auto max-w-7xl border-x">
              <div className="border-border absolute top-0 left-6 z-10 block h-full w-px border-l" />
              <div className="border-border absolute top-0 right-6 z-10 block h-full w-px border-r" />
              {children}
            </div>
          </ThemeProvider>
        </PostHogProvider>
      </body>
    </html>
  );
}
