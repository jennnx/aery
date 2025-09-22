import { SectionHeader } from '@/components/section-header';
import { SocialProofTestimonials } from '@/components/testimonial-scroll';
import { siteConfig } from '@/lib/config';

export function TestimonialSection() {
  const { testimonials } = siteConfig;

  return (
    <section
      id="testimonials"
      className="flex w-full flex-col items-center justify-center"
    >
      <SectionHeader>
        <h2 className="text-center text-3xl font-medium tracking-tighter text-balance md:text-4xl">
          Teams prove it works
        </h2>
        <p className="text-muted-foreground text-center font-medium text-balance">
          Marketing and RevOps orgs replace static forms with Aery quizzes that
          qualify themselves.
        </p>
      </SectionHeader>
      <SocialProofTestimonials testimonials={testimonials} />
    </section>
  );
}
