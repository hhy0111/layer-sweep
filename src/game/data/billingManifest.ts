export const BILLING_PRODUCT_KEYS = ['daily_play_pass'] as const;

export type BillingProductKey = typeof BILLING_PRODUCT_KEYS[number];
export type BillingProductType = 'subs' | 'inapp';

interface BillingProductDefinition {
  productId: string;
  productType: BillingProductType;
  title: string;
  description: string;
  dailyBonusAttempts: number;
}

export const billingManifest: Record<BillingProductKey, BillingProductDefinition> = {
  daily_play_pass: {
    productId: 'daily_10_plays_pass',
    productType: 'subs',
    title: 'Daily Sweep Pass',
    description: 'Adds 10 extra play attempts every day while the pass is active.',
    dailyBonusAttempts: 10
  }
};
