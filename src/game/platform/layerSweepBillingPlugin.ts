import { registerPlugin } from '@capacitor/core';
import type { BillingProductType } from '../data/billingManifest';

export interface BillingProductQuery {
  productId: string;
  productType: BillingProductType;
}

export interface BillingProductDetails extends BillingProductQuery {
  available: boolean;
  title?: string;
  description?: string;
  price?: string;
  offerToken?: string;
}

export interface BillingCatalogResult {
  ready: boolean;
  errorMessage?: string;
  products: BillingProductDetails[];
}

export interface BillingPurchasesResult {
  activeProductIds: string[];
}

export interface BillingPurchaseOptions extends BillingProductQuery {
  offerToken?: string;
}

export interface BillingPurchaseResult {
  success: boolean;
  cancelled: boolean;
  message: string;
  activeProductIds: string[];
}

export interface BillingPurchasesOptions {
  productTypes: BillingProductType[];
}

export interface BillingCatalogOptions {
  products: BillingProductQuery[];
}

export interface LayerSweepBillingPlugin {
  getProducts(options: BillingCatalogOptions): Promise<BillingCatalogResult>;
  getPurchases(options: BillingPurchasesOptions): Promise<BillingPurchasesResult>;
  purchase(options: BillingPurchaseOptions): Promise<BillingPurchaseResult>;
}

export const LayerSweepBilling = registerPlugin<LayerSweepBillingPlugin>('LayerSweepBilling');
