export const metadata = { title: 'Integrations' };

export default function IntegrationsPage() {
  return (
    <main className="flex w-full flex-col items-center">
      <section className="bg-secondary/40 w-full py-20">
        <div className="mx-auto max-w-4xl px-6 text-center">
          <h1 className="text-primary mb-4 text-4xl font-semibold tracking-tight md:text-5xl">
            Integrations
          </h1>
          <p className="text-muted-foreground text-lg">
            Sync scored leads and outcomes to the tools you already use.
          </p>
        </div>
      </section>
      <section className="w-full py-16">
        <div className="prose prose-neutral dark:prose-invert mx-auto max-w-4xl px-6">
          <h2>Available today</h2>
          <ul>
            <li>
              <strong>HubSpot</strong>: contacts, deals, field mapping
            </li>
            <li>
              <strong>Salesforce</strong>: leads, contacts, custom objects
            </li>
            <li>
              <strong>CSV Export</strong>: ad-hoc or scheduled
            </li>
          </ul>
          <h2>Coming soon</h2>
          <ul>
            <li>Pipedrive</li>
            <li>Webhooks</li>
            <li>Slack Alerts</li>
          </ul>
          <p>
            Need something specific? Email <strong>support@tryaery.com</strong>.
          </p>
        </div>
      </section>
    </main>
  );
}
