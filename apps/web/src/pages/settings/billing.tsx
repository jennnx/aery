export default function SettingsBillingPage() {
  return (
    <div>
      <h2 className="text-lg font-medium">Billing</h2>
      <p className="text-muted-foreground mt-1 text-sm">
        Unified billing & subscription placeholder.
      </p>
      <div className="mt-4">
        <button className="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground shadow hover:bg-primary/90 h-9 px-4 py-2">
          Manage subscription
        </button>
      </div>
    </div>
  );
}

