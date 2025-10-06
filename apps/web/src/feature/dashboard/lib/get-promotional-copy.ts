type PromotionalPricing = {
  currentPlanTier: 'launch' | 'pro' | 'scale';
  billingInterval: 'month' | 'year';
  launchMonthlyPrice: number;
  launchYearlyPrice: number;
  proMonthlyPrice: number;
  proYearlyPrice: number;
  scaleMonthlyPrice: number;
  scaleYearlyPrice: number;
};

export function getPromotionalCopy({
  currentPlanTier,
  billingInterval,
  proMonthlyPrice,
  proYearlyPrice,
  scaleMonthlyPrice,
  scaleYearlyPrice,
}: PromotionalPricing) {
  if (currentPlanTier === 'launch') {
    return 'Upgrade to Pro today and get 50% off your first three months';
  }

  if (billingInterval === 'month') {
    let savings = 0;
    switch (currentPlanTier) {
      case 'pro':
        savings = 12 * proMonthlyPrice - proYearlyPrice;
        break;
      case 'scale':
        savings = 12 * scaleMonthlyPrice - scaleYearlyPrice;
        break;
    }

    return `Switch to yearly billing and save $${savings}`;
  }
}
