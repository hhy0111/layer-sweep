import { Capacitor } from '@capacitor/core';
import {
  BILLING_PRODUCT_KEYS,
  billingManifest,
  type BillingProductKey
} from './data/billingManifest';
import { LocalizationManager } from './LocalizationManager';
import {
  LayerSweepBilling,
  type BillingProductDetails,
  type BillingPurchaseResult
} from './platform/layerSweepBillingPlugin';
import { ENABLE_NATIVE_BILLING_SIMULATION } from './runtimeConfig';

const WEB_SIM_STORAGE_KEY = 'layer-sweep-billing-sim-v1';

type BillingProvider = 'simulated-web' | 'android-play';

interface WebBillingState {
  activeProductIds: string[];
}

export interface BillingProductSnapshot {
  key: BillingProductKey;
  productId: string;
  title: string;
  description: string;
  available: boolean;
  owned: boolean;
  priceLabel: string;
  offerToken: string | null;
}

export interface BillingSnapshot {
  provider: BillingProvider;
  ready: boolean;
  errorMessage: string | null;
  products: Record<BillingProductKey, BillingProductSnapshot>;
}

export interface BillingPurchaseOutcome {
  success: boolean;
  cancelled: boolean;
  message: string;
  snapshot: BillingSnapshot;
}

export class BillingManager {
  private readonly provider: BillingProvider = this.resolveProvider();
  private snapshot!: BillingSnapshot;
  private initPromise: Promise<void> | null = null;

  constructor(private readonly i18n: LocalizationManager) {
    this.snapshot = this.createEmptySnapshot(null);
  }

  getSnapshot(): BillingSnapshot {
    return {
      provider: this.snapshot.provider,
      ready: this.snapshot.ready,
      errorMessage: this.snapshot.errorMessage,
      products: BILLING_PRODUCT_KEYS.reduce((products, key) => {
        products[key] = { ...this.snapshot.products[key] };
        return products;
      }, {} as Record<BillingProductKey, BillingProductSnapshot>)
    };
  }

  async init(): Promise<void> {
    if (!this.initPromise) {
      this.initPromise = this.refresh().then(() => undefined).finally(() => {
        this.initPromise = null;
      });
    }

    return this.initPromise;
  }

  async refresh(): Promise<BillingSnapshot> {
    if (this.provider === 'simulated-web') {
      this.snapshot = this.buildWebSnapshot();
      return this.getSnapshot();
    }

    const products = BILLING_PRODUCT_KEYS.map((key) => ({
      productId: billingManifest[key].productId,
      productType: billingManifest[key].productType
    }));

    try {
      const [catalog, purchases] = await Promise.all([
        LayerSweepBilling.getProducts({ products }),
        LayerSweepBilling.getPurchases({
          productTypes: [...new Set(products.map((product) => product.productType))]
        })
      ]);
      const detailById = new Map<string, BillingProductDetails>();
      for (const detail of catalog.products) {
        detailById.set(detail.productId, detail);
      }
      const activeProductIds = new Set(purchases.activeProductIds);

      this.snapshot = {
        provider: this.provider,
        ready: catalog.ready,
        errorMessage: catalog.errorMessage ?? null,
        products: BILLING_PRODUCT_KEYS.reduce((result, key) => {
          const definition = billingManifest[key];
          const detail = detailById.get(definition.productId);
          result[key] = {
            key,
            productId: definition.productId,
            title: detail?.title ?? this.i18n.localize(definition.title),
            description: detail?.description ?? this.i18n.localize(definition.description),
            available: detail?.available ?? false,
            owned: activeProductIds.has(definition.productId),
            priceLabel: detail?.price ?? this.i18n.localize('Google Play'),
            offerToken: detail?.offerToken ?? null
          };
          return result;
        }, {} as Record<BillingProductKey, BillingProductSnapshot>)
      };
    } catch (error) {
      this.snapshot = this.createEmptySnapshot(this.describeError(error));
    }

    return this.getSnapshot();
  }

  async purchase(key: BillingProductKey): Promise<BillingPurchaseOutcome> {
    await this.init();

    if (this.provider === 'simulated-web') {
      const current = this.readWebBillingState();
      const productId = billingManifest[key].productId;
      if (!current.activeProductIds.includes(productId)) {
        current.activeProductIds = [...current.activeProductIds, productId];
        this.writeWebBillingState(current);
      }
      this.snapshot = this.buildWebSnapshot();
      return {
        success: true,
        cancelled: false,
        message: `${this.i18n.localize(billingManifest[key].title)} ${this.i18n.localize('enabled in web simulation.')}`,
        snapshot: this.getSnapshot()
      };
    }

    const product = this.snapshot.products[key];
    if (!product.available) {
      return {
        success: false,
        cancelled: false,
        message: this.i18n.localize('Google Play product details are not ready yet.'),
        snapshot: this.getSnapshot()
      };
    }

    let purchaseResult: BillingPurchaseResult;
    try {
      purchaseResult = await LayerSweepBilling.purchase({
        productId: product.productId,
        productType: billingManifest[key].productType,
        offerToken: product.offerToken ?? undefined
      });
    } catch (error) {
      return {
        success: false,
        cancelled: false,
        message: this.describeError(error),
        snapshot: this.getSnapshot()
      };
    }

    const snapshot = await this.refresh();
    return {
      success: purchaseResult.success,
      cancelled: purchaseResult.cancelled,
      message: purchaseResult.message,
      snapshot
    };
  }

  getDailyBonusAttempts(): number {
    return BILLING_PRODUCT_KEYS.reduce((total, key) => (
      this.snapshot.products[key].owned ? total + billingManifest[key].dailyBonusAttempts : total
    ), 0);
  }

  private resolveProvider(): BillingProvider {
    if (!(Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android')) {
      return 'simulated-web';
    }

    if (!ENABLE_NATIVE_BILLING_SIMULATION) {
      return 'android-play';
    }

    try {
      if (typeof window !== 'undefined' && window.localStorage?.getItem('android_runtime_is_emulator') === '1') {
        return 'simulated-web';
      }
    } catch {
      // Ignore storage lookup failures and fall through to native billing.
    }

    return 'android-play';
  }

  private buildWebSnapshot(): BillingSnapshot {
    const state = this.readWebBillingState();
    const activeProductIds = new Set(state.activeProductIds);

    return {
      provider: this.provider,
      ready: true,
      errorMessage: null,
      products: BILLING_PRODUCT_KEYS.reduce((result, key) => {
        const definition = billingManifest[key];
        result[key] = {
          key,
          productId: definition.productId,
          title: this.i18n.localize(definition.title),
          description: this.i18n.localize(definition.description),
          available: true,
          owned: activeProductIds.has(definition.productId),
          priceLabel: this.i18n.localize('Web Sim'),
          offerToken: null
        };
        return result;
      }, {} as Record<BillingProductKey, BillingProductSnapshot>)
    };
  }

  private createEmptySnapshot(errorMessage: string | null): BillingSnapshot {
    return {
      provider: this.provider,
      ready: this.provider === 'simulated-web',
      errorMessage,
      products: BILLING_PRODUCT_KEYS.reduce((result, key) => {
        const definition = billingManifest[key];
        result[key] = {
          key,
          productId: definition.productId,
          title: this.i18n.localize(definition.title),
          description: this.i18n.localize(definition.description),
          available: this.provider === 'simulated-web',
          owned: false,
          priceLabel: this.provider === 'simulated-web' ? this.i18n.localize('Web Sim') : this.i18n.localize('Google Play'),
          offerToken: null
        };
        return result;
      }, {} as Record<BillingProductKey, BillingProductSnapshot>)
    };
  }

  private readWebBillingState(): WebBillingState {
    if (typeof window === 'undefined' || !window.localStorage) {
      return { activeProductIds: [] };
    }

    try {
      const raw = window.localStorage.getItem(WEB_SIM_STORAGE_KEY);
      if (!raw) {
        return { activeProductIds: [] };
      }

      const parsed = JSON.parse(raw) as Partial<WebBillingState>;
      return {
        activeProductIds: Array.isArray(parsed.activeProductIds)
          ? parsed.activeProductIds.filter((value): value is string => typeof value === 'string' && value.length > 0)
          : []
      };
    } catch {
      return { activeProductIds: [] };
    }
  }

  private writeWebBillingState(state: WebBillingState): void {
    if (typeof window === 'undefined' || !window.localStorage) {
      return;
    }

    try {
      window.localStorage.setItem(WEB_SIM_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore persistence failures so local simulation can degrade safely.
    }
  }

  private describeError(error: unknown): string {
    if (typeof error === 'object' && error !== null && 'message' in error) {
      return String((error as { message: unknown }).message);
    }

    if (error instanceof Error) {
      return error.message;
    }

    return String(error);
  }
}
