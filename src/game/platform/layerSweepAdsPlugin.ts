import { registerPlugin } from '@capacitor/core';

export interface NativeAdShowResult {
  shown: boolean;
  reason?: string;
}

export interface NativeAdFrameOptions {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface NativeAdUnitOptions extends NativeAdFrameOptions {
  adId: string;
  isTesting?: boolean;
  npa?: boolean;
}

export interface AppOpenOptions {
  adId: string;
  isTesting?: boolean;
  npa?: boolean;
}

export interface NativeAdsEnvironmentInfo {
  isDebugBuild: boolean;
  isEmulator: boolean;
}

export interface PendingAutomationPlacement {
  placement: string | null;
}

export interface LayerSweepAdsPlugin {
  showAppOpen(options: AppOpenOptions): Promise<NativeAdShowResult>;
  showMenuNativeOfferCard(options: NativeAdUnitOptions): Promise<NativeAdShowResult>;
  updateMenuNativeOfferCardFrame(options: NativeAdFrameOptions): Promise<void>;
  hideMenuNativeOfferCard(): Promise<void>;
  getEnvironment(): Promise<NativeAdsEnvironmentInfo>;
  consumePendingAutomationPlacement(): Promise<PendingAutomationPlacement>;
}

export const LayerSweepAds = registerPlugin<LayerSweepAdsPlugin>('LayerSweepAds');
