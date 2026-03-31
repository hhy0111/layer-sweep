import { Capacitor } from '@capacitor/core';
import { Application, Assets, Container } from 'pixi.js';
import { AudioManager } from './AudioManager';
import { GameManager } from './GameManager';
import { InputManager } from './InputManager';
import { GAME_HEIGHT, GAME_WIDTH } from './core/config';
import { allImportedAssetUrls } from './data/assetManifest';
import { AD_PLACEMENT_DEBUG_ACTIONS, type AdPlacementDebugAction } from './data/adDebugPlacements';
import { LayerSweepAds } from './platform/layerSweepAdsPlugin';
import {
  ENABLE_AD_TESTING_TOOLS,
  ENABLE_INTERNAL_DEBUG_TOOLS,
  ENABLE_WEB_AUTOMATION_HOOKS,
  IS_SHIPPING_NATIVE_BUILD
} from './runtimeConfig';

export class GameApp {
  private app!: Application;
  private scene = new Container();
  private audioManager!: AudioManager;
  private gameManager!: GameManager;
  private inputManager!: InputManager;
  private frameHandle = 0;
  private lastFrameTime = 0;
  private automationPollHandle: number | null = null;
  private automationCheckInFlight = false;

  constructor(private readonly rootElement: HTMLElement) {}

  async init(): Promise<void> {
    await this.configureAndroidRuntimeEnvironment();
    this.reportBootStage('create-application');
    const isNativeAndroid = this.isNativeAndroid();
    const resolution = this.getPreferredResolution();
    this.app = new Application({
      width: GAME_WIDTH,
      height: GAME_HEIGHT,
      backgroundColor: 0xefe8d9,
      backgroundAlpha: isNativeAndroid ? 1 : 0,
      antialias: !isNativeAndroid,
      autoDensity: true,
      resolution,
      useContextAlpha: isNativeAndroid ? false : undefined,
      powerPreference: isNativeAndroid ? 'low-power' : 'default'
    });

    this.app.ticker.stop();
    this.rootElement.appendChild(this.app.view as HTMLCanvasElement);
    this.app.stage.addChild(this.scene);

    this.reportBootStage('load-assets');
    await Assets.load(allImportedAssetUrls);

    this.reportBootStage('assets-ready');
    this.audioManager = new AudioManager();
    this.gameManager = new GameManager(this.scene, this.audioManager);
    this.inputManager = new InputManager({
      onUserGesture: () => this.audioManager.handleUserGesture(),
      onToggleDebug: () => this.gameManager.toggleDebug(),
      onRestart: () => {
        void this.gameManager.restartStage();
      },
      onMenu: () => this.gameManager.showMenu(),
      onHint: () => {
        void this.gameManager.requestHint();
      },
      onToggleAudio: () => this.gameManager.toggleAudio(),
      onManagePrivacyOptions: () => {
        void this.gameManager.showAdPrivacyOptions();
      },
      onRunAdPlacementTest: (placement: AdPlacementDebugAction) => {
        void this.gameManager.runAdPlacementTest(placement);
      },
      isAdPlacementTestInputEnabled: () => ENABLE_AD_TESTING_TOOLS && window.localStorage.getItem('admob_testing') === '1',
      onFullscreen: () => {
        void this.toggleFullscreen();
      }
    });

    this.bindPointerInput();
    window.addEventListener('resize', this.onResize);
    window.addEventListener('fullscreenchange', this.onResize);
    this.resize();

    this.reportBootStage('game-manager-init');
    await this.gameManager.init();

    this.reportBootStage('hooks-ready');
    if (ENABLE_WEB_AUTOMATION_HOOKS) {
      window.render_game_to_text = () => this.gameManager.renderGameToText();
      window.advanceTime = (ms: number) => this.advanceTime(ms);
      window.__LAYER_PUZZLE__ = this;
    }
    if (ENABLE_INTERNAL_DEBUG_TOOLS) {
      window.render_audio_debug = () => this.gameManager.getAudioDebugState();
      window.render_ad_debug = () => this.gameManager.getAdDebugState();
      window.render_billing_debug = () => this.gameManager.getBillingDebugState();
    }
    if (ENABLE_AD_TESTING_TOOLS) {
      window.run_ad_placement_test = (placement: AdPlacementDebugAction) => this.gameManager.runAdPlacementTest(placement);
      window.show_ad_privacy_options = () => this.gameManager.showAdPrivacyOptions();
      window.reset_admob_consent = () => this.gameManager.resetAdConsentForDebug();
      window.set_admob_debug_config = (config) => {
        this.applyAdMobDebugConfig(config);
        return this.gameManager.getAdDebugState();
      };
      window.__AD_MOB_DEBUG_CONFIG__ = this.readAdMobDebugConfig();
      this.startPendingAdPlacementAutomationPolling();
    }

    this.reportBootStage('loop-start');
    this.lastFrameTime = performance.now();
    this.startLoop();
    this.reportBootStage('ready');
  }

  private readonly onResize = (): void => {
    this.resize();
  };

  private startLoop(): void {
    const targetFrameDurationMs = this.getTargetFrameDurationMs();

    const tick = (timestamp: number): void => {
      const elapsedMs = timestamp - this.lastFrameTime;
      if (elapsedMs < targetFrameDurationMs) {
        this.frameHandle = window.requestAnimationFrame(tick);
        return;
      }

      const deltaSeconds = Math.min(0.05, elapsedMs / 1000 || 0.016);
      this.lastFrameTime = timestamp;
      this.gameManager.update(deltaSeconds);
      this.render();
      this.frameHandle = window.requestAnimationFrame(tick);
    };

    this.frameHandle = window.requestAnimationFrame(tick);
  }

  private advanceTime(milliseconds: number): void {
    const fixedStep = 1000 / 60;
    const steps = Math.max(1, Math.round(milliseconds / fixedStep));

    for (let index = 0; index < steps; index += 1) {
      this.gameManager.update(fixedStep / 1000);
    }

    this.render();
  }

  private render(): void {
    this.app.renderer.render(this.app.stage);
  }

  private resize(): void {
    const width = window.innerWidth;
    const height = window.innerHeight;
    this.app.renderer.resize(width, height);

    const scale = Math.min(width / GAME_WIDTH, height / GAME_HEIGHT);
    this.scene.scale.set(scale);
    this.scene.position.set((width - GAME_WIDTH * scale) / 2, (height - GAME_HEIGHT * scale) / 2);
    this.gameManager.setViewportMetrics(this.scene.x, this.scene.y, scale);
  }

  private bindPointerInput(): void {
    this.app.stage.eventMode = 'static';
    this.app.stage.hitArea = this.app.screen;
    this.app.stage.on('pointerdown', (event) => {
      this.audioManager.handleUserGesture();
      const point = this.scene.toLocal(event.global);
      this.gameManager.handlePointer(point.x, point.y);
    });
  }

  private getPreferredResolution(): number {
    const deviceResolution = window.devicePixelRatio || 1;

    if (this.isNativeAndroid()) {
      if (this.isAndroidEmulatorRuntime()) {
        return Math.min(0.85, deviceResolution);
      }

      return Math.min(0.85, deviceResolution);
    }

    return Math.min(2, deviceResolution);
  }

  private getTargetFrameDurationMs(): number {
    if (this.isNativeAndroid()) {
      return this.isAndroidEmulatorRuntime() ? 1000 / 20 : 1000 / 30;
    }

    return 1000 / 60;
  }

  private isNativeAndroid(): boolean {
    return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
  }

  private isAndroidEmulatorRuntime(): boolean {
    if (!this.isNativeAndroid()) {
      return false;
    }

    try {
      return window.localStorage.getItem('android_runtime_is_emulator') === '1';
    } catch {
      return false;
    }
  }

  private async toggleFullscreen(): Promise<void> {
    if (document.fullscreenElement) {
      await document.exitFullscreen();
      return;
    }

    if (this.rootElement.requestFullscreen) {
      await this.rootElement.requestFullscreen();
    }
  }

  private applyAdMobDebugConfig(config: Partial<AdMobDebugConfig>): void {
    if (!ENABLE_AD_TESTING_TOOLS) {
      return;
    }

    const current = this.readAdMobDebugConfig();
    const next = {
      ...current,
      ...config
    };

    window.localStorage.setItem('admob_testing', next.testing ? '1' : '0');
    if (next.testing) {
      window.localStorage.removeItem('admob_testing_force_off');
    } else {
      window.localStorage.setItem('admob_testing_force_off', '1');
    }
    window.localStorage.setItem('admob_test_devices', next.testDevices.join(','));
    window.localStorage.setItem('admob_debug_geography', next.debugGeography);
    window.localStorage.setItem('admob_under_age_of_consent', next.underAgeOfConsent ? '1' : '0');
    window.localStorage.setItem('admob_allow_test_ads_without_consent', next.allowTestAdsWithoutConsent ? '1' : '0');
    window.location.reload();
  }

  private readAdMobDebugConfig(): AdMobDebugConfig {
    if (!ENABLE_AD_TESTING_TOOLS) {
      return {
        testing: false,
        testDevices: [],
        debugGeography: 'DISABLED',
        underAgeOfConsent: false,
        allowTestAdsWithoutConsent: false
      };
    }

    const testDevices = (window.localStorage.getItem('admob_test_devices') ?? '')
      .split(/[,\n\r\t ]+/)
      .map((value) => value.trim())
      .filter((value) => value.length > 0);
    const debugGeographyRaw = (window.localStorage.getItem('admob_debug_geography') ?? 'DISABLED').toUpperCase();
    const debugGeography = debugGeographyRaw === 'EEA' || debugGeographyRaw === 'US' || debugGeographyRaw === 'OTHER'
      ? debugGeographyRaw
      : 'DISABLED';

    return {
      testing: window.localStorage.getItem('admob_testing') === '1',
      testDevices,
      debugGeography,
      underAgeOfConsent: window.localStorage.getItem('admob_under_age_of_consent') === '1',
      allowTestAdsWithoutConsent: window.localStorage.getItem('admob_allow_test_ads_without_consent') === '1'
    };
  }

  private reportBootStage(stage: string): void {
    window.__BOOT_STAGE__ = stage;
    console.info(`[boot] ${stage}`);
  }

  private async configureAndroidRuntimeEnvironment(): Promise<void> {
    if (!(Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android')) {
      return;
    }

    try {
      const environment = await LayerSweepAds.getEnvironment();
      window.localStorage.setItem('android_runtime_is_emulator', environment.isEmulator ? '1' : '0');

      if (IS_SHIPPING_NATIVE_BUILD) {
        this.clearAdMobDebugOverrides();
        return;
      }

      if (window.localStorage.getItem('admob_testing_force_off') === '1') {
        return;
      }

      if (!ENABLE_AD_TESTING_TOOLS || (!environment.isDebugBuild && !environment.isEmulator)) {
        return;
      }

      if (window.localStorage.getItem('admob_testing') !== '1') {
        window.localStorage.setItem('admob_testing', '1');
      }

      if (window.localStorage.getItem('admob_allow_test_ads_without_consent') === null) {
        window.localStorage.setItem('admob_allow_test_ads_without_consent', '1');
      }

      console.info(
        `[ads] auto-enabled testing mode debug=${environment.isDebugBuild} emulator=${environment.isEmulator}`
      );
    } catch (error) {
      console.warn('[ads] Failed to read Android ads environment', error);
    }
  }

  private clearAdMobDebugOverrides(): void {
    [
      'admob_testing',
      'admob_testing_force_off',
      'admob_test_devices',
      'admob_debug_geography',
      'admob_under_age_of_consent',
      'admob_allow_test_ads_without_consent'
    ].forEach((key) => {
      window.localStorage.removeItem(key);
    });
  }

  private startPendingAdPlacementAutomationPolling(): void {
    if (!ENABLE_AD_TESTING_TOOLS) {
      return;
    }

    if (!(Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android')) {
      return;
    }

    if (this.automationPollHandle !== null) {
      return;
    }

    void this.consumePendingAdPlacementAutomation();
    this.automationPollHandle = window.setInterval(() => {
      void this.consumePendingAdPlacementAutomation();
    }, 1500);
  }

  private async consumePendingAdPlacementAutomation(): Promise<void> {
    if (!ENABLE_AD_TESTING_TOOLS) {
      return;
    }

    if (!(Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android')) {
      return;
    }

    if (this.automationCheckInFlight) {
      return;
    }

    this.automationCheckInFlight = true;
    try {
      const { placement } = await LayerSweepAds.consumePendingAutomationPlacement();
      if (!placement || !this.isAdPlacementDebugAction(placement)) {
        return;
      }

      console.info(`[ads] pending automation placement ${placement}`);
      void this.gameManager.runAdPlacementTest(placement);
    } catch (error) {
      console.warn('[ads] Failed to consume pending automation placement', error);
    } finally {
      this.automationCheckInFlight = false;
    }
  }

  private isAdPlacementDebugAction(value: string): value is AdPlacementDebugAction {
    return (AD_PLACEMENT_DEBUG_ACTIONS as readonly string[]).includes(value);
  }
}
