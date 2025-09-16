export function UniversalMainPadding({
  children,
}: {
  children: React.ReactNode;
}) {
  return <div className="px-2 md:px-4 lg:px-6 xl:px-8">{children}</div>;
}
