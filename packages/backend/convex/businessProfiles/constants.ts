import { v } from "convex/values";
import { z } from "zod";

export const CATEGORIES = [
  { slug: "saas", label: "SaaS" },
  {
    slug: "e-commerce_or_physical-goods",
    label: "E-commerce or Physical Goods",
  },
  { slug: "professional-services", label: "Professional Services" },
  {
    slug: "content-creator_infoproduct",
    label: "Content Creator / Info-Product",
  },
  { slug: "platform_marketplace", label: "Platform / Marketplace" },
  {
    slug: "non-profit_government_other",
    label: "Non-Profit / Government / Other",
  },
] as const;

export const businessCategorySlugValidator = v.union(
  v.literal("saas"),
  v.literal("e-commerce_or_physical-goods"),
  v.literal("professional-services"),
  v.literal("content-creator_infoproduct"),
  v.literal("platform_marketplace"),
  v.literal("non-profit_government_other"),
);

export const businessCategorySchema = z.object({
  slug: z.enum([
    "saas",
    "e-commerce_or_physical-goods",
    "professional-services",
    "content-creator_infoproduct",
    "platform_marketplace",
    "non-profit_government_other",
  ]),
  label: z.string(),
});

export type BusinessCategory = z.infer<typeof businessCategorySchema>;

export const getNameForBusinessCategory = (category: BusinessCategory) => {
  return category.label;
};
