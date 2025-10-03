import { BentoSection } from '@/components/sections/bento-section';
import { CompanyShowcase } from '@/components/sections/company-showcase';
import { CTASection } from '@/components/sections/cta-section';
import { FAQSection } from '@/components/sections/faq-section';
import { FeatureSection } from '@/components/sections/feature-section';
import { FooterSection } from '@/components/sections/footer-section';
import { GrowthSection } from '@/components/sections/growth-section';
import { HeroSection } from '@/components/sections/hero-section';
import { LiveBuildHelperSection } from '@/components/sections/live-build-helper-section';
import { PricingSection } from '@/components/sections/pricing-section';
import { QuoteSection } from '@/components/sections/quote-section';
import { TestimonialSection } from '@/components/sections/testimonial-section';

export default function Home() {
  return (
    <main className="divide-border flex min-h-screen w-full flex-col items-center justify-center divide-y">
      <HeroSection />
      <CompanyShowcase />
      <BentoSection />
      <QuoteSection />
      <FeatureSection />
      <GrowthSection />
      <PricingSection />
      <LiveBuildHelperSection />
      <TestimonialSection />
      <FAQSection />
      <CTASection />
      <FooterSection />
    </main>
  );
}
