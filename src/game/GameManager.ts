import { Container, Graphics } from 'pixi.js';
import { AdManager } from './AdManager';
import { AnimationManager } from './AnimationManager';
import { AudioManager } from './AudioManager';
import { DebugManager } from './DebugManager';
import { EffectManager } from './EffectManager';
import { LayerBoardManager } from './LayerBoardManager';
import { ProgressManager } from './ProgressManager';
import { StageManager } from './StageManager';
import { BOARD_FRAME, GAME_HEIGHT, GAME_WIDTH } from './core/config';
import { GameMode, StageData } from './core/types';
import { MENU_NATIVE_AD_FRAME } from './data/adLayout';
import type { AdPlacementDebugAction } from './data/adDebugPlacements';
import { stageManifest } from './data/stageManifest';
import { UIManager } from './UIManager';

const TRANSITION_REWARD_COINS = 20;
const SHOP_HINT_COST = 25;
const SHOP_EXTRA_MOVE_COST = 35;
const SHOP_CONTINUE_COST = 50;
const SHOP_FOCUS_PACK_COST = 55;
const SHOP_RECOVERY_PACK_COST = 70;
const HELP_STORAGE_KEY = 'layer-sweep-help-seen-v1';

export class GameManager {
  private readonly background = new Graphics();
  private readonly dangerOverlay = new Graphics();
  private readonly boardRoot = new Container();
  private readonly effectRoot = new Container();
  private readonly uiRoot = new Container();
  private readonly debugRoot = new Container();

  private readonly stageManager = new StageManager();
  private readonly progressManager = new ProgressManager(stageManifest.length);
  private readonly animationManager = new AnimationManager();
  private readonly adManager = new AdManager();
  private readonly effectManager = new EffectManager(this.effectRoot);
  private readonly debugManager = new DebugManager(this.debugRoot);
  private readonly boardManager = new LayerBoardManager(
    this.boardRoot,
    this.animationManager,
    this.effectManager,
    (message) => this.debugManager.log(message)
  );
  private readonly uiManager = new UIManager(this.uiRoot, GAME_WIDTH, GAME_HEIGHT, {
    onStartStage: (index) => {
      void this.startStage(index);
    },
    onRestart: () => {
      void this.restartStage();
    },
    onNextStage: () => {
      void this.nextStage();
    },
    onMenu: () => {
      this.showMenu();
    },
    onOpenHelp: () => {
      this.openHelpPanel(false);
    },
    onDismissHelp: () => {
      this.dismissHelpPanel();
    },
    onHint: () => {
      void this.requestHint();
    },
    onContinue: () => {
      void this.continueStage();
    },
    onExtraMoves: () => {
      void this.requestExtraMoves();
    },
    onToggleAudio: () => {
      this.toggleAudio();
    },
    onManagePrivacyOptions: () => {
      void this.showAdPrivacyOptions();
    },
    onClaimDailyReward: () => {
      void this.claimDailyReward();
    },
    onClaimTransitionReward: () => {
      void this.claimTransitionReward();
    },
    onBuyHintCharge: () => {
      this.buyHintCharge();
    },
    onBuyExtraMoveCharge: () => {
      this.buyExtraMoveCharge();
    },
    onBuyContinueCharge: () => {
      this.buyContinueCharge();
    },
    onBuyFocusPack: () => {
      this.buyFocusPack();
    },
    onBuyRecoveryPack: () => {
      this.buyRecoveryPack();
    },
    onRunAdPlacementTest: (action) => {
      void this.runAdPlacementTest(action);
    }
  });

  private currentStageIndex = 0;
  private currentStage: StageData | null = null;
  private mode: GameMode = 'boot';
  private elapsed = 0;
  private movesLeft = 0;
  private coins = 0;
  private continueUsed = false;
  private extraMovesUsed = false;
  private resultWasWin = false;
  private transitionRewardUsed = false;
  private autoHelpPending = false;
  private viewportMetrics = {
    sceneX: 0,
    sceneY: 0,
    scale: 1
  };

  constructor(private readonly root: Container, private readonly audioManager: AudioManager) {
    this.root.addChild(this.background, this.dangerOverlay, this.boardRoot, this.effectRoot, this.uiRoot, this.debugRoot);
    this.boardRoot.position.set(BOARD_FRAME.x, BOARD_FRAME.y);
    this.effectRoot.position.set(BOARD_FRAME.x, BOARD_FRAME.y);
    this.drawBackground();
    this.boardRoot.visible = false;
    this.effectRoot.visible = false;
    this.debugManager.toggle();
  }

  async init(): Promise<void> {
    this.mode = 'menu';
    this.autoHelpPending = this.shouldAutoShowHelp();
    this.uiManager.setAudioEnabled(this.audioManager.isEnabled());
    this.uiManager.setHintCount(this.progressManager.getSnapshot().hintCharges);
    this.showMenu();
    this.debugManager.log('Game booted');
    this.updateDebug();
    void this.primeAdsAfterBoot();
  }

  update(deltaSeconds: number): void {
    this.elapsed += deltaSeconds;
    this.animationManager.update(deltaSeconds);
    this.effectManager.update(deltaSeconds);
    this.boardManager.update(deltaSeconds, this.elapsed);
    this.uiManager.update(deltaSeconds);
    this.syncAudioState();
    this.updateBackgroundAccent();
    this.updateDebug();
  }

  async startStage(index: number): Promise<void> {
    if (!this.progressManager.isUnlocked(index)) {
      this.uiManager.showToast('Stage locked', 0xf1d7bd);
      this.debugManager.log(`Locked stage ${index + 1}`);
      this.updateDebug();
      return;
    }

    this.mode = 'loading';
    this.currentStageIndex = index;
    await this.adManager.hideMenuPlacements();
    this.progressManager.markStageOpened(index);
    this.currentStage = await this.stageManager.loadStage(index);
    this.movesLeft = this.currentStage.moves;
    this.coins = 0;
    this.continueUsed = false;
    this.extraMovesUsed = false;
    this.resultWasWin = false;
    this.transitionRewardUsed = false;

    this.boardManager.loadStage(this.currentStage);
    this.boardRoot.visible = true;
    this.effectRoot.visible = true;
    this.mode = 'playing';

    this.audioManager.enterStage(this.currentStageIndex, this.movesLeft <= 2);
    this.uiManager.setAudioEnabled(this.audioManager.isEnabled());
    this.uiManager.setHintCount(this.progressManager.getSnapshot().hintCharges);
    this.uiManager.hideResult();
    this.uiManager.showHud(
      this.currentStage.name,
      this.currentStage.description,
      this.currentStageIndex,
      this.stageManager.getStageCount()
    );
    this.uiManager.updateHud({
      movesLeft: this.movesLeft,
      goalRemaining: this.boardManager.getRemainingGoalCount(),
      totalGoals: this.boardManager.getTotalGoalCount(),
      coins: this.coins
    });
    this.uiManager.setExtraMovesState(true, false, this.progressManager.getSnapshot().extraMoveCharges > 0);

    this.debugManager.log(`Stage start ${this.currentStage.id}`);
    this.updateDebug();
  }

  async restartStage(): Promise<void> {
    if (this.currentStage) {
      await this.startStage(this.currentStageIndex);
    }
  }

  async nextStage(): Promise<void> {
    const nextIndex = this.currentStageIndex + 1;
    if (nextIndex < this.stageManager.getStageCount() && this.progressManager.isUnlocked(nextIndex)) {
      if (this.resultWasWin) {
        await this.adManager.showInterstitialStageBreak();
      }
      await this.startStage(nextIndex);
      return;
    }

    this.showMenu();
  }

  showMenu(): void {
    const progress = this.progressManager.getSnapshot();
    const dailyReward = this.progressManager.getDailyRewardStatus(this.getTodayKey());

    this.mode = 'menu';
    this.resultWasWin = false;
    this.boardRoot.visible = false;
    this.effectRoot.visible = false;
    this.audioManager.enterMenu();
    void this.adManager.showMenuPlacements(this.getMenuNativeOverlayFrame());
    this.uiManager.setAudioEnabled(this.audioManager.isEnabled());
    this.uiManager.setHintCount(progress.hintCharges);
    this.uiManager.showMenu(
      stageManifest.map((stage, index) => ({
        index,
        title: stage.title,
        flavor: stage.flavor,
        locked: !this.progressManager.isUnlocked(index),
        completed: progress.completedStageIds.includes(stage.id),
        recommended: index === progress.lastPlayedStageIndex && this.progressManager.isUnlocked(index),
        bestCoins: progress.bestCoinsByStage[stage.id],
        bestMovesLeft: progress.bestMovesLeftByStage[stage.id]
      })),
      {
        clearedCount: progress.completedStageIds.length,
        unlockedCount: progress.unlockedStageCount,
        totalCount: this.stageManager.getStageCount(),
        totalCoins: progress.totalCoins,
        hintCharges: progress.hintCharges,
        extraMoveCharges: progress.extraMoveCharges,
        continueCharges: progress.continueCharges,
        collectionCount: progress.collectedItemIds.length,
        dailyRewardLabel: this.getDailyRewardLabel(dailyReward.rewardCoins, dailyReward.rewardHints, dailyReward.claimable),
        dailyRewardClaimable: dailyReward.claimable,
        dailyRewardStreak: dailyReward.streak,
        shopHintCost: SHOP_HINT_COST,
        shopExtraMoveCost: SHOP_EXTRA_MOVE_COST,
        shopContinueCost: SHOP_CONTINUE_COST,
        shopFocusPackCost: SHOP_FOCUS_PACK_COST,
        shopRecoveryPackCost: SHOP_RECOVERY_PACK_COST,
        canBuyHintCharge: progress.totalCoins >= SHOP_HINT_COST,
        canBuyExtraMoveCharge: progress.totalCoins >= SHOP_EXTRA_MOVE_COST,
        canBuyContinueCharge: progress.totalCoins >= SHOP_CONTINUE_COST,
        canBuyFocusPack: progress.totalCoins >= SHOP_FOCUS_PACK_COST,
        canBuyRecoveryPack: progress.totalCoins >= SHOP_RECOVERY_PACK_COST
      },
      this.adManager.getMenuPlacements(progress, dailyReward)
    );
    if (this.autoHelpPending) {
      this.openHelpPanel(true);
    }
    this.debugManager.log('Menu opened');
    this.updateDebug();
  }

  handlePointer(gameX: number, gameY: number): void {
    if (this.mode !== 'playing' || !this.currentStage) {
      return;
    }

    if (
      gameX < BOARD_FRAME.x ||
      gameX > BOARD_FRAME.x + BOARD_FRAME.width ||
      gameY < BOARD_FRAME.y ||
      gameY > BOARD_FRAME.y + BOARD_FRAME.height
    ) {
      return;
    }

    const boardX = gameX - BOARD_FRAME.x;
    const boardY = gameY - BOARD_FRAME.y;
    const result = this.boardManager.handlePointer(boardX, boardY, this.elapsed);

    if (!result.success) {
      if (result.reason === 'locked') {
        this.uiManager.showToast('Still locked', 0xf6dbad);
      } else if (result.reason === 'obstacle') {
        this.uiManager.showToast('Blocked by a divider', 0xf2d7bd);
      } else if (result.reason === 'linked-blocked') {
        this.uiManager.showToast('Linked pair is not ready', 0xf1d7b6);
      }
      this.updateDebug();
      return;
    }

    this.movesLeft -= 1;
    this.coins += result.rewardCoins ?? 0;

    const newCollections = this.progressManager.recordCollectedItems(result.removedCollectibleIds ?? []);
    const chainLabel = result.chainSize && result.chainSize > 1 ? `Link x${result.chainSize}` : '';

    this.uiManager.updateHud({
      movesLeft: this.movesLeft,
      goalRemaining: this.boardManager.getRemainingGoalCount(),
      totalGoals: this.boardManager.getTotalGoalCount(),
      coins: this.coins,
      chainLabel
    });

    if (newCollections.length > 0) {
      const label = newCollections.length === 1
        ? `New keepsake: ${this.getObjectLabel(newCollections[0])}`
        : `New keepsakes +${newCollections.length}`;
      this.uiManager.showToast(label, 0xffefb6);
      this.debugManager.log(`Collection ${newCollections.join(', ')}`);
    } else if (chainLabel) {
      this.uiManager.showToast(chainLabel, 0xf6efbe);
    } else {
      this.uiManager.showToast('Clean move', 0xf4efdc);
    }

    if (this.boardManager.areGoalsComplete()) {
      const progressResult = this.progressManager.recordStageClear(
        this.currentStage.id,
        this.currentStageIndex,
        this.coins,
        this.movesLeft
      );
      const nextIndex = this.currentStageIndex + 1;
      const canNext = nextIndex < this.stageManager.getStageCount() && this.progressManager.isUnlocked(nextIndex);
      const unlockLabel = progressResult.newlyUnlockedStageIndex !== null
        ? ` ${this.stageManager.getStageLabel(progressResult.newlyUnlockedStageIndex)} unlocked.`
        : '';

      this.mode = 'result';
      this.resultWasWin = true;
      this.transitionRewardUsed = false;
      this.audioManager.enterResultClear();
      this.uiManager.showResult({
        win: true,
        title: 'Board Cleared',
        subtitle: `Finished with ${this.movesLeft} moves left and ${this.coins} run coins. Bank ${progressResult.progress.totalCoins}.${unlockLabel}`,
        canNext,
        canContinue: false,
        bonusActionLabel: canNext ? 'Ad Bonus +20C Next' : 'Ad Bonus +20C'
      });
      this.debugManager.log(`Stage clear ${this.currentStage.id}`);
      if (progressResult.newlyUnlockedStageIndex !== null) {
        this.debugManager.log(`Unlocked ${stageManifest[progressResult.newlyUnlockedStageIndex].id}`);
      }
    } else if (this.movesLeft <= 0) {
      this.mode = 'result';
      this.resultWasWin = false;
      const continueCharges = this.progressManager.getSnapshot().continueCharges;
      this.audioManager.enterResultFail();
      this.uiManager.showResult({
        win: false,
        title: 'Out of Moves',
        subtitle: continueCharges > 0
          ? 'Use a saved continue for 3 more moves or spend a saved hint on the retry.'
          : 'Use a continue for 3 more moves or spend a saved hint on the retry.',
        canNext: false,
        canContinue: !this.continueUsed,
        continueActionLabel: continueCharges > 0 ? 'Use Continue' : 'Ad +3 Moves'
      });
      this.debugManager.log('Stage failed');
    }

    this.updateDebug();
  }

  async requestHint(): Promise<void> {
    if (this.mode !== 'playing') {
      return;
    }

    const previewHintId = this.boardManager.peekHintTargetId();
    if (!previewHintId) {
      this.uiManager.showToast('No available hint', 0xf0ddc4);
      this.updateDebug();
      return;
    }

    let usedRewardedAd = false;
    let spendResult = this.progressManager.spendHintCharge();

    if (!spendResult.success) {
      if (!await this.adManager.showRewardedHint()) {
        return;
      }

      this.progressManager.grantHintCharges(1);
      spendResult = this.progressManager.spendHintCharge();
      usedRewardedAd = true;
    }

    const hintId = this.boardManager.applyHint(this.elapsed) ?? previewHintId;
    this.uiManager.setHintCount(spendResult.progress.hintCharges);
    this.uiManager.showToast(
      usedRewardedAd ? `Ad hint: ${this.getObjectLabel(hintId)}` : `Hint: ${this.getObjectLabel(hintId)}`,
      0xffe1a0
    );
    this.debugManager.log(`Hint ${hintId}`);
    this.updateDebug();
  }

  async continueStage(): Promise<void> {
    if (this.mode !== 'result' || this.continueUsed || !this.currentStage) {
      return;
    }

    const savedContinue = this.progressManager.spendContinueCharge();
    const usedSavedContinue = savedContinue.success;

    if (!usedSavedContinue) {
      if (!await this.adManager.showRewardedContinue()) {
        return;
      }
    }

    this.movesLeft += 3;
    this.continueUsed = true;
    this.mode = 'playing';
    this.audioManager.playContinueAndResume(this.currentStageIndex, this.movesLeft <= 2);
    this.uiManager.hideResult();
    this.uiManager.updateHud({
      movesLeft: this.movesLeft,
      goalRemaining: this.boardManager.getRemainingGoalCount(),
      totalGoals: this.boardManager.getTotalGoalCount(),
      coins: this.coins
    });
    this.uiManager.showToast(usedSavedContinue ? 'Saved continue +3 moves' : 'Ad continue +3 moves', 0xd8efc4);
    this.debugManager.log(usedSavedContinue ? 'Continue charge used' : 'Continue ad used');
    this.updateDebug();
  }

  async requestExtraMoves(): Promise<void> {
    if (this.mode !== 'playing' || !this.currentStage) {
      return;
    }

    if (this.extraMovesUsed) {
      this.uiManager.showToast('Extra moves already claimed', 0xf1ddc4);
      this.updateDebug();
      return;
    }

    const savedBoost = this.progressManager.spendExtraMoveCharge();
    const usedSavedBoost = savedBoost.success;

    if (!usedSavedBoost) {
      if (!await this.adManager.showRewardedExtraMoves()) {
        return;
      }
    }

    this.movesLeft += 2;
    this.extraMovesUsed = true;
    this.uiManager.setExtraMovesState(false, true, false);
    this.uiManager.updateHud({
      movesLeft: this.movesLeft,
      goalRemaining: this.boardManager.getRemainingGoalCount(),
      totalGoals: this.boardManager.getTotalGoalCount(),
      coins: this.coins
    });
    this.uiManager.showToast(usedSavedBoost ? 'Saved boost +2 moves' : 'Ad reward +2 moves', 0xd8efc4);
    this.debugManager.log(usedSavedBoost ? 'Extra move charge used' : 'Extra moves ad used');
    this.updateDebug();
  }

  toggleDebug(): void {
    this.debugManager.toggle();
    this.updateDebug();
  }

  toggleAudio(): void {
    const enabled = this.audioManager.toggleEnabled();
    this.uiManager.setAudioEnabled(enabled);
    this.uiManager.showToast(enabled ? 'Audio on' : 'Audio off', enabled ? 0xd9efda : 0xe8ddd2);
    this.debugManager.log(`Audio ${enabled ? 'enabled' : 'disabled'}`);
    this.updateDebug();
  }

  renderGameToText(): string {
    const progress = this.progressManager.getSnapshot();
    const dailyReward = this.progressManager.getDailyRewardStatus(this.getTodayKey());
    const audio = this.audioManager.getDebugState();
    const ad = this.adManager.getDebugState();
    const payload = {
      coordinateSystem: 'game origin top-left, board origin top-left, x right, y down',
      mode: this.mode,
      stageId: this.currentStage?.id ?? null,
      stageName: this.currentStage?.name ?? null,
      movesLeft: this.movesLeft,
      goalRemaining: this.boardManager.getRemainingGoalCount(),
      coins: this.coins,
      totalCoins: progress.totalCoins,
      hintCharges: progress.hintCharges,
      extraMoveCharges: progress.extraMoveCharges,
      continueCharges: progress.continueCharges,
      collectionCount: progress.collectedItemIds.length,
      dailyRewardClaimable: dailyReward.claimable,
      dailyRewardStreak: dailyReward.streak,
      unlockedStageCount: progress.unlockedStageCount,
      completedStageIds: progress.completedStageIds,
      lastPlayedStageIndex: progress.lastPlayedStageIndex,
      continueUsed: this.continueUsed,
      extraMovesUsed: this.extraMovesUsed,
      transitionRewardUsed: this.transitionRewardUsed,
      audioEnabled: audio.enabled,
      audioActivated: audio.userActivated,
      audioLoopTrack: audio.activeLoopTrack,
      audioCue: audio.activeCue,
      ad,
      helpPanelVisible: this.uiManager.isHelpPanelVisible(),
      firstRunHelpVisible: this.uiManager.isFirstRunHelpVisible(),
      clickableIds: this.boardManager.getClickableIds(),
      visibleObjects: this.boardManager.getVisibleSnapshots()
    };

    return JSON.stringify(payload);
  }

  getAudioDebugState(): string {
    return JSON.stringify(this.audioManager.getDebugState());
  }

  getAdDebugState(): string {
    return JSON.stringify(this.adManager.getDebugState());
  }

  async runAdPlacementTest(action: AdPlacementDebugAction): Promise<string> {
    let shown = false;

    switch (action) {
      case 'app_open_launch':
        shown = await this.adManager.showAppOpenLaunch();
        break;
      case 'rewarded_hint':
        shown = await this.adManager.showRewardedHint();
        break;
      case 'rewarded_continue':
        shown = await this.adManager.showRewardedContinue();
        break;
      case 'rewarded_extra_moves':
        shown = await this.adManager.showRewardedExtraMoves();
        break;
      case 'rewarded_daily_bonus':
        shown = await this.adManager.showRewardedDailyBonus();
        break;
      case 'interstitial_stage_break':
        shown = await this.adManager.showInterstitialStageBreak();
        break;
      case 'rewarded_interstitial_transition':
        shown = await this.adManager.showRewardedInterstitialTransition();
        break;
      default: {
        const exhaustiveCheck: never = action;
        throw new Error(`Unsupported ad debug action: ${exhaustiveCheck}`);
      }
    }

    this.updateDebug();
    return JSON.stringify({
      action,
      shown,
      ad: this.adManager.getDebugState()
    });
  }

  setViewportMetrics(sceneX: number, sceneY: number, scale: number): void {
    this.viewportMetrics = {
      sceneX,
      sceneY,
      scale
    };

    if (this.mode === 'menu') {
      void this.adManager.syncMenuPlacements(this.getMenuNativeOverlayFrame());
    }
  }

  async showAdPrivacyOptions(): Promise<void> {
    const opened = await this.adManager.showPrivacyOptions();

    if (!opened) {
      this.uiManager.showToast('Privacy options unavailable', 0xf1ddc4);
      this.updateDebug();
      return;
    }

    this.showMenu();
    this.uiManager.showToast('Privacy options updated', 0xd8efc4);
    this.debugManager.log('Privacy options reviewed');
    this.updateDebug();
  }

  openHelpPanel(firstRun = false): void {
    if (this.mode !== 'menu') {
      return;
    }

    this.uiManager.showHelpPanel(firstRun);
    this.debugManager.log(firstRun ? 'First-run help opened' : 'Help opened');
    this.updateDebug();
  }

  dismissHelpPanel(): void {
    if (!this.uiManager.isHelpPanelVisible()) {
      return;
    }

    this.uiManager.hideHelpPanel();
    this.autoHelpPending = false;
    this.markHelpSeen();
    this.debugManager.log('Help dismissed');
    this.updateDebug();
  }

  async resetAdConsentForDebug(): Promise<boolean> {
    const reset = await this.adManager.resetConsentForDebug();

    if (reset) {
      this.showMenu();
      this.uiManager.showToast('Consent reset for debug', 0xffefbb);
      this.debugManager.log('Consent reset');
      this.updateDebug();
    }

    return reset;
  }

  private async claimDailyReward(): Promise<void> {
    if (this.mode !== 'menu') {
      return;
    }

    const status = this.progressManager.getDailyRewardStatus(this.getTodayKey());
    if (!status.claimable) {
      this.uiManager.showToast('Daily reward already claimed', 0xf1ddc4);
      this.updateDebug();
      return;
    }

    if (!await this.adManager.showRewardedDailyBonus()) {
      return;
    }

    const claimResult = this.progressManager.claimDailyReward(this.getTodayKey());
    if (!claimResult.claimed) {
      this.uiManager.showToast('Daily reward already claimed', 0xf1ddc4);
      this.updateDebug();
      return;
    }

    this.showMenu();
    this.uiManager.showToast(
      `Daily reward +${claimResult.rewardCoins} coins${claimResult.rewardHints > 0 ? ` +${claimResult.rewardHints} hint` : ''}`,
      0xffefbb
    );
    this.debugManager.log(`Daily reward ${claimResult.rewardCoins}c ${claimResult.rewardHints}h`);
    this.updateDebug();
  }

  private async claimTransitionReward(): Promise<void> {
    if (this.mode !== 'result' || !this.currentStage || !this.resultWasWin || this.transitionRewardUsed) {
      return;
    }

    if (!await this.adManager.showRewardedInterstitialTransition()) {
      return;
    }

    this.transitionRewardUsed = true;
    this.progressManager.grantCoins(TRANSITION_REWARD_COINS);
    this.debugManager.log(`Transition reward ${TRANSITION_REWARD_COINS}c`);
    this.uiManager.showToast(`Ad bonus +${TRANSITION_REWARD_COINS} coins`, 0xffefbb);

    const nextIndex = this.currentStageIndex + 1;
    if (nextIndex < this.stageManager.getStageCount() && this.progressManager.isUnlocked(nextIndex)) {
      void this.startStage(nextIndex);
      return;
    }

    this.showMenu();
  }

  private buyHintCharge(): void {
    if (this.mode !== 'menu') {
      return;
    }

    const purchase = this.progressManager.purchaseHintCharge(SHOP_HINT_COST);
    if (!purchase.success) {
      this.uiManager.showToast('Need more coins for a hint', 0xf1ddc4);
      this.updateDebug();
      return;
    }

    this.showMenu();
    this.uiManager.showToast('Shop: +1 hint', 0xffefbb);
    this.debugManager.log(`Shop hint ${SHOP_HINT_COST}c`);
    this.updateDebug();
  }

  private buyExtraMoveCharge(): void {
    if (this.mode !== 'menu') {
      return;
    }

    const purchase = this.progressManager.purchaseExtraMoveCharge(SHOP_EXTRA_MOVE_COST);
    if (!purchase.success) {
      this.uiManager.showToast('Need more coins for +2 moves', 0xf1ddc4);
      this.updateDebug();
      return;
    }

    this.showMenu();
    this.uiManager.showToast('Shop: +2 moves boost stored', 0xffefbb);
    this.debugManager.log(`Shop moves ${SHOP_EXTRA_MOVE_COST}c`);
    this.updateDebug();
  }

  private buyContinueCharge(): void {
    if (this.mode !== 'menu') {
      return;
    }

    const purchase = this.progressManager.purchaseContinueCharge(SHOP_CONTINUE_COST);
    if (!purchase.success) {
      this.uiManager.showToast('Need more coins for a continue', 0xf1ddc4);
      this.updateDebug();
      return;
    }

    this.showMenu();
    this.uiManager.showToast('Shop: continue stored', 0xffefbb);
    this.debugManager.log(`Shop continue ${SHOP_CONTINUE_COST}c`);
    this.updateDebug();
  }

  private buyFocusPack(): void {
    if (this.mode !== 'menu') {
      return;
    }

    const purchase = this.progressManager.purchaseFocusPack(SHOP_FOCUS_PACK_COST);
    if (!purchase.success) {
      this.uiManager.showToast('Need more coins for the focus pack', 0xf1ddc4);
      this.updateDebug();
      return;
    }

    this.showMenu();
    this.uiManager.showToast('Shop: focus pack stocked', 0xffefbb);
    this.debugManager.log(`Shop focus pack ${SHOP_FOCUS_PACK_COST}c`);
    this.updateDebug();
  }

  private buyRecoveryPack(): void {
    if (this.mode !== 'menu') {
      return;
    }

    const purchase = this.progressManager.purchaseRecoveryPack(SHOP_RECOVERY_PACK_COST);
    if (!purchase.success) {
      this.uiManager.showToast('Need more coins for the recovery pack', 0xf1ddc4);
      this.updateDebug();
      return;
    }

    this.showMenu();
    this.uiManager.showToast('Shop: recovery pack stocked', 0xffefbb);
    this.debugManager.log(`Shop recovery pack ${SHOP_RECOVERY_PACK_COST}c`);
    this.updateDebug();
  }

  private async primeAdsAfterBoot(): Promise<void> {
    try {
      await this.adManager.prepareSession();

      if (this.mode === 'menu') {
        await this.adManager.showAppOpenLaunch();
      }

      if (this.mode === 'menu') {
        this.showMenu();
        this.debugManager.log('Ad session ready');
      }
    } catch (error) {
      this.debugManager.log(`Ad session skipped: ${error instanceof Error ? error.message : String(error)}`);
    }

    this.updateDebug();
  }

  private syncAudioState(): void {
    if (this.mode === 'playing' && this.currentStage) {
      this.audioManager.syncStageLoop(this.currentStageIndex, this.movesLeft <= 2);
    }
  }

  private updateDebug(): void {
    const progress = this.progressManager.getSnapshot();
    const dailyReward = this.progressManager.getDailyRewardStatus(this.getTodayKey());
    const audio = this.audioManager.getDebugState();
    const ad = this.adManager.getDebugState();
    const visibleObjects = this.boardManager.getVisibleSnapshots();
    const snapshot = [
      `mode: ${this.mode}`,
      `stage: ${this.currentStage?.id ?? 'none'}`,
      `movesLeft: ${this.movesLeft}`,
      `goalRemaining: ${this.boardManager.getRemainingGoalCount()}`,
      `coins: ${this.coins}`,
      `meta: bank ${progress.totalCoins}, hints ${progress.hintCharges}, boosts ${progress.extraMoveCharges}, continues ${progress.continueCharges}, keepsakes ${progress.collectedItemIds.length}, daily ${dailyReward.claimable ? 'ready' : 'claimed'}`,
      `progress: ${progress.completedStageIds.length}/${this.stageManager.getStageCount()} clear, ${progress.unlockedStageCount} unlocked`,
      `ads: launch ${ad.launchShown ? 'shown' : ad.launchAttempted ? 'attempted' : 'pending'}, last ${ad.lastShownUnit ?? 'none'}, units ${ad.configuredUnitCount}`,
      `help: ${this.uiManager.isHelpPanelVisible() ? (this.uiManager.isFirstRunHelpVisible() ? 'first-run' : 'open') : 'hidden'}`,
      `audio: ${audio.enabled ? 'on' : 'off'} / ${audio.userActivated ? 'ready' : 'locked'} / ${audio.activeLoopTrack ?? 'none'} / cue ${audio.activeCue ?? 'none'}`,
      `clickable: ${this.boardManager.getClickableIds().join(', ') || 'none'}`,
      `visible: ${visibleObjects.map((item) => `${item.id}${item.locked ? '(L)' : ''}`).join(', ') || 'none'}`
    ].join('\n');

    this.debugManager.update(snapshot);
  }

  private drawBackground(): void {
    this.background.clear();
    this.background.beginFill(0xf5ecda, 1);
    this.background.drawRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
    this.background.endFill();

    this.background.beginFill(0xfff6e9, 0.9);
    this.background.drawRoundedRect(24, 24, GAME_WIDTH - 48, GAME_HEIGHT - 48, 42);
    this.background.endFill();

    this.background.beginFill(0xe3d9c8, 0.75);
    this.background.drawCircle(580, 184, 160);
    this.background.drawCircle(120, 1120, 190);
    this.background.endFill();

    this.background.beginFill(0xd8e6dd, 0.5);
    this.background.drawRoundedRect(42, 236, GAME_WIDTH - 84, 830, 48);
    this.background.endFill();
  }

  private updateBackgroundAccent(): void {
    this.dangerOverlay.clear();

    if (this.mode !== 'playing') {
      return;
    }

    const dangerAlpha = this.movesLeft <= 2 ? 0.18 + Math.sin(this.elapsed * 8) * 0.04 : 0;
    this.dangerOverlay.beginFill(0xc97d6a, Math.max(0, dangerAlpha));
    this.dangerOverlay.drawRoundedRect(34, 210, GAME_WIDTH - 68, 880, 44);
    this.dangerOverlay.endFill();
  }

  private getDailyRewardLabel(rewardCoins: number, rewardHints: number, claimable: boolean): string {
    if (!claimable) {
      return 'Daily Claimed';
    }

    return rewardHints > 0 ? `Ad +${rewardCoins}C +${rewardHints}H` : `Ad +${rewardCoins}C`;
  }

  private getObjectLabel(id: string): string {
    return this.currentStage?.objects.find((item) => item.id === id)?.label ?? id;
  }

  private getTodayKey(): string {
    const date = new Date();
    const year = date.getFullYear();
    const month = `${date.getMonth() + 1}`.padStart(2, '0');
    const day = `${date.getDate()}`.padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  private shouldAutoShowHelp(): boolean {
    if (this.hasSeenHelp()) {
      return false;
    }

    const progress = this.progressManager.getSnapshot();
    return (
      progress.completedStageIds.length === 0
      && progress.lastPlayedStageIndex === 0
      && progress.totalCoins === 0
      && progress.collectedItemIds.length === 0
    );
  }

  private hasSeenHelp(): boolean {
    if (typeof window === 'undefined' || !window.localStorage) {
      return true;
    }

    try {
      return window.localStorage.getItem(HELP_STORAGE_KEY) === '1';
    } catch {
      return true;
    }
  }

  private markHelpSeen(): void {
    if (typeof window === 'undefined' || !window.localStorage) {
      return;
    }

    try {
      window.localStorage.setItem(HELP_STORAGE_KEY, '1');
    } catch {
      // Ignore storage failures so menu flow remains usable.
    }
  }

  private getMenuNativeOverlayFrame() {
    const { sceneX, sceneY, scale } = this.viewportMetrics;

    return {
      x: Math.round(sceneX + MENU_NATIVE_AD_FRAME.x * scale),
      y: Math.round(sceneY + MENU_NATIVE_AD_FRAME.y * scale),
      width: Math.round(MENU_NATIVE_AD_FRAME.width * scale),
      height: Math.round(MENU_NATIVE_AD_FRAME.height * scale)
    };
  }
}
