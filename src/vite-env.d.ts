/// <reference types="vite/client" />

import type { AdPlacementDebugAction } from './game/data/adDebugPlacements';

declare global {
  interface AdMobDebugConfig {
    testing: boolean;
    testDevices: string[];
    debugGeography: 'DISABLED' | 'EEA' | 'US' | 'OTHER';
    underAgeOfConsent: boolean;
    allowTestAdsWithoutConsent: boolean;
  }

  interface Window {
    render_game_to_text: () => string;
    render_audio_debug: () => string;
    render_ad_debug: () => string;
    render_billing_debug: () => string;
    run_ad_placement_test: (placement: AdPlacementDebugAction) => Promise<string>;
    show_ad_privacy_options: () => Promise<void>;
    reset_admob_consent: () => Promise<boolean>;
    set_admob_debug_config: (config: Partial<AdMobDebugConfig>) => string;
    advanceTime: (ms: number) => void;
    __LAYER_PUZZLE__?: unknown;
    __AD_MOB_DEBUG_CONFIG__?: AdMobDebugConfig;
    __BOOT_STAGE__?: string;
    __BOOT_ERRORS__?: string[];
  }
}

export {};
