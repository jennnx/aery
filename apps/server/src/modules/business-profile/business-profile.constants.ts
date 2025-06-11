import { z } from 'zod';

export const businessCategories = [
  { slug: 'b2b-saas', name: 'B2B SaaS' },
  { slug: 'b2c-saas', name: 'B2C SaaS' },
  { slug: 'ecommerce-store', name: 'E-Commerce Store' },
  { slug: 'professional-services', name: 'Professional Services' },
  { slug: 'marketing-agency', name: 'Marketing Agency' },
  { slug: 'digital-agency', name: 'Digital Agency' },
  { slug: 'healthcare-practice', name: 'Healthcare Practice' },
  { slug: 'financial-services', name: 'Financial Services' },
  { slug: 'insurance-provider', name: 'Insurance Provider' },
  { slug: 'real-estate', name: 'Real Estate' },
  { slug: 'legal-services', name: 'Legal Services' },
  { slug: 'education-provider', name: 'Education Provider' },
  { slug: 'content-creator', name: 'Content Creator' },
  { slug: 'freelancer-solopreneur', name: 'Freelancer / Solopreneur' },
  { slug: 'fitness-wellness', name: 'Fitness / Wellness' },
  { slug: 'beauty-personal-care', name: 'Beauty / Personal Care' },
  { slug: 'home-services', name: 'Home Services' },
  { slug: 'event-services', name: 'Event Services' },
  { slug: 'non-profit', name: 'Non-Profit Organization' },
  { slug: 'subscription-box', name: 'Subscription Box Service' },
  { slug: 'marketplace-platform', name: 'Marketplace Platform' },
  { slug: 'info-product', name: 'Info Product Business' },
  { slug: 'franchise', name: 'Franchise Business' },
  { slug: 'other-physical', name: 'Other (Physical Products)' },
  { slug: 'other-digital', name: 'Other (Digital Products)' },
  { slug: 'other-services', name: 'Other (Services)' },
  { slug: 'other', name: 'Other' },
] as const;

export const businessCategorySlugs = businessCategories.map(c => c.slug);

export const BusinessCategorySchema = z.enum(
  businessCategorySlugs as [string, ...string[]]
);
