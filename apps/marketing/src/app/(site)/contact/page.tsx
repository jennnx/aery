export const metadata = { title: 'Contact' };

export default function ContactPage() {
  return (
    <main className="flex w-full flex-col items-center">
      <section className="w-full bg-secondary/40 py-20">
        <div className="mx-auto max-w-4xl px-6 text-center">
          <h1 className="text-primary mb-4 text-4xl font-semibold tracking-tight md:text-5xl">
            Contact
          </h1>
          <p className="text-muted-foreground text-lg">
            Say hello at <strong>hello@tryaery.com</strong> or ask support at
            <strong> support@tryaery.com</strong>.
          </p>
        </div>
      </section>
      <section className="w-full py-16">
        <div className="prose prose-neutral mx-auto max-w-4xl px-6 dark:prose-invert">
          <h2>Response time</h2>
          <p>We typically respond within one business day.</p>
          <h2>Press & partnerships</h2>
          <p>
            For media or partnership inquiries, email
            <strong> hello@tryaery.com</strong> with the subject line “Press” or
            “Partnerships”.
          </p>
        </div>
      </section>
    </main>
  );
}

