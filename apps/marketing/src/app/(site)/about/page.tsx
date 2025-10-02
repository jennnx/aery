export const metadata = { title: 'About' };

export default function AboutPage() {
  return (
    <main className="flex w-full flex-col items-center">
      <section className="bg-secondary/40 w-full py-20">
        <div className="mx-auto max-w-4xl px-6 text-center">
          <h1 className="text-primary mb-4 text-4xl font-semibold tracking-tight md:text-5xl">
            About Aery
          </h1>
          <p className="text-muted-foreground text-lg">
            We help teams launch AI-personalized quizzes that convert more and
            qualify better—without weeks of copy or design.
          </p>
        </div>
      </section>
      <section className="w-full py-16">
        <div className="prose prose-neutral dark:prose-invert mx-auto max-w-4xl px-6">
          <h2>Our mission</h2>
          <p>
            Aery exists to make modern lead generation faster and higher signal.
            Buyers expect relevance and interactivity. Marketers need speed and
            data quality. We bridge both with an AI-assisted assessment that
            captures intent and context.
          </p>
          <h2>What we believe</h2>
          <ul>
            <li>Zero-party data beats guesswork.</li>
            <li>Great UX should be the default, not a project.</li>
            <li>Sales deserves context, not just a form fill.</li>
          </ul>
          <h2>Get in touch</h2>
          <p>
            We love feedback and partnerships. Email{' '}
            <strong>hello@tryaery.com</strong>.
          </p>
        </div>
      </section>
    </main>
  );
}
