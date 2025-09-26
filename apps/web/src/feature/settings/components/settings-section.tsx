import type { ReactNode } from 'react';

type SettingsSectionProps = {
  title: string;
  description?: ReactNode;
  children: ReactNode;
  className?: string;
};

export default function SettingsSection({
  title,
  description,
  children,
  className,
}: SettingsSectionProps) {
  return (
    <section className={className}>
      <div className="grid gap-2 md:grid-cols-[460px_1fr] md:items-start md:gap-8">
        <div>
          <h2 className="text-lg font-medium">{title}</h2>
          {description ? (
            <p className="text-muted-foreground mt-1 text-sm">{description}</p>
          ) : null}
        </div>
        <div className="mt-2 md:mt-0">{children}</div>
      </div>
    </section>
  );
}
