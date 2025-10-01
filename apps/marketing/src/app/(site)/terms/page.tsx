export const metadata = { title: 'Terms' };

export default function TermsPage() {
  return (
    <main className="flex w-full flex-col items-center">
      <section className="w-full bg-secondary/40 py-20">
        <div className="mx-auto max-w-4xl px-6 text-center">
          <h1 className="text-primary mb-4 text-4xl font-semibold tracking-tight md:text-5xl">
            Terms of Service
          </h1>
          <p className="text-muted-foreground text-lg">
            The terms that govern your access to and use of Aery.
          </p>
        </div>
      </section>
      <section className="w-full py-16">
        <div className="prose prose-neutral mx-auto max-w-4xl px-6 dark:prose-invert">
          <h2>1. Agreement</h2>
          <p>
            By using Aery, you agree to these Terms of Service and our Privacy
            Policy. If you are using Aery on behalf of an organization, you
            represent that you have authority to bind the organization.
          </p>

          <h2>2. Access and use</h2>
          <ul>
            <li>Keep your account credentials confidential.</li>
            <li>Comply with applicable laws and third-party rights.</li>
            <li>Do not attempt to disrupt or misuse the Service.</li>
          </ul>

          <h2>3. Customer content</h2>
          <p>
            You own your content and are responsible for it. You grant Aery a
            limited license to process content solely to provide and improve the
            Service, and as otherwise permitted by law.
          </p>

          <h2>4. Acceptable use</h2>
          <ul>
            <li>No unlawful, harmful, or infringing content.</li>
            <li>No unauthorized data collection or sharing.</li>
            <li>No attempts to reverse engineer or circumvent security.</li>
          </ul>

          <h2>5. Availability and support</h2>
          <p>
            We strive for high availability but do not guarantee uninterrupted
            service. We may make changes, suspend, or discontinue features.
          </p>

          <h2>6. Subprocessors and integrations</h2>
          <p>
            We use vetted subprocessors to provide the Service. Integrations you
            enable (e.g., HubSpot, Salesforce) are governed by their own terms.
          </p>

          <h2>7. Fees</h2>
          <p>
            Paid plans bill in accordance with the order form or plan page. Fees
            are non-refundable unless required by law or stated otherwise.
          </p>

          <h2>8. Confidentiality</h2>
          <p>
            Each party may receive confidential information from the other.
            Neither party will disclose it except to employees, contractors, or
            subprocessors with a need to know and subject to obligations of
            confidentiality.
          </p>

          <h2>9. Intellectual property</h2>
          <p>
            Aery retains all rights in and to the Service and underlying IP.
            No rights are granted except as expressly set forth in these terms.
          </p>

          <h2>10. Disclaimers</h2>
          <p>
            The Service is provided “as is” without warranties of any kind.
            To the extent permitted by law, we disclaim all implied warranties,
            including merchantability, fitness for a particular purpose, and
            non-infringement.
          </p>

          <h2>11. Limitation of liability</h2>
          <p>
            To the extent permitted by law, Aery and its affiliates will not be
            liable for indirect, incidental, special, consequential, or punitive
            damages, or any loss of profits, revenues, or data.
          </p>

          <h2>12. Term and termination</h2>
          <p>
            Either party may terminate for material breach if not cured within a
            reasonable period after notice. Upon termination, your access ends
            and certain sections will survive.
          </p>

          <h2>13. Governing law</h2>
          <p>
            These terms are governed by the laws of the jurisdiction disclosed
            in your order form or, if none, the state of Delaware, USA.
          </p>

          <h2>14. Changes</h2>
          <p>
            We may update these terms as the product evolves. We will post the
            latest version on this page with an updated effective date.
          </p>

          <h2>15. Contact</h2>
          <p>
            For questions about these terms, email
            <strong> support@tryaery.com</strong>.
          </p>
        </div>
      </section>
    </main>
  );
}

