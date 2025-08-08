type ExtraDetailsOptions = {
  [key: string]: { id: string; label: string; key: string }[]; // Added key for keyboard nav
};

export const extraDetailsOptions: ExtraDetailsOptions = {
  "generate-leads": [
    { id: "email-list", label: "Build email list for newsletter", key: "A" },
    { id: "sales-leads", label: "Generate qualified sales leads", key: "B" },
    { id: "event-signups", label: "Drive event or webinar signups", key: "C" },
    {
      id: "product-interest",
      label: "Gauge interest in new products",
      key: "D",
    },
    // Add more as needed
  ],
  "match-product": [
    {
      id: "product-recommendation",
      label: "Recommend best product fit",
      key: "A",
    },
    { id: "service-matching", label: "Match users to services", key: "B" },
    { id: "plan-selection", label: "Help choose subscription plan", key: "C" },
    { id: "feature-needs", label: "Identify feature requirements", key: "D" },
    // Add more
  ],
  "generate-buzz": [
    { id: "brand-awareness", label: "Increase brand awareness", key: "A" },
    { id: "social-sharing", label: "Encourage social media sharing", key: "B" },
    { id: "viral-content", label: "Create viral content", key: "C" },
    { id: "community-building", label: "Build community engagement", key: "D" },
    // Add more
  ],
  "determine-eligibility": [
    // Placeholder; fill based on needs
    { id: "eligibility-check", label: "Check user eligibility", key: "A" },
    // ...
  ],
  default: [
    { id: "general-engagement", label: "General engagement", key: "A" },
    // Fallback
  ],
};
