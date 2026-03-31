import { Capacitor, type PluginListenerHandle } from '@capacitor/core';
import {
  AdMob,
  AdmobConsentDebugGeography,
  AdmobConsentStatus,
  BannerAdPluginEvents,
  BannerAdPosition,
  BannerAdSize,
  InterstitialAdPluginEvents,
  RewardAdPluginEvents,
  RewardInterstitialAdPluginEvents,
  type AdLoadInfo,
  type AdMobError,
  type AdmobConsentInfo,
  type AdmobConsentRequestOptions,
  type AdMobRewardInterstitialItem,
  type AdMobRewardItem,
  type BannerAdOptions,
  type RewardAdOptions,
  type RewardInterstitialAdOptions,
  type AdMobInitializationOptions
} from '@capacitor-community/admob';
import { DailyRewardStatus, GameProgressData } from './core/types';
import type { OverlayFrame } from './data/adLayout';
import { AD_UNIT_KEYS, AdUnitKey, adMobManifest } from './data/adManifest';
import { LocalizationManager } from './LocalizationManager';
import { LayerSweepAds } from './platform/layerSweepAdsPlugin';
import { ENABLE_AD_TESTING_TOOLS } from './runtimeConfig';

export interface MenuAdSnapshot {
  renderMode: 'canvas' | 'native-overlay';
  consentStatusLabel: string;
  testingLabel: string;
  privacyActionLabel: string;
  privacyActionEnabled: boolean;
  qaPanelEnabled: boolean;
  bannerLabel: string;
  bannerUnitId: string;
  nativeBadge: string;
  nativeTitle: string;
  nativeBody: string;
  nativeCta: string;
  nativeUnitId: string;
}

export interface AdDebugState {
  appId: string;
  provider: 'simulated-web' | 'android-native';
  canRequestAds: boolean;
  launchAttempted: boolean;
  launchShown: boolean;
  lastShownUnit: AdUnitKey | null;
  configuredUnitCount: number;
  configuredUnits: Record<AdUnitKey, string>;
  showCounts: Record<AdUnitKey, number>;
  consent: {
    status: AdmobConsentStatus | 'WEB_SIMULATED' | 'UNAVAILABLE';
    canRequestAds: boolean;
    isConsentFormAvailable: boolean;
    privacyOptionsRequirementStatus: 'REQUIRED' | 'NOT_REQUIRED' | 'UNKNOWN' | 'UNAVAILABLE';
    errorMessage: string | null;
  };
  testing: {
    enabled: boolean;
    testDeviceIds: string[];
    debugGeography: keyof typeof AdmobConsentDebugGeography | 'DISABLED';
    underAgeOfConsent: boolean;
  };
  recentEvents: AdLifecycleDebugEntry[];
}

type AdProvider = AdDebugState['provider'];
type TrackedAdFormat = 'banner' | 'interstitial' | 'rewarded' | 'rewarded_interstitial';
type SessionPreparationState = 'idle' | 'success' | 'failed';

export interface AdLifecycleDebugEntry {
  at: string;
  format: TrackedAdFormat | 'app_open' | 'native' | 'consent';
  event: string;
  unitKey: AdUnitKey | null;
  detail: string | null;
}

const ANDROID_DEMO_AD_UNIT_IDS: Record<AdUnitKey, string> = {
  app_open_launch: 'ca-app-pub-3940256099942544/9257395921',
  banner_meta_menu: 'ca-app-pub-3940256099942544/9214589741',
  interstitial_stage_break: 'ca-app-pub-3940256099942544/1033173712',
  native_offer_card: 'ca-app-pub-3940256099942544/2247696110',
  rewarded_continue: 'ca-app-pub-3940256099942544/5224354917',
  rewarded_daily_bonus: 'ca-app-pub-3940256099942544/5224354917',
  rewarded_extra_moves: 'ca-app-pub-3940256099942544/5224354917',
  rewarded_hint: 'ca-app-pub-3940256099942544/5224354917',
  rewarded_interstitial_transition: 'ca-app-pub-3940256099942544/5354046379'
};

function createShowCounts(): Record<AdUnitKey, number> {
  return AD_UNIT_KEYS.reduce((counts, key) => {
    counts[key] = 0;
    return counts;
  }, {} as Record<AdUnitKey, number>);
}

export class AdManager {
  private static readonly MAX_DEBUG_EVENTS = 24;
  private readonly provider: AdProvider = Capacitor.isNativePlatform()
    && Capacitor.getPlatform() === 'android'
    ? 'android-native'
    : 'simulated-web';
  private launchAttempted = false;
  private launchShown = false;
  private launchAttemptPromise: Promise<boolean> | null = null;
  private lastShownUnit: AdUnitKey | null = null;
  private readonly showCounts = createShowCounts();
  private readonly recentEvents: AdLifecycleDebugEntry[] = [];
  private readonly activeTrackedUnits: Partial<Record<TrackedAdFormat, AdUnitKey>> = {};
  private readonly nativeListenerHandles: PluginListenerHandle[] = [];
  private initializationPromise: Promise<void> | null = null;
  private sessionPreparationPromise: Promise<void> | null = null;
  private sessionPreparationState: SessionPreparationState = 'idle';
  private menuPlacementsVisible = false;
  private consentInfo: AdmobConsentInfo | null = null;
  private consentRefreshError: string | null = null;
  private nativeListenersBound = false;

  constructor(private readonly i18n: LocalizationManager) {}

  async showAppOpenLaunch(): Promise<boolean> {
    if (this.launchShown) {
      return false;
    }

    if (this.launchAttemptPromise) {
      return this.launchAttemptPromise;
    }

    if (this.launchAttempted) {
      return false;
    }

    this.launchAttempted = true;
    this.launchAttemptPromise = this.showAppOpenUnit('app_open_launch')
      .then((shown) => {
        if (shown) {
          this.launchShown = true;
        }

        return shown;
      })
      .finally(() => {
        this.launchAttemptPromise = null;
      });

    return this.launchAttemptPromise;
  }

  async showRewardedHint(): Promise<boolean> {
    return this.showRewardedUnit('rewarded_hint');
  }

  async showRewardedContinue(): Promise<boolean> {
    return this.showRewardedUnit('rewarded_continue');
  }

  async showRewardedExtraMoves(): Promise<boolean> {
    return this.showRewardedUnit('rewarded_extra_moves');
  }

  async showRewardedDailyBonus(): Promise<boolean> {
    return this.showRewardedUnit('rewarded_daily_bonus');
  }

  async showRewardedPlayRefill(): Promise<boolean> {
    return this.showRewardedUnit('rewarded_daily_bonus');
  }

  async showInterstitialStageBreak(): Promise<boolean> {
    return this.showInterstitialUnit('interstitial_stage_break');
  }

  async showRewardedInterstitialTransition(): Promise<boolean> {
    return this.showRewardedInterstitialUnit('rewarded_interstitial_transition');
  }

  async prepareSession(): Promise<void> {
    if (this.provider === 'simulated-web') {
      return;
    }

    if (this.sessionPreparationState !== 'idle') {
      return;
    }

    if (!this.sessionPreparationPromise) {
      this.sessionPreparationPromise = this.prepareNativeSession()
        .catch((error: unknown) => {
          this.sessionPreparationState = 'failed';
          this.consentRefreshError = this.describeError(error);
          this.consentInfo = null;
          this.pushDebugEvent('consent', 'session_unavailable', null, this.consentRefreshError);
          console.warn('[AdManager] Android ad session unavailable; continuing without ads', error);
        })
        .finally(() => {
          this.sessionPreparationPromise = null;
        });
    }

    return this.sessionPreparationPromise;
  }

  async showMenuPlacements(frame: OverlayFrame): Promise<void> {
    if (this.provider === 'simulated-web') {
      this.recordUnitView('banner_meta_menu');
      this.recordUnitView('native_offer_card');
      this.menuPlacementsVisible = true;
      return;
    }

    await this.prepareSession();

    if (!this.canRequestAds()) {
      await this.hideMenuPlacements();
      return;
    }

    if (this.menuPlacementsVisible) {
      await this.syncMenuPlacements(frame);
      return;
    }

    this.recordUnitView('banner_meta_menu');
    this.recordUnitView('native_offer_card');
    this.menuPlacementsVisible = true;
    this.setActiveTrackedUnit('banner', 'banner_meta_menu');
    this.pushDebugEvent('banner', 'show_requested', 'banner_meta_menu');
    this.pushDebugEvent('native', 'show_requested', 'native_offer_card', this.describeOverlayFrame(frame));

    try {
      const nativeResultPromise = LayerSweepAds.showMenuNativeOfferCard({
        adId: this.getAdUnitId('native_offer_card'),
        ...frame,
        isTesting: this.isTestingEnabled(),
        npa: false
      });

      const [, nativeResult] = await Promise.all([
        AdMob.showBanner(this.getBannerOptions()),
        nativeResultPromise
      ]);
      this.pushDebugEvent(
        'native',
        nativeResult.shown ? 'shown' : 'not_shown',
        'native_offer_card',
        nativeResult.reason
      );
    } catch (error) {
      this.pushDebugEvent('native', 'show_failed', 'native_offer_card', this.describeError(error));
      console.warn('[AdManager] Failed to show Android menu placements', error);
    }
  }

  getMenuPlacements(progress: GameProgressData, dailyReward: DailyRewardStatus): MenuAdSnapshot {
    const clearedCount = progress.completedStageIds.length;
    const readyDailyBody = dailyReward.rewardHints > 0
      ? this.i18n.format('ads.readyDailyBody', { coins: dailyReward.rewardCoins, hints: dailyReward.rewardHints })
      : this.i18n.format('ads.readyDailyBodyCoinsOnly', { coins: dailyReward.rewardCoins });
    const stockBody = progress.hintCharges === 0
      ? this.i18n.localize('Hint stock is empty. Rewarded ads can refill tactical help mid-board.')
      : this.i18n.localize('Rewarded boosts stay ready when a board gets tight.');
    const canShowNativeOverlay = this.provider === 'android-native' && this.canRequestAds();

    return {
      renderMode: canShowNativeOverlay ? 'native-overlay' : 'canvas',
      consentStatusLabel: this.getConsentStatusLabel(),
      testingLabel: this.shouldSurfaceTestingLabel() ? this.getTestingStatusLabel() : '',
      privacyActionLabel: this.provider === 'android-native' ? this.i18n.localize('Privacy') : this.i18n.localize('Android Only'),
      privacyActionEnabled: this.provider === 'android-native',
      qaPanelEnabled: this.shouldEnableQaPanel(),
      bannerLabel: canShowNativeOverlay ? this.i18n.localize('Android banner slot active in menu') : this.getBannerFallbackLabel(),
      bannerUnitId: this.getAdUnitId('banner_meta_menu'),
      nativeBadge: canShowNativeOverlay ? this.i18n.localize('Sponsored Offer') : this.getNativeFallbackBadge(),
      nativeTitle: canShowNativeOverlay
        ? dailyReward.claimable ? this.i18n.localize('Daily Bonus Ready') : clearedCount > 0 ? this.i18n.localize('Stage Boost Offer') : this.i18n.localize('Fresh Start Tip')
        : this.getNativeFallbackTitle(),
      nativeBody: canShowNativeOverlay ? (dailyReward.claimable ? readyDailyBody : stockBody) : this.getNativeFallbackBody(),
      nativeCta: canShowNativeOverlay ? (dailyReward.claimable ? this.i18n.localize('Daily Ad') : this.i18n.localize('Native Ready')) : this.getNativeFallbackCta(),
      nativeUnitId: this.getAdUnitId('native_offer_card')
    };
  }

  getDebugState(): AdDebugState {
    const configuredUnits = AD_UNIT_KEYS.reduce((units, key) => {
      units[key] = this.getAdUnitId(key);
      return units;
    }, {} as Record<AdUnitKey, string>);

    return {
      appId: adMobManifest.appId,
      provider: this.provider,
      canRequestAds: this.canRequestAds(),
      launchAttempted: this.launchAttempted,
      launchShown: this.launchShown,
      lastShownUnit: this.lastShownUnit,
      configuredUnitCount: AD_UNIT_KEYS.length,
      configuredUnits,
      showCounts: { ...this.showCounts },
      consent: {
        status: this.provider === 'simulated-web'
          ? 'WEB_SIMULATED'
          : this.consentInfo?.status ?? 'UNAVAILABLE',
        canRequestAds: this.canRequestAds(),
        isConsentFormAvailable: this.consentInfo?.isConsentFormAvailable ?? false,
        privacyOptionsRequirementStatus: this.provider === 'simulated-web'
          ? 'UNAVAILABLE'
          : this.consentInfo?.privacyOptionsRequirementStatus ?? 'UNAVAILABLE',
        errorMessage: this.provider === 'simulated-web' ? null : this.consentRefreshError
      },
      testing: {
        enabled: this.isTestingEnabled(),
        testDeviceIds: this.getTestingDeviceIds(),
        debugGeography: this.getDebugGeographyKey(),
        underAgeOfConsent: this.isUnderAgeOfConsentTagged()
      },
      recentEvents: [...this.recentEvents]
    };
  }

  async showPrivacyOptions(): Promise<boolean> {
    if (this.provider === 'simulated-web') {
      return false;
    }

    await this.prepareSession();

    if (!this.consentInfo && !await this.refreshConsentInfoSafely(false)) {
      return false;
    }

    try {
      await AdMob.showPrivacyOptionsForm();
      await this.refreshConsentInfoSafely(false);
      return true;
    } catch (error) {
      console.warn('[AdManager] Failed to show privacy options', error);
      return false;
    }
  }

  async resetConsentForDebug(): Promise<boolean> {
    if (!ENABLE_AD_TESTING_TOOLS) {
      return false;
    }

    if (this.provider === 'simulated-web') {
      return false;
    }

    try {
      await this.ensureInitialized();
      await AdMob.resetConsentInfo();
      this.consentInfo = null;
      this.consentRefreshError = null;
      this.resetSessionPreparationState();
      this.pushDebugEvent('consent', 'reset', null);
      await this.prepareSession();
      return true;
    } catch (error) {
      console.warn('[AdManager] Failed to reset consent info', error);
      return false;
    }
  }

  async hideMenuPlacements(): Promise<void> {
    if (!this.menuPlacementsVisible) {
      return;
    }

    this.menuPlacementsVisible = false;

    if (this.provider === 'simulated-web') {
      return;
    }

    try {
      await Promise.allSettled([
        AdMob.removeBanner(),
        LayerSweepAds.hideMenuNativeOfferCard()
      ]);
      this.pushDebugEvent('banner', 'removed', this.getActiveTrackedUnit('banner'));
      this.pushDebugEvent('native', 'hidden', 'native_offer_card');
      this.clearActiveTrackedUnit('banner');
    } catch (error) {
      console.warn('[AdManager] Failed to hide Android menu placements', error);
    }
  }

  async syncMenuPlacements(frame: OverlayFrame): Promise<void> {
    if (!this.menuPlacementsVisible || this.provider === 'simulated-web') {
      return;
    }

    try {
      await LayerSweepAds.updateMenuNativeOfferCardFrame(frame);
      this.pushDebugEvent('native', 'frame_synced', 'native_offer_card', this.describeOverlayFrame(frame));
    } catch (error) {
      console.warn('[AdManager] Failed to sync Android native menu frame', error);
    }
  }

  private recordUnitView(key: AdUnitKey) {
    const unit = adMobManifest.units[key];
    this.lastShownUnit = key;
    this.showCounts[key] += 1;
    return unit;
  }

  private pushDebugEvent(
    format: AdLifecycleDebugEntry['format'],
    event: string,
    unitKey: AdUnitKey | null,
    detail?: string
  ): void {
    const entry: AdLifecycleDebugEntry = {
      at: new Date().toISOString(),
      format,
      event,
      unitKey,
      detail: detail ?? null
    };
    this.recentEvents.unshift(entry);
    if (this.recentEvents.length > AdManager.MAX_DEBUG_EVENTS) {
      this.recentEvents.length = AdManager.MAX_DEBUG_EVENTS;
    }

    const detailSuffix = detail ? ` ${detail}` : '';
    const unitSuffix = unitKey ? ` ${unitKey}` : '';
    console.info(`[AdManager] ${format}.${event}${unitSuffix}${detailSuffix}`);
  }

  private setActiveTrackedUnit(format: TrackedAdFormat, key: AdUnitKey): void {
    this.activeTrackedUnits[format] = key;
  }

  private getActiveTrackedUnit(format: TrackedAdFormat): AdUnitKey | null {
    return this.activeTrackedUnits[format] ?? null;
  }

  private clearActiveTrackedUnit(format: TrackedAdFormat): void {
    delete this.activeTrackedUnits[format];
  }

  private async bindNativeListeners(): Promise<void> {
    if (this.provider === 'simulated-web' || this.nativeListenersBound) {
      return;
    }

    const handles = await Promise.all([
      AdMob.addListener(BannerAdPluginEvents.Loaded, () => {
        this.pushDebugEvent('banner', 'loaded', this.getActiveTrackedUnit('banner'));
      }),
      AdMob.addListener(BannerAdPluginEvents.FailedToLoad, (error: AdMobError) => {
        this.pushDebugEvent('banner', 'failed_to_load', this.getActiveTrackedUnit('banner'), this.describeAdMobError(error));
      }),
      AdMob.addListener(BannerAdPluginEvents.Opened, () => {
        this.pushDebugEvent('banner', 'opened', this.getActiveTrackedUnit('banner'));
      }),
      AdMob.addListener(BannerAdPluginEvents.Closed, () => {
        this.pushDebugEvent('banner', 'closed', this.getActiveTrackedUnit('banner'));
      }),
      AdMob.addListener(BannerAdPluginEvents.AdImpression, () => {
        this.pushDebugEvent('banner', 'impression', this.getActiveTrackedUnit('banner'));
      }),
      AdMob.addListener(InterstitialAdPluginEvents.Loaded, (info: AdLoadInfo) => {
        this.pushDebugEvent('interstitial', 'loaded', this.getActiveTrackedUnit('interstitial'), this.describeLoadInfo(info));
      }),
      AdMob.addListener(InterstitialAdPluginEvents.FailedToLoad, (error: AdMobError) => {
        this.pushDebugEvent('interstitial', 'failed_to_load', this.getActiveTrackedUnit('interstitial'), this.describeAdMobError(error));
        this.clearActiveTrackedUnit('interstitial');
      }),
      AdMob.addListener(InterstitialAdPluginEvents.Showed, () => {
        this.pushDebugEvent('interstitial', 'showed', this.getActiveTrackedUnit('interstitial'));
      }),
      AdMob.addListener(InterstitialAdPluginEvents.FailedToShow, (error: AdMobError) => {
        this.pushDebugEvent('interstitial', 'failed_to_show', this.getActiveTrackedUnit('interstitial'), this.describeAdMobError(error));
        this.clearActiveTrackedUnit('interstitial');
      }),
      AdMob.addListener(InterstitialAdPluginEvents.Dismissed, () => {
        this.pushDebugEvent('interstitial', 'dismissed', this.getActiveTrackedUnit('interstitial'));
        this.clearActiveTrackedUnit('interstitial');
      }),
      AdMob.addListener(RewardAdPluginEvents.Loaded, (info: AdLoadInfo) => {
        this.pushDebugEvent('rewarded', 'loaded', this.getActiveTrackedUnit('rewarded'), this.describeLoadInfo(info));
      }),
      AdMob.addListener(RewardAdPluginEvents.FailedToLoad, (error: AdMobError) => {
        this.pushDebugEvent('rewarded', 'failed_to_load', this.getActiveTrackedUnit('rewarded'), this.describeAdMobError(error));
        this.clearActiveTrackedUnit('rewarded');
      }),
      AdMob.addListener(RewardAdPluginEvents.Showed, () => {
        this.pushDebugEvent('rewarded', 'showed', this.getActiveTrackedUnit('rewarded'));
      }),
      AdMob.addListener(RewardAdPluginEvents.Rewarded, (reward: AdMobRewardItem) => {
        this.pushDebugEvent('rewarded', 'rewarded', this.getActiveTrackedUnit('rewarded'), this.describeRewardItem(reward));
      }),
      AdMob.addListener(RewardAdPluginEvents.FailedToShow, (error: AdMobError) => {
        this.pushDebugEvent('rewarded', 'failed_to_show', this.getActiveTrackedUnit('rewarded'), this.describeAdMobError(error));
        this.clearActiveTrackedUnit('rewarded');
      }),
      AdMob.addListener(RewardAdPluginEvents.Dismissed, () => {
        this.pushDebugEvent('rewarded', 'dismissed', this.getActiveTrackedUnit('rewarded'));
        this.clearActiveTrackedUnit('rewarded');
      }),
      AdMob.addListener(RewardInterstitialAdPluginEvents.Loaded, (info: AdLoadInfo) => {
        this.pushDebugEvent('rewarded_interstitial', 'loaded', this.getActiveTrackedUnit('rewarded_interstitial'), this.describeLoadInfo(info));
      }),
      AdMob.addListener(RewardInterstitialAdPluginEvents.FailedToLoad, (error: AdMobError) => {
        this.pushDebugEvent('rewarded_interstitial', 'failed_to_load', this.getActiveTrackedUnit('rewarded_interstitial'), this.describeAdMobError(error));
        this.clearActiveTrackedUnit('rewarded_interstitial');
      }),
      AdMob.addListener(RewardInterstitialAdPluginEvents.Showed, () => {
        this.pushDebugEvent('rewarded_interstitial', 'showed', this.getActiveTrackedUnit('rewarded_interstitial'));
      }),
      AdMob.addListener(RewardInterstitialAdPluginEvents.Rewarded, (reward: AdMobRewardInterstitialItem) => {
        this.pushDebugEvent('rewarded_interstitial', 'rewarded', this.getActiveTrackedUnit('rewarded_interstitial'), this.describeRewardInterstitialItem(reward));
      }),
      AdMob.addListener(RewardInterstitialAdPluginEvents.FailedToShow, (error: AdMobError) => {
        this.pushDebugEvent('rewarded_interstitial', 'failed_to_show', this.getActiveTrackedUnit('rewarded_interstitial'), this.describeAdMobError(error));
        this.clearActiveTrackedUnit('rewarded_interstitial');
      }),
      AdMob.addListener(RewardInterstitialAdPluginEvents.Dismissed, () => {
        this.pushDebugEvent('rewarded_interstitial', 'dismissed', this.getActiveTrackedUnit('rewarded_interstitial'));
        this.clearActiveTrackedUnit('rewarded_interstitial');
      })
    ]);

    this.nativeListenerHandles.push(...handles);
    this.nativeListenersBound = true;
  }

  private async showAppOpenUnit(key: AdUnitKey): Promise<boolean> {
    if (this.provider === 'simulated-web') {
      return this.showSimulatedUnit(key);
    }

    await this.prepareSession();
    if (!this.canRequestAds()) {
      return false;
    }
    const unit = this.recordUnitView(key);
    this.pushDebugEvent('app_open', 'show_requested', key, `${unit.format} ${this.getAdUnitId(key)}`);

    try {
      const result = await LayerSweepAds.showAppOpen({
        adId: this.getAdUnitId(key),
        isTesting: this.isTestingEnabled(),
        npa: false
      });
      this.pushDebugEvent('app_open', result.shown ? 'shown' : 'not_shown', key, result.reason);
      return result.shown;
    } catch (error) {
      this.pushDebugEvent('app_open', 'show_failed', key, this.describeError(error));
      console.warn(`[AdManager] Failed Android app-open ad: ${key}`, error);
      return false;
    }
  }

  private async showInterstitialUnit(key: AdUnitKey): Promise<boolean> {
    if (this.provider === 'simulated-web') {
      return this.showSimulatedUnit(key);
    }

    await this.prepareSession();
    if (!this.canRequestAds()) {
      return false;
    }
    this.recordUnitView(key);
    this.setActiveTrackedUnit('interstitial', key);

    try {
      this.pushDebugEvent('interstitial', 'prepare_requested', key, this.getAdUnitId(key));
      const loadInfo = await AdMob.prepareInterstitial({
        adId: this.getAdUnitId(key),
        isTesting: this.isTestingEnabled(),
        immersiveMode: true
      });
      this.pushDebugEvent('interstitial', 'prepare_resolved', key, this.describeLoadInfo(loadInfo));
      this.pushDebugEvent('interstitial', 'show_requested', key);
      await AdMob.showInterstitial();
      return true;
    } catch (error) {
      this.pushDebugEvent('interstitial', 'request_failed', key, this.describeError(error));
      this.clearActiveTrackedUnit('interstitial');
      console.warn(`[AdManager] Failed Android interstitial ad: ${key}`, error);
      return false;
    }
  }

  private async showRewardedUnit(key: Extract<AdUnitKey, 'rewarded_continue' | 'rewarded_daily_bonus' | 'rewarded_extra_moves' | 'rewarded_hint'>): Promise<boolean> {
    if (this.provider === 'simulated-web') {
      return this.showSimulatedUnit(key);
    }

    await this.prepareSession();
    if (!this.canRequestAds()) {
      return false;
    }
    this.recordUnitView(key);
    this.setActiveTrackedUnit('rewarded', key);

    const options: RewardAdOptions = {
      adId: this.getAdUnitId(key),
      isTesting: this.isTestingEnabled(),
      immersiveMode: true
    };

    try {
      this.pushDebugEvent('rewarded', 'prepare_requested', key, options.adId);
      const loadInfo = await AdMob.prepareRewardVideoAd(options);
      this.pushDebugEvent('rewarded', 'prepare_resolved', key, this.describeLoadInfo(loadInfo));
      this.pushDebugEvent('rewarded', 'show_requested', key);
      const reward = await AdMob.showRewardVideoAd();
      this.pushDebugEvent('rewarded', 'show_resolved', key, this.describeRewardItem(reward));
      return true;
    } catch (error) {
      this.pushDebugEvent('rewarded', 'request_failed', key, this.describeError(error));
      this.clearActiveTrackedUnit('rewarded');
      console.warn(`[AdManager] Failed Android rewarded ad: ${key}`, error);
      return false;
    }
  }

  private async showRewardedInterstitialUnit(key: Extract<AdUnitKey, 'rewarded_interstitial_transition'>): Promise<boolean> {
    if (this.provider === 'simulated-web') {
      return this.showSimulatedUnit(key);
    }

    await this.prepareSession();
    if (!this.canRequestAds()) {
      return false;
    }
    this.recordUnitView(key);
    this.setActiveTrackedUnit('rewarded_interstitial', key);

    const options: RewardInterstitialAdOptions = {
      adId: this.getAdUnitId(key),
      isTesting: this.isTestingEnabled(),
      immersiveMode: true
    };

    try {
      this.pushDebugEvent('rewarded_interstitial', 'prepare_requested', key, options.adId);
      const loadInfo = await AdMob.prepareRewardInterstitialAd(options);
      this.pushDebugEvent('rewarded_interstitial', 'prepare_resolved', key, this.describeLoadInfo(loadInfo));
      this.pushDebugEvent('rewarded_interstitial', 'show_requested', key);
      const reward = await AdMob.showRewardInterstitialAd();
      this.pushDebugEvent('rewarded_interstitial', 'show_resolved', key, this.describeRewardInterstitialItem(reward));
      return true;
    } catch (error) {
      this.pushDebugEvent('rewarded_interstitial', 'request_failed', key, this.describeError(error));
      this.clearActiveTrackedUnit('rewarded_interstitial');
      console.warn(`[AdManager] Failed Android rewarded interstitial ad: ${key}`, error);
      return false;
    }
  }

  private showSimulatedUnit(key: AdUnitKey): boolean {
    const unit = this.recordUnitView(key);
    this.pushDebugEvent(this.getDebugFormatForUnit(key), 'simulated', key, unit.id);
    console.info(`[AdManager] Simulated ${unit.format} ad: ${key} (${unit.id})`);
    return true;
  }

  private async ensureInitialized(): Promise<void> {
    if (this.provider === 'simulated-web') {
      return;
    }

    if (!this.initializationPromise) {
      this.initializationPromise = this.initializeNativeAds();
    }

    return this.initializationPromise;
  }

  private async initializeNativeAds(): Promise<void> {
    await this.bindNativeListeners();
    const testingDevices = this.getTestingDeviceIds();
    const options: AdMobInitializationOptions = {
      initializeForTesting: this.isTestingEnabled(),
      testingDevices: testingDevices.length > 0 ? testingDevices : undefined
    };

    this.pushDebugEvent('consent', 'initialize_requested', null, this.isTestingEnabled() ? 'testing=true' : 'testing=false');
    await AdMob.initialize(options);
    this.pushDebugEvent('consent', 'initialize_completed', null);
  }

  private getBannerOptions(): BannerAdOptions {
    return {
      adId: this.getAdUnitId('banner_meta_menu'),
      adSize: BannerAdSize.ADAPTIVE_BANNER,
      position: BannerAdPosition.BOTTOM_CENTER,
      margin: 0,
      isTesting: this.isTestingEnabled()
    };
  }

  private isTestingEnabled(): boolean {
    if (!ENABLE_AD_TESTING_TOOLS) {
      return false;
    }

    if (typeof window === 'undefined') {
      return false;
    }

    return window.localStorage.getItem('admob_testing') === '1';
  }

  private async prepareNativeSession(): Promise<void> {
    await this.ensureInitialized();
    this.pushDebugEvent('consent', 'session_prepare_started', null);
    await this.refreshConsentInfoSafely(true);
  }

  private async refreshConsentInfo(showConsentForm: boolean): Promise<void> {
    const requestOptions = this.getConsentRequestOptions();
    this.pushDebugEvent(
      'consent',
      'request_started',
      null,
      showConsentForm ? 'show_form_if_required=true' : 'show_form_if_required=false'
    );
    let consentInfo = await AdMob.requestConsentInfo(requestOptions);
    this.pushDebugEvent('consent', 'request_resolved', null, this.describeConsentInfo(consentInfo));

    if (
      showConsentForm &&
      consentInfo.status === AdmobConsentStatus.REQUIRED &&
      consentInfo.isConsentFormAvailable
    ) {
      this.pushDebugEvent('consent', 'form_requested', null);
      consentInfo = await AdMob.showConsentForm();
      this.pushDebugEvent('consent', 'form_resolved', null, this.describeConsentInfo(consentInfo));
    }

    this.consentInfo = consentInfo;
  }

  private async refreshConsentInfoSafely(showConsentForm: boolean): Promise<boolean> {
    try {
      await this.refreshConsentInfo(showConsentForm);
      this.consentRefreshError = null;
      this.sessionPreparationState = 'success';
      return true;
    } catch (error) {
      this.consentInfo = null;
      this.consentRefreshError = this.describeError(error);
      this.sessionPreparationState = 'failed';
      this.pushDebugEvent('consent', 'request_failed', null, this.consentRefreshError);
      console.warn('[AdManager] Failed to refresh consent info', error);
      return false;
    }
  }

  private resetSessionPreparationState(): void {
    this.sessionPreparationPromise = null;
    this.sessionPreparationState = 'idle';
  }

  private getConsentRequestOptions(): AdmobConsentRequestOptions | undefined {
    if (!this.isTestingEnabled()) {
      return this.isUnderAgeOfConsentTagged()
        ? { tagForUnderAgeOfConsent: true }
        : undefined;
    }

    const testDeviceIdentifiers = this.getTestingDeviceIds();
    const debugGeography = this.getDebugGeographyValue();
    const requestOptions: AdmobConsentRequestOptions = {
      tagForUnderAgeOfConsent: this.isUnderAgeOfConsentTagged()
    };

    if (testDeviceIdentifiers.length > 0) {
      requestOptions.testDeviceIdentifiers = testDeviceIdentifiers;
    }

    if (testDeviceIdentifiers.length > 0 && debugGeography !== AdmobConsentDebugGeography.DISABLED) {
      requestOptions.debugGeography = debugGeography;
    }

    return requestOptions;
  }

  private canRequestAds(): boolean {
    return this.provider === 'simulated-web'
      || this.consentInfo?.canRequestAds === true
      || this.shouldAllowDebugAdsWithoutConsent();
  }

  private getTestingDeviceIds(): string[] {
    if (typeof window === 'undefined') {
      return [];
    }

    const raw = window.localStorage.getItem('admob_test_devices') ?? '';
    return raw
      .split(/[,\n\r\t ]+/)
      .map((value) => value.trim())
      .filter((value) => value.length > 0);
  }

  private isUnderAgeOfConsentTagged(): boolean {
    if (typeof window === 'undefined') {
      return false;
    }

    return window.localStorage.getItem('admob_under_age_of_consent') === '1';
  }

  private isConsentBypassForDebugEnabled(): boolean {
    if (typeof window === 'undefined') {
      return false;
    }

    return window.localStorage.getItem('admob_allow_test_ads_without_consent') === '1';
  }

  private getDebugGeographyValue(): AdmobConsentDebugGeography {
    const key = this.getDebugGeographyKey();
    if (key === 'DISABLED') {
      return AdmobConsentDebugGeography.DISABLED;
    }

    return AdmobConsentDebugGeography[key];
  }

  private getDebugGeographyKey(): keyof typeof AdmobConsentDebugGeography | 'DISABLED' {
    if (typeof window === 'undefined') {
      return 'DISABLED';
    }

    const raw = (window.localStorage.getItem('admob_debug_geography') ?? 'DISABLED').toUpperCase();

    if (raw === 'EEA' || raw === 'US' || raw === 'OTHER' || raw === 'NOT_EEA') {
      return raw as keyof typeof AdmobConsentDebugGeography;
    }

    return 'DISABLED';
  }

  private getConsentStatusLabel(): string {
    if (this.provider === 'simulated-web') {
      return this.i18n.localize('Web ads simulated');
    }

    if (this.shouldAllowDebugAdsWithoutConsent()) {
      return this.i18n.localize('Debug test ads ready');
    }

    if (this.consentRefreshError) {
      return this.i18n.localize('Consent check failed');
    }

    if (!this.consentInfo) {
      return this.i18n.localize('Consent pending');
    }

    if (this.consentInfo.canRequestAds) {
      return this.i18n.localize('Ads ready on Android');
    }

    switch (this.consentInfo.status) {
      case AdmobConsentStatus.REQUIRED:
        return this.i18n.localize('Consent required before ads');
      case AdmobConsentStatus.OBTAINED:
        return this.i18n.localize('Consent saved');
      case AdmobConsentStatus.NOT_REQUIRED:
        return this.i18n.localize('Consent not required');
      default:
        return this.i18n.localize('Consent info refreshing');
    }
  }

  private getTestingStatusLabel(): string {
    if (!this.isTestingEnabled()) {
      return '';
    }

    const deviceCount = this.getTestingDeviceIds().length;
    const geography = this.getDebugGeographyKey();
    const geographyLabel = geography === 'DISABLED' ? this.i18n.localize('auto geography') : geography;
    const unitLabel = this.shouldUseDemoAdUnits() ? this.i18n.localize('demo units') : this.i18n.localize('account units');
    return deviceCount > 0
      ? this.i18n.format('ads.testingStatusWithDevices', { count: deviceCount, geography: geographyLabel, units: unitLabel })
      : this.i18n.format('ads.testingStatusNoDevices', { geography: geographyLabel, units: unitLabel });
  }

  private getBannerFallbackLabel(): string {
    if (this.provider === 'simulated-web') {
      return this.i18n.localize('Android banner slot active in menu');
    }

    if (this.shouldAllowDebugAdsWithoutConsent()) {
      return this.i18n.localize('Android banner slot active in debug test mode');
    }

    if (this.consentRefreshError) {
      return this.i18n.localize('Ads unavailable while consent check is offline');
    }

    return this.canRequestAds() ? this.i18n.localize('Android banner slot active in menu') : this.i18n.localize('Ads waiting for consent');
  }

  private getNativeFallbackBadge(): string {
    if (this.provider === 'simulated-web') {
      return this.i18n.localize('Sponsored Offer');
    }

    if (this.shouldAllowDebugAdsWithoutConsent()) {
      return this.i18n.localize('Test Mode');
    }

    if (this.consentRefreshError) {
      return this.i18n.localize('Offline');
    }

    return this.canRequestAds() ? this.i18n.localize('Sponsored Offer') : this.i18n.localize('Privacy Setup');
  }

  private getNativeFallbackTitle(): string {
    if (this.shouldAllowDebugAdsWithoutConsent()) {
      return this.i18n.localize('Debug Test Ad Ready');
    }

    if (this.consentRefreshError) {
      return this.i18n.localize('Consent Check Failed');
    }

    if (this.canRequestAds()) {
      return this.i18n.localize('Stage Boost Offer');
    }

    return this.provider === 'android-native' ? this.i18n.localize('Consent Required') : this.i18n.localize('Fresh Start Tip');
  }

  private getNativeFallbackBody(): string {
    if (this.shouldAllowDebugAdsWithoutConsent()) {
      return this.i18n.localize('Debug mode is using Google demo ad units so emulator flows can be verified even when consent info cannot refresh on this device.');
    }

    if (this.canRequestAds()) {
      return this.i18n.localize('Android native ads render as an overlay on real devices.');
    }

    if (this.consentRefreshError) {
      return this.i18n.localize('The emulator could not reach Google services, so Android ads stay disabled until consent info can refresh.');
    }

    return this.provider === 'android-native'
      ? this.i18n.localize('Review consent choices once, then the Android banner and native placements can load.')
      : this.i18n.localize('Rewarded boosts stay ready when a board gets tight.');
  }

  private getNativeFallbackCta(): string {
    if (this.shouldAllowDebugAdsWithoutConsent()) {
      return this.i18n.localize('Test Ready');
    }

    if (this.consentRefreshError) {
      return this.i18n.localize('Retry Later');
    }

    if (this.provider === 'android-native' && !this.canRequestAds()) {
      return this.i18n.localize('Open Privacy');
    }

    return this.i18n.localize('Native Ready');
  }

  private getDebugFormatForUnit(key: AdUnitKey): AdLifecycleDebugEntry['format'] {
    switch (adMobManifest.units[key].format) {
      case 'app-open':
        return 'app_open';
      case 'rewarded-interstitial':
        return 'rewarded_interstitial';
      default:
        return adMobManifest.units[key].format;
    }
  }

  private describeConsentInfo(consentInfo: AdmobConsentInfo): string {
    return `status=${consentInfo.status} canRequestAds=${consentInfo.canRequestAds} formAvailable=${consentInfo.isConsentFormAvailable} privacy=${consentInfo.privacyOptionsRequirementStatus}`;
  }

  private describeLoadInfo(info: AdLoadInfo): string {
    return `adUnitId=${info.adUnitId}`;
  }

  private describeAdMobError(error: AdMobError): string {
    return `code=${error.code} message=${error.message}`;
  }

  private describeRewardItem(reward: AdMobRewardItem): string {
    return `type=${reward.type} amount=${reward.amount}`;
  }

  private describeRewardInterstitialItem(reward: AdMobRewardInterstitialItem): string {
    return `type=${reward.type} amount=${reward.amount}`;
  }

  private describeOverlayFrame(frame: OverlayFrame): string {
    return `x=${frame.x} y=${frame.y} w=${frame.width} h=${frame.height}`;
  }

  private getAdUnitId(key: AdUnitKey): string {
    if (this.shouldUseDemoAdUnits()) {
      return ANDROID_DEMO_AD_UNIT_IDS[key];
    }

    return adMobManifest.units[key].id;
  }

  private shouldUseDemoAdUnits(): boolean {
    return this.provider === 'android-native'
      && this.isTestingEnabled()
      && this.isConsentBypassForDebugEnabled();
  }

  private shouldSurfaceTestingLabel(): boolean {
    return ENABLE_AD_TESTING_TOOLS && this.provider === 'android-native' && this.isTestingEnabled();
  }

  private shouldEnableQaPanel(): boolean {
    return ENABLE_AD_TESTING_TOOLS && this.provider === 'android-native' && this.isTestingEnabled();
  }

  private shouldAllowDebugAdsWithoutConsent(): boolean {
    return this.shouldUseDemoAdUnits() && this.consentRefreshError !== null;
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
