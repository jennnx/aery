import { SimpleNavbar } from '@/components/sections/simple-navbar';

export default function SiteGroupLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <SimpleNavbar />
      {children}
    </>
  );
}

