import SettingsSection from '@/components/settings/section';

export default function SettingsIntegrationPage() {
  return (
    <div className="grid gap-8">
      <SettingsSection
        title="Integration"
        description="CRM sync setup placeholder."
      >
        <div className="text-muted-foreground text-sm">
          Coming soon: configure HubSpot, Klaviyo, Mailchimp, and more.
        </div>
      </SettingsSection>
    </div>
  );
}
