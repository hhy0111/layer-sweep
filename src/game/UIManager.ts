import { Container, Graphics, Text, TextStyle } from 'pixi.js';
import type { MenuAdSnapshot } from './AdManager';
import { MENU_NATIVE_AD_FRAME } from './data/adLayout';
import { AD_PLACEMENT_DEBUG_ACTIONS, AD_PLACEMENT_DEBUG_LABELS, type AdPlacementDebugAction } from './data/adDebugPlacements';

interface StageCardData {
  index: number;
  title: string;
  flavor: string;
  locked: boolean;
  completed: boolean;
  recommended: boolean;
  bestCoins?: number;
  bestMovesLeft?: number;
}

interface MenuSummaryData {
  clearedCount: number;
  totalCount: number;
  unlockedCount: number;
  totalCoins: number;
  hintCharges: number;
  extraMoveCharges: number;
  continueCharges: number;
  collectionCount: number;
  dailyRewardLabel: string;
  dailyRewardClaimable: boolean;
  dailyRewardStreak: number;
  shopHintCost: number;
  shopExtraMoveCost: number;
  shopContinueCost: number;
  shopFocusPackCost: number;
  shopRecoveryPackCost: number;
  canBuyHintCharge: boolean;
  canBuyExtraMoveCharge: boolean;
  canBuyContinueCharge: boolean;
  canBuyFocusPack: boolean;
  canBuyRecoveryPack: boolean;
}

interface HudSnapshot {
  movesLeft: number;
  goalRemaining: number;
  totalGoals: number;
  coins: number;
  chainLabel?: string;
}

interface ResultSnapshot {
  win: boolean;
  title: string;
  subtitle: string;
  canNext: boolean;
  canContinue: boolean;
  bonusActionLabel?: string;
  continueActionLabel?: string;
}

interface HelpOverlayState {
  firstRun: boolean;
}

interface UIActions {
  onStartStage: (index: number) => void;
  onRestart: () => void;
  onNextStage: () => void;
  onMenu: () => void;
  onOpenHelp: () => void;
  onDismissHelp: () => void;
  onHint: () => void;
  onContinue: () => void;
  onExtraMoves: () => void;
  onToggleAudio: () => void;
  onManagePrivacyOptions: () => void;
  onClaimDailyReward: () => void;
  onClaimTransitionReward: () => void;
  onBuyHintCharge: () => void;
  onBuyExtraMoveCharge: () => void;
  onBuyContinueCharge: () => void;
  onBuyFocusPack: () => void;
  onBuyRecoveryPack: () => void;
  onRunAdPlacementTest: (action: AdPlacementDebugAction) => void;
}

class UIButton {
  readonly container = new Container();
  private readonly background = new Graphics();
  private readonly label: Text;
  private enabled = true;
  private readonly width: number;
  private readonly height: number;
  private fill: number;

  constructor(
    x: number,
    y: number,
    width: number,
    height: number,
    text: string,
    fill: number,
    onTap: () => void,
    small = false
  ) {
    this.width = width;
    this.height = height;
    this.fill = fill;
    this.label = new Text(
      text,
      new TextStyle({
        fontFamily: 'Trebuchet MS',
        fontSize: small ? 22 : 30,
        fill: 0xfef8ea,
        fontWeight: 'bold',
        align: 'center'
      })
    );

    this.container.position.set(x, y);
    this.container.eventMode = 'static';
    this.container.cursor = 'pointer';
    this.container.addChild(this.background, this.label);
    this.label.anchor.set(0.5);
    this.label.position.set(width / 2, height / 2 - 1);
    this.redraw();

    this.container.on('pointertap', () => {
      if (this.enabled) {
        onTap();
      }
    });
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    this.container.alpha = enabled ? 1 : 0.52;
    this.container.cursor = enabled ? 'pointer' : 'default';
  }

  setText(text: string): void {
    this.label.text = text;
  }

  setFill(fill: number): void {
    this.fill = fill;
    this.redraw();
  }

  setPosition(x: number, y: number): void {
    this.container.position.set(x, y);
  }

  private redraw(): void {
    this.background.clear();
    this.background.beginFill(this.fill, 1);
    this.background.drawRoundedRect(0, 0, this.width, this.height, 22);
    this.background.endFill();
    this.background.lineStyle(4, 0xffffff, 0.3);
    this.background.drawRoundedRect(4, 4, this.width - 8, this.height - 8, 18);
  }
}

export class UIManager {
  private static readonly MENU_PAGE_SIZE = 5;

  private readonly menuLayer = new Container();
  private readonly hudLayer = new Container();
  private readonly resultLayer = new Container();
  private readonly qaLayer = new Container();
  private readonly shopLayer = new Container();
  private readonly helpLayer = new Container();
  private readonly toastLayer = new Container();
  private readonly controlLayer = new Container();

  private readonly stageText = new Text('', new TextStyle({
    fontFamily: 'Trebuchet MS',
    fontSize: 34,
    fill: 0x32424f,
    fontWeight: 'bold'
  }));
  private readonly subtitleText = new Text('', new TextStyle({
    fontFamily: 'Trebuchet MS',
    fontSize: 20,
    fill: 0x6f766d,
    wordWrap: true,
    wordWrapWidth: 360
  }));
  private readonly movesText = new Text('', new TextStyle({
    fontFamily: 'Trebuchet MS',
    fontSize: 26,
    fill: 0x32424f,
    fontWeight: 'bold'
  }));
  private readonly goalsText = new Text('', new TextStyle({
    fontFamily: 'Trebuchet MS',
    fontSize: 24,
    fill: 0x32424f,
    fontWeight: 'bold'
  }));
  private readonly coinsText = new Text('', new TextStyle({
    fontFamily: 'Trebuchet MS',
    fontSize: 24,
    fill: 0x7a6431,
    fontWeight: 'bold'
  }));
  private readonly chainText = new Text('', new TextStyle({
    fontFamily: 'Trebuchet MS',
    fontSize: 28,
    fill: 0xf5f0d6,
    fontWeight: 'bold'
  }));
  private readonly toastText = new Text('', new TextStyle({
    fontFamily: 'Trebuchet MS',
    fontSize: 28,
    fill: 0xfaf3e5,
    fontWeight: 'bold'
  }));

  private readonly audioButton: UIButton;
  private readonly helpButton: UIButton;
  private readonly privacyButton: UIButton;
  private readonly adQaButton: UIButton;
  private readonly hintButton: UIButton;
  private readonly restartButton: UIButton;
  private readonly extraMovesButton: UIButton;
  private toastTimer = 0;
  private menuCards: StageCardData[] = [];
  private menuSummary: MenuSummaryData | null = null;
  private menuAds: MenuAdSnapshot | null = null;
  private menuPage = 0;
  private adQaPanelVisible = false;
  private shopPanelVisible = false;
  private helpOverlayState: HelpOverlayState | null = null;

  constructor(
    private readonly root: Container,
    private readonly width: number,
    private readonly height: number,
    private readonly actions: UIActions
  ) {
    this.root.addChild(
      this.menuLayer,
      this.hudLayer,
      this.resultLayer,
      this.qaLayer,
      this.shopLayer,
      this.helpLayer,
      this.toastLayer,
      this.controlLayer
    );

    this.buildHud();

    this.chainText.anchor.set(1, 0.5);
    this.chainText.position.set(this.width - 30, 184);
    this.hudLayer.addChild(this.chainText);

    this.toastText.anchor.set(0.5);
    this.toastText.position.set(this.width / 2, this.height - 118);
    this.toastLayer.addChild(this.toastText);
    this.toastLayer.visible = false;

    this.audioButton = new UIButton(this.width - 360, 78, 106, 58, 'Audio On', 0x6e8ba8, this.actions.onToggleAudio, true);
    this.helpButton = new UIButton(82, 78, 96, 58, 'Help', 0x8b7b69, this.actions.onOpenHelp, true);
    this.privacyButton = new UIButton(this.width - 266, 78, 112, 58, 'Privacy', 0x8b7b69, this.actions.onManagePrivacyOptions, true);
    this.adQaButton = new UIButton(this.width - 386, 78, 108, 58, 'Ads QA', 0x94664d, () => {
      this.toggleAdQaPanel();
    }, true);
    this.hintButton = new UIButton(this.width - 246, 78, 102, 58, 'Hint 0', 0x7bb39a, this.actions.onHint, true);
    this.restartButton = new UIButton(this.width - 126, 78, 96, 58, 'Retry', 0xbc8672, this.actions.onRestart, true);
    this.extraMovesButton = new UIButton(this.width / 2 - 96, this.height - 170, 192, 58, 'Ad +2 Moves', 0xb59059, this.actions.onExtraMoves, true);
    this.extraMovesButton.container.visible = false;
    this.helpButton.container.visible = false;
    this.privacyButton.container.visible = false;
    this.adQaButton.container.visible = false;
    this.controlLayer.addChild(this.helpButton.container, this.adQaButton.container, this.privacyButton.container, this.audioButton.container);
    this.hudLayer.addChild(this.hintButton.container, this.restartButton.container, this.extraMovesButton.container);
  }

  setAudioEnabled(enabled: boolean): void {
    this.audioButton.setText(enabled ? 'Audio On' : 'Audio Off');
    this.audioButton.setFill(enabled ? 0x6e8ba8 : 0x91867a);
  }

  setHintCount(count: number): void {
    this.hintButton.setText(`Hint ${count}`);
    this.hintButton.setFill(count > 0 ? 0x7bb39a : 0xa79687);
  }

  setExtraMovesState(enabled: boolean, used: boolean, hasSavedCharge: boolean): void {
    this.extraMovesButton.setEnabled(enabled);
    this.extraMovesButton.setText(
      used ? 'Moves Claimed' : enabled ? (hasSavedCharge ? 'Use +2 Moves' : 'Ad +2 Moves') : 'Ad Locked'
    );
    this.extraMovesButton.setFill(enabled ? 0xb59059 : 0xaaa193);
  }

  showMenu(cards: StageCardData[], summary: MenuSummaryData, ads: MenuAdSnapshot): void {
    this.audioButton.setPosition(this.width - 146, 78);
    this.helpButton.container.visible = true;
    this.privacyButton.container.visible = ads.privacyActionEnabled;
    this.privacyButton.setText(ads.privacyActionLabel);
    this.privacyButton.setEnabled(ads.privacyActionEnabled);
    this.privacyButton.setFill(ads.privacyActionEnabled ? 0x8b7b69 : 0xaaa193);
    this.adQaButton.container.visible = ads.qaPanelEnabled;
    this.extraMovesButton.container.visible = false;
    this.menuCards = cards;
    this.menuSummary = summary;
    this.menuAds = ads;
    this.menuPage = this.getDefaultMenuPage(cards);
    this.renderMenu();
  }

  showHud(stageName: string, description: string, stageIndex: number, stageTotal: number): void {
    this.audioButton.setPosition(this.width - 360, 78);
    this.hideShopPanel();
    this.hideAdQaPanel();
    this.hideHelpPanel();
    this.helpButton.container.visible = false;
    this.adQaButton.container.visible = false;
    this.privacyButton.container.visible = false;
    this.extraMovesButton.container.visible = true;
    this.hudLayer.visible = true;
    this.resultLayer.visible = false;
    this.controlLayer.visible = true;
    this.stageText.text = `Stage ${stageIndex + 1}/${stageTotal}  ${stageName}`;
    this.subtitleText.text = description;
    this.chainText.text = '';
  }

  updateHud(snapshot: HudSnapshot): void {
    this.movesText.text = `Moves ${snapshot.movesLeft}`;
    this.goalsText.text = `Goals ${snapshot.goalRemaining}/${snapshot.totalGoals}`;
    this.coinsText.text = `Coins ${snapshot.coins}`;
    this.chainText.text = snapshot.chainLabel ?? '';
  }

  showResult(snapshot: ResultSnapshot): void {
    this.clearContainer(this.resultLayer);
    this.resultLayer.visible = true;
    this.controlLayer.visible = true;
    this.hideShopPanel();
    this.hideAdQaPanel();
    this.hideHelpPanel();
    this.helpButton.container.visible = false;
    this.adQaButton.container.visible = false;
    this.extraMovesButton.container.visible = false;

    const blocker = new Graphics();
    blocker.beginFill(0x16202a, 0.46);
    blocker.drawRect(0, 0, this.width, this.height);
    blocker.endFill();
    blocker.eventMode = 'static';
    this.resultLayer.addChild(blocker);

    const panel = new Graphics();
    panel.beginFill(0xf8f3e8, 0.98);
    panel.drawRoundedRect(80, 356, this.width - 160, 364, 34);
    panel.endFill();
    panel.lineStyle(6, 0xffffff, 0.5);
    panel.drawRoundedRect(92, 368, this.width - 184, 340, 28);
    this.resultLayer.addChild(panel);

    const title = new Text(snapshot.title, new TextStyle({
      fontFamily: 'Trebuchet MS',
      fontSize: 46,
      fill: snapshot.win ? 0x345847 : 0x6e4a45,
      fontWeight: 'bold'
    }));
    title.anchor.set(0.5, 0);
    title.position.set(this.width / 2, 404);

    const subtitle = new Text(snapshot.subtitle, new TextStyle({
      fontFamily: 'Trebuchet MS',
      fontSize: 22,
      fill: 0x6a746b,
      align: 'center',
      wordWrap: true,
      wordWrapWidth: 430,
      lineHeight: 30
    }));
    subtitle.anchor.set(0.5, 0);
    subtitle.position.set(this.width / 2, 482);

    this.resultLayer.addChild(title, subtitle);

    if (snapshot.bonusActionLabel) {
      const bonusButton = new UIButton(
        this.width / 2 - 134,
        552,
        268,
        52,
        snapshot.bonusActionLabel,
        0xb59059,
        this.actions.onClaimTransitionReward,
        true
      );
      this.resultLayer.addChild(bonusButton.container);
    }

    const menuButton = new UIButton(122, 614, 136, 68, 'Menu', 0x7992a8, this.actions.onMenu, true);
    const retryButton = new UIButton(292, 614, 136, 68, 'Retry', 0xbc8672, this.actions.onRestart, true);
    this.resultLayer.addChild(menuButton.container, retryButton.container);

    if (snapshot.win && snapshot.canNext) {
      const nextButton = new UIButton(462, 614, 136, 68, 'Next', 0x8ea664, this.actions.onNextStage, true);
      this.resultLayer.addChild(nextButton.container);
    } else if (!snapshot.win && snapshot.canContinue) {
      const continueButton = new UIButton(
        448,
        614,
        150,
        68,
        snapshot.continueActionLabel ?? '+3 Moves',
        0x7bb39a,
        this.actions.onContinue,
        true
      );
      this.resultLayer.addChild(continueButton.container);
    }
  }

  hideResult(): void {
    this.resultLayer.visible = false;
    this.clearContainer(this.resultLayer);
    this.extraMovesButton.container.visible = this.hudLayer.visible;
  }

  showHelpPanel(firstRun: boolean): void {
    this.hideShopPanel();
    this.hideAdQaPanel();
    this.helpOverlayState = { firstRun };
    this.renderHelpPanel();
  }

  hideHelpPanel(): void {
    this.helpOverlayState = null;
    this.renderHelpPanel();
  }

  isHelpPanelVisible(): boolean {
    return this.helpOverlayState !== null;
  }

  isFirstRunHelpVisible(): boolean {
    return this.helpOverlayState?.firstRun ?? false;
  }

  showToast(message: string, color = 0xfaf3e5): void {
    this.toastLayer.visible = true;
    this.toastTimer = 1.4;
    this.toastText.text = message;
    this.toastText.style.fill = color;
    this.toastText.alpha = 1;
    this.toastText.scale.set(1);
  }

  update(deltaSeconds: number): void {
    if (this.toastTimer <= 0) {
      return;
    }

    this.toastTimer = Math.max(0, this.toastTimer - deltaSeconds);
    const progress = this.toastTimer / 1.4;
    this.toastText.alpha = Math.min(1, progress * 1.3);
    this.toastText.scale.set(0.96 + (1 - progress) * 0.08);

    if (this.toastTimer <= 0) {
      this.toastLayer.visible = false;
      this.toastText.text = '';
    }
  }

  private renderMenu(): void {
    if (!this.menuSummary || !this.menuAds) {
      return;
    }

    this.clearContainer(this.menuLayer);
    this.menuLayer.visible = true;
    this.hudLayer.visible = false;
    this.resultLayer.visible = false;
    this.controlLayer.visible = true;
    this.renderAdQaPanel();
    this.renderShopPanel();
    this.renderHelpPanel();

    const overlay = new Graphics();
    overlay.beginFill(0xf9f2e6, 0.9);
    overlay.drawRoundedRect(24, 26, this.width - 48, this.height - 52, 34);
    overlay.endFill();
    overlay.lineStyle(6, 0xffffff, 0.4);
    overlay.drawRoundedRect(34, 36, this.width - 68, this.height - 72, 28);
    this.menuLayer.addChild(overlay);

    const title = new Text('Layer Sweep', new TextStyle({
      fontFamily: 'Trebuchet MS',
      fontSize: 52,
      fill: 0x2f3e4b,
      fontWeight: 'bold'
    }));
    title.anchor.set(0.5, 0);
    title.position.set(this.width / 2, 70);

    const subtitle = new Text(
      'Tap the topmost clutter, reveal hidden pieces, and finish before your moves run out.',
      new TextStyle({
        fontFamily: 'Trebuchet MS',
        fontSize: 20,
        fill: 0x6d766d,
        align: 'center',
        wordWrap: true,
        wordWrapWidth: 520,
        lineHeight: 28
      })
    );
    subtitle.anchor.set(0.5, 0);
    subtitle.position.set(this.width / 2, 144);

    const summaryText = new Text(
      `Cleared ${this.menuSummary.clearedCount}/${this.menuSummary.totalCount} | Unlocked ${this.menuSummary.unlockedCount}/${this.menuSummary.totalCount}`,
      new TextStyle({
        fontFamily: 'Trebuchet MS',
        fontSize: 19,
        fill: 0x7a745e,
        fontWeight: 'bold'
      })
    );
    summaryText.anchor.set(0.5, 0);
    summaryText.position.set(this.width / 2, 212);

    const walletText = new Text(
      `Wallet ${this.menuSummary.totalCoins} | Hints ${this.menuSummary.hintCharges} | Moves ${this.menuSummary.extraMoveCharges} | Cont ${this.menuSummary.continueCharges} | Keepsakes ${this.menuSummary.collectionCount}`,
      new TextStyle({
        fontFamily: 'Trebuchet MS',
        fontSize: 16,
        fill: 0x6f6d61,
        fontWeight: 'bold'
      })
    );
    walletText.anchor.set(0.5, 0);
    walletText.position.set(this.width / 2, 240);

    const streakText = new Text(
      `Daily Streak ${Math.max(1, this.menuSummary.dailyRewardStreak)}`,
      new TextStyle({
        fontFamily: 'Trebuchet MS',
        fontSize: 16,
        fill: this.menuSummary.dailyRewardClaimable ? 0x8a7143 : 0x9a8f7a,
        fontWeight: 'bold'
      })
    );
    streakText.position.set(82, 280);

    const dailyButton = new UIButton(
      82,
      304,
      140,
      46,
      this.menuSummary.dailyRewardLabel,
      this.menuSummary.dailyRewardClaimable ? 0xb59059 : 0xaaa193,
      this.actions.onClaimDailyReward,
      true
    );
    dailyButton.setEnabled(this.menuSummary.dailyRewardClaimable);

    const shopButton = new UIButton(226, 304, 56, 46, 'Shop', 0x8b7b69, () => {
      this.toggleShopPanel();
    }, true);

    this.menuLayer.addChild(title, subtitle, summaryText, walletText, streakText, dailyButton.container, shopButton.container);

    if (this.menuAds.renderMode === 'canvas') {
      const nativeCard = new Graphics();
      nativeCard.beginFill(0xfffbf1, 0.95);
      nativeCard.drawRoundedRect(MENU_NATIVE_AD_FRAME.x, MENU_NATIVE_AD_FRAME.y, MENU_NATIVE_AD_FRAME.width, MENU_NATIVE_AD_FRAME.height, 24);
      nativeCard.endFill();
      nativeCard.lineStyle(4, 0xe1c89a, 0.95);
      nativeCard.drawRoundedRect(MENU_NATIVE_AD_FRAME.x, MENU_NATIVE_AD_FRAME.y, MENU_NATIVE_AD_FRAME.width, MENU_NATIVE_AD_FRAME.height, 24);

      const nativeBadge = new Text(this.menuAds.nativeBadge, new TextStyle({
        fontFamily: 'Trebuchet MS',
        fontSize: 14,
        fill: 0xc0843e,
        fontWeight: 'bold'
      }));
      nativeBadge.position.set(304, 290);

      const nativeTitle = new Text(this.menuAds.nativeTitle, new TextStyle({
        fontFamily: 'Trebuchet MS',
        fontSize: 20,
        fill: 0x35434d,
        fontWeight: 'bold'
      }));
      nativeTitle.position.set(304, 308);

      const nativeBody = new Text(this.menuAds.nativeBody, new TextStyle({
        fontFamily: 'Trebuchet MS',
        fontSize: 15,
        fill: 0x6d766d,
        wordWrap: true,
        wordWrapWidth: 230,
        lineHeight: 19
      }));
      nativeBody.position.set(304, 332);

      const nativeCta = new Graphics();
      nativeCta.beginFill(0x8ea664, 1);
      nativeCta.drawRoundedRect(534, 308, 92, 28, 14);
      nativeCta.endFill();

      const nativeCtaText = new Text(this.menuAds.nativeCta, new TextStyle({
        fontFamily: 'Trebuchet MS',
        fontSize: 11,
        fill: 0xfef8ea,
        fontWeight: 'bold',
        align: 'center'
      }));
      nativeCtaText.anchor.set(0.5);
      nativeCtaText.position.set(580, 322);

      this.menuLayer.addChild(nativeCard, nativeBadge, nativeTitle, nativeBody, nativeCta, nativeCtaText);
    }

    const pageCount = Math.max(1, Math.ceil(this.menuCards.length / UIManager.MENU_PAGE_SIZE));
    const pageLabel = new Text(
      `Page ${this.menuPage + 1}/${pageCount}`,
      new TextStyle({
        fontFamily: 'Trebuchet MS',
        fontSize: 18,
        fill: 0x8b806d,
        fontWeight: 'bold'
      })
    );
    pageLabel.anchor.set(0.5, 0);
    pageLabel.position.set(this.width / 2, 324);
    this.menuLayer.addChild(pageLabel);

    const adStatusText = new Text(
      this.menuAds.testingLabel
        ? `${this.menuAds.consentStatusLabel} | ${this.menuAds.testingLabel}`
        : this.menuAds.consentStatusLabel,
      new TextStyle({
        fontFamily: 'Trebuchet MS',
        fontSize: 15,
        fill: 0x867760,
        fontWeight: 'bold',
        align: 'center'
      })
    );
    adStatusText.anchor.set(0.5, 0);
    adStatusText.position.set(this.width / 2, 360);
    this.menuLayer.addChild(adStatusText);

    if (pageCount > 1) {
      const prevButton = new UIButton(284, 314, 96, 44, 'Prev', 0x8da2b4, () => {
        this.menuPage = Math.max(0, this.menuPage - 1);
        this.renderMenu();
      }, true);
      const nextButton = new UIButton(this.width - 380, 314, 96, 44, 'Next', 0x8da2b4, () => {
        this.menuPage = Math.min(pageCount - 1, this.menuPage + 1);
        this.renderMenu();
      }, true);
      prevButton.setEnabled(this.menuPage > 0);
      nextButton.setEnabled(this.menuPage < pageCount - 1);
      this.menuLayer.addChild(prevButton.container, nextButton.container);
    }

    const startIndex = this.menuPage * UIManager.MENU_PAGE_SIZE;
    const pageCards = this.menuCards.slice(startIndex, startIndex + UIManager.MENU_PAGE_SIZE);

    pageCards.forEach((card, localIndex) => {
      const cardY = 386 + localIndex * 150;
      const panel = new Graphics();
      const panelFill = card.locked ? 0xf1ebdf : card.completed ? 0xf1f8ee : 0xffffff;
      const borderColor = card.locked ? 0xd9ccb8 : card.completed ? 0xa7c39e : 0xe6d7bf;
      panel.beginFill(panelFill, card.locked ? 0.88 : 0.84);
      panel.drawRoundedRect(74, cardY, this.width - 148, 132, 28);
      panel.endFill();
      panel.lineStyle(4, borderColor, 0.95);
      panel.drawRoundedRect(74, cardY, this.width - 148, 132, 28);
      this.menuLayer.addChild(panel);

      const cardTitle = new Text(card.title, new TextStyle({
        fontFamily: 'Trebuchet MS',
        fontSize: 30,
        fill: card.locked ? 0x798078 : 0x31404b,
        fontWeight: 'bold'
      }));
      cardTitle.position.set(98, cardY + 18);

      const cardFlavor = new Text(card.flavor, new TextStyle({
        fontFamily: 'Trebuchet MS',
        fontSize: 18,
        fill: card.locked ? 0x838376 : 0x6e766a,
        wordWrap: true,
        wordWrapWidth: 320,
        lineHeight: 22
      }));
      cardFlavor.position.set(98, cardY + 48);

      const metaText = new Text(this.getStageMetaText(card), new TextStyle({
        fontFamily: 'Trebuchet MS',
        fontSize: 16,
        fill: card.locked ? 0x9b8f7d : card.completed ? 0x5f7b59 : 0x8a7c62,
        fontWeight: card.completed || card.recommended ? 'bold' : 'normal'
      }));
      metaText.position.set(98, cardY + 102);

      const badge = new Graphics();
      const badgeFill = card.locked ? 0xb3a691 : card.completed ? 0x85a875 : card.recommended ? 0x7fa893 : 0xc6b792;
      badge.beginFill(badgeFill, 1);
      badge.drawRoundedRect(468, cardY + 18, 142, 30, 15);
      badge.endFill();

      const badgeText = new Text(this.getStageStatusLabel(card), new TextStyle({
        fontFamily: 'Trebuchet MS',
        fontSize: 16,
        fill: 0xfef8ea,
        fontWeight: 'bold'
      }));
      badgeText.anchor.set(0.5);
      badgeText.position.set(539, cardY + 33);

      const buttonText = card.locked ? 'Locked' : card.recommended ? 'Resume' : card.completed ? 'Replay' : 'Play';
      const buttonColor = card.locked ? 0xaaa193 : card.recommended ? 0x6f9d82 : card.completed ? 0x89a96e : 0x8ea664;
      const startButton = new UIButton(474, cardY + 72, 136, 50, buttonText, buttonColor, () => {
        this.hideShopPanel();
        this.hideAdQaPanel();
        this.menuLayer.visible = false;
        this.actions.onStartStage(card.index);
      }, true);
      startButton.setEnabled(!card.locked);

      this.menuLayer.addChild(cardTitle, cardFlavor, metaText, badge, badgeText, startButton.container);
    });

    if (this.menuAds.renderMode === 'canvas') {
      const bannerPanel = new Graphics();
      bannerPanel.beginFill(0xefe2c4, 0.96);
      bannerPanel.drawRoundedRect(74, this.height - 136, this.width - 148, 60, 22);
      bannerPanel.endFill();
      bannerPanel.lineStyle(4, 0xd5b980, 0.95);
      bannerPanel.drawRoundedRect(74, this.height - 136, this.width - 148, 60, 22);

      const bannerLabel = new Text(this.menuAds.bannerLabel, new TextStyle({
        fontFamily: 'Trebuchet MS',
        fontSize: 18,
        fill: 0x735b2f,
        fontWeight: 'bold'
      }));
      bannerLabel.position.set(96, this.height - 118);

      const bannerUnit = new Text(this.menuAds.bannerUnitId, new TextStyle({
        fontFamily: 'Trebuchet MS',
        fontSize: 12,
        fill: 0x8c7c62
      }));
      bannerUnit.position.set(96, this.height - 94);

      this.menuLayer.addChild(bannerPanel, bannerLabel, bannerUnit);
    }
  }

  private getDefaultMenuPage(cards: StageCardData[]): number {
    const recommendedIndex = cards.findIndex((card) => card.recommended);
    const preferredIndex = recommendedIndex >= 0
      ? recommendedIndex
      : cards.findIndex((card) => !card.locked && !card.completed);

    if (preferredIndex < 0) {
      return 0;
    }

    return Math.floor(preferredIndex / UIManager.MENU_PAGE_SIZE);
  }

  private buildHud(): void {
    const bar = new Graphics();
    bar.beginFill(0xf8f1e4, 0.94);
    bar.drawRoundedRect(24, 28, this.width - 48, 170, 34);
    bar.endFill();
    bar.lineStyle(5, 0xffffff, 0.45);
    bar.drawRoundedRect(34, 38, this.width - 68, 150, 28);
    this.hudLayer.addChild(bar);

    this.stageText.position.set(42, 52);
    this.subtitleText.position.set(44, 100);
    this.movesText.position.set(44, 158);
    this.goalsText.position.set(212, 160);
    this.coinsText.position.set(382, 160);
    this.hudLayer.addChild(this.stageText, this.subtitleText, this.movesText, this.goalsText, this.coinsText);

    const controls = new Text('Keys: D debug  H hint  R restart  M menu  P privacy  S sound  F fullscreen', new TextStyle({
      fontFamily: 'Trebuchet MS',
      fontSize: 18,
      fill: 0x6e766e
    }));
    controls.anchor.set(0.5);
    controls.position.set(this.width / 2, this.height - 38);
    this.hudLayer.addChild(controls);
  }

  private getStageStatusLabel(card: StageCardData): string {
    if (card.locked) {
      return 'Locked';
    }

    if (card.completed) {
      return 'Cleared';
    }

    if (card.recommended) {
      return 'Next Up';
    }

    return 'Ready';
  }

  private getStageMetaText(card: StageCardData): string {
    if (card.locked) {
      return 'Clear the previous board to unlock this stage.';
    }

    if (card.completed) {
      return `Best ${card.bestCoins ?? 0} coins | ${card.bestMovesLeft ?? 0} moves left`;
    }

    if (card.recommended) {
      return 'Recommended next board.';
    }

    return 'Available now.';
  }

  private clearContainer(container: Container): void {
    const children = container.removeChildren();
    for (const child of children) {
      child.destroy({ children: true });
    }
  }

  private toggleAdQaPanel(): void {
    if (!this.menuAds?.qaPanelEnabled) {
      return;
    }

    if (!this.adQaPanelVisible) {
      this.hideShopPanel();
      this.hideHelpPanel();
    }
    this.adQaPanelVisible = !this.adQaPanelVisible;
    this.renderAdQaPanel();
  }

  private hideAdQaPanel(): void {
    this.adQaPanelVisible = false;
    this.renderAdQaPanel();
  }

  private toggleShopPanel(): void {
    if (!this.menuSummary || !this.menuLayer.visible) {
      return;
    }

    if (!this.shopPanelVisible) {
      this.hideAdQaPanel();
      this.hideHelpPanel();
    }
    this.shopPanelVisible = !this.shopPanelVisible;
    this.renderShopPanel();
  }

  private hideShopPanel(): void {
    this.shopPanelVisible = false;
    this.renderShopPanel();
  }

  private renderShopPanel(): void {
    this.clearContainer(this.shopLayer);
    this.shopLayer.visible = false;

    if (!this.shopPanelVisible || !this.menuLayer.visible || !this.menuSummary) {
      return;
    }

    this.shopLayer.visible = true;

    const blocker = new Graphics();
    blocker.beginFill(0x13202a, 0.44);
    blocker.drawRect(0, 0, this.width, this.height);
    blocker.endFill();
    blocker.eventMode = 'static';
    blocker.on('pointertap', () => {
      this.hideShopPanel();
    });

    const panel = new Graphics();
    panel.beginFill(0xf7f1e4, 0.99);
    panel.drawRoundedRect(54, 388, this.width - 108, 474, 28);
    panel.endFill();
    panel.lineStyle(5, 0xffffff, 0.45);
    panel.drawRoundedRect(64, 398, this.width - 128, 454, 24);

    const title = new Text('Supply Shop', new TextStyle({
      fontFamily: 'Trebuchet MS',
      fontSize: 32,
      fill: 0x33424c,
      fontWeight: 'bold'
    }));
    title.position.set(84, 412);

    const subtitle = new Text(
      'Spend banked coins on saved boosts. Stored items are used before ad fallback during play.',
      new TextStyle({
        fontFamily: 'Trebuchet MS',
        fontSize: 16,
        fill: 0x6d766d,
        wordWrap: true,
        wordWrapWidth: 470,
        lineHeight: 22
      })
    );
    subtitle.position.set(84, 452);

    const wallet = new Text(
      `Wallet ${this.menuSummary.totalCoins} | Hints ${this.menuSummary.hintCharges} | Moves ${this.menuSummary.extraMoveCharges} | Continues ${this.menuSummary.continueCharges}`,
      new TextStyle({
        fontFamily: 'Trebuchet MS',
        fontSize: 15,
        fill: 0x867760,
        fontWeight: 'bold',
        wordWrap: true,
        wordWrapWidth: 470,
        lineHeight: 20
      })
    );
    wallet.position.set(84, 498);

    const closeButton = new UIButton(this.width - 182, 406, 96, 44, 'Close', 0x8b7b69, () => {
      this.hideShopPanel();
    }, true);

    this.shopLayer.addChild(blocker, panel, title, subtitle, wallet, closeButton.container);

    const offers = [
      {
        title: 'Hint Charge',
        detail: `Owned ${this.menuSummary.hintCharges} | Reveals the best next tap`,
        cost: this.menuSummary.shopHintCost,
        affordable: this.menuSummary.canBuyHintCharge,
        onBuy: this.actions.onBuyHintCharge
      },
      {
        title: '+2 Moves Boost',
        detail: `Owned ${this.menuSummary.extraMoveCharges} | Used before the ad button fallback`,
        cost: this.menuSummary.shopExtraMoveCost,
        affordable: this.menuSummary.canBuyExtraMoveCharge,
        onBuy: this.actions.onBuyExtraMoveCharge
      },
      {
        title: 'Continue Charge',
        detail: `Owned ${this.menuSummary.continueCharges} | Used before rewarded continue`,
        cost: this.menuSummary.shopContinueCost,
        affordable: this.menuSummary.canBuyContinueCharge,
        onBuy: this.actions.onBuyContinueCharge
      },
      {
        title: 'Focus Pack',
        detail: `+1 Hint, +1 Moves | Better value than buying both singles`,
        cost: this.menuSummary.shopFocusPackCost,
        affordable: this.menuSummary.canBuyFocusPack,
        onBuy: this.actions.onBuyFocusPack
      },
      {
        title: 'Recovery Pack',
        detail: `+1 Hint, +1 Continue | Keeps a late-stage reset stocked`,
        cost: this.menuSummary.shopRecoveryPackCost,
        affordable: this.menuSummary.canBuyRecoveryPack,
        onBuy: this.actions.onBuyRecoveryPack
      }
    ] as const;

    offers.forEach((offer, index) => {
      const rowY = 548 + index * 58;
      const row = new Graphics();
      row.beginFill(0xfffbf1, 0.96);
      row.drawRoundedRect(84, rowY, 548, 52, 20);
      row.endFill();
      row.lineStyle(3, 0xe1d3b6, 0.95);
      row.drawRoundedRect(84, rowY, 548, 52, 20);

      const itemTitle = new Text(offer.title, new TextStyle({
        fontFamily: 'Trebuchet MS',
        fontSize: 20,
        fill: 0x34424d,
        fontWeight: 'bold'
      }));
      itemTitle.position.set(104, rowY + 8);

      const itemDetail = new Text(offer.detail, new TextStyle({
        fontFamily: 'Trebuchet MS',
        fontSize: 13,
        fill: 0x7a725f
      }));
      itemDetail.position.set(104, rowY + 30);

      const buyButton = new UIButton(
        500,
        rowY + 8,
        112,
        36,
        `Buy ${offer.cost}C`,
        offer.affordable ? 0x8ea664 : 0xaaa193,
        offer.onBuy,
        true
      );
      buyButton.setEnabled(offer.affordable);

      this.shopLayer.addChild(row, itemTitle, itemDetail, buyButton.container);
    });
  }

  private renderAdQaPanel(): void {
    this.clearContainer(this.qaLayer);
    this.qaLayer.visible = false;

    if (!this.adQaPanelVisible || !this.menuAds?.qaPanelEnabled || !this.menuLayer.visible) {
      return;
    }

    this.qaLayer.visible = true;

    const blocker = new Graphics();
    blocker.beginFill(0x13202a, 0.44);
    blocker.drawRect(0, 0, this.width, this.height);
    blocker.endFill();
    blocker.eventMode = 'static';
    blocker.on('pointertap', () => {
      this.hideAdQaPanel();
    });

    const panel = new Graphics();
    panel.beginFill(0xf7f1e4, 0.99);
    panel.drawRoundedRect(54, 362, this.width - 108, 332, 28);
    panel.endFill();
    panel.lineStyle(5, 0xffffff, 0.45);
    panel.drawRoundedRect(64, 372, this.width - 128, 312, 24);

    const title = new Text('Android Ads QA', new TextStyle({
      fontFamily: 'Trebuchet MS',
      fontSize: 32,
      fill: 0x33424c,
      fontWeight: 'bold'
    }));
    title.position.set(84, 388);

    const subtitle = new Text(
      'Tap a placement to trigger it from in-app input. This avoids the foreground issues seen with direct DevTools calls.',
      new TextStyle({
        fontFamily: 'Trebuchet MS',
        fontSize: 16,
        fill: 0x6d766d,
        wordWrap: true,
        wordWrapWidth: 470,
        lineHeight: 22
      })
    );
    subtitle.position.set(84, 430);

    const status = new Text(
      this.menuAds.testingLabel
        ? `${this.menuAds.consentStatusLabel} | ${this.menuAds.testingLabel}`
        : this.menuAds.consentStatusLabel,
      new TextStyle({
        fontFamily: 'Trebuchet MS',
        fontSize: 15,
        fill: 0x867760,
        fontWeight: 'bold',
        wordWrap: true,
        wordWrapWidth: 470,
        lineHeight: 20
      })
    );
    status.position.set(84, 488);

    const closeButton = new UIButton(this.width - 182, 386, 96, 44, 'Close', 0x8b7b69, () => {
      this.hideAdQaPanel();
    }, true);

    this.qaLayer.addChild(blocker, panel, title, subtitle, status, closeButton.container);

    AD_PLACEMENT_DEBUG_ACTIONS.forEach((action, index) => {
      const column = index % 3;
      const row = Math.floor(index / 3);
      const x = 84 + column * 174;
      const y = 542 + row * 52;
      const button = new UIButton(x, y, 156, 40, AD_PLACEMENT_DEBUG_LABELS[action], 0x94664d, () => {
        this.hideAdQaPanel();
        this.actions.onRunAdPlacementTest(action);
      }, true);
      this.qaLayer.addChild(button.container);
    });
  }

  private renderHelpPanel(): void {
    this.clearContainer(this.helpLayer);
    this.helpLayer.visible = false;

    if (!this.helpOverlayState || !this.menuLayer.visible) {
      return;
    }

    this.helpLayer.visible = true;

    const blocker = new Graphics();
    blocker.beginFill(0x13202a, 0.5);
    blocker.drawRect(0, 0, this.width, this.height);
    blocker.endFill();
    blocker.eventMode = 'static';
    blocker.on('pointertap', () => {
      this.actions.onDismissHelp();
    });

    const panel = new Graphics();
    panel.beginFill(0xf8f2e6, 0.99);
    panel.drawRoundedRect(48, 218, this.width - 96, 664, 30);
    panel.endFill();
    panel.lineStyle(5, 0xffffff, 0.45);
    panel.drawRoundedRect(58, 228, this.width - 116, 644, 26);

    const title = new Text(this.helpOverlayState.firstRun ? 'Welcome to Layer Sweep' : 'How To Play', new TextStyle({
      fontFamily: 'Trebuchet MS',
      fontSize: 34,
      fill: 0x34424d,
      fontWeight: 'bold'
    }));
    title.position.set(84, 248);

    const subtitle = new Text(
      this.helpOverlayState.firstRun
        ? 'This first board teaches the full puzzle loop. You only need one rule at a time: remove what is actually exposed on top.'
        : 'Use this quick guide whenever you need a reminder about board rules, saved boosts, or ad fallback behavior.',
      new TextStyle({
        fontFamily: 'Trebuchet MS',
        fontSize: 17,
        fill: 0x6d766d,
        wordWrap: true,
        wordWrapWidth: 530,
        lineHeight: 24
      })
    );
    subtitle.position.set(84, 296);

    const sections = [
      {
        title: '1. Clear The Goal Items',
        body: 'The board ends in a win when every goal item is removed before the moves counter reaches zero.'
      },
      {
        title: '2. Only Exposed Items Are Tappable',
        body: 'If an item is visually covered by something above it, it will not be clickable yet. Remove the covering pieces first.'
      },
      {
        title: '3. Special Rule Pieces',
        body: 'Hidden pieces reveal after their listed covers leave. Locked pieces wait for their key items. Linked pieces clear together in one move. Obstacles never clear.'
      },
      {
        title: '4. Saved Boosts Beat Ads',
        body: 'Hints, +2 moves, and continues from the shop are spent first. Only when saved stock is empty does the game fall back to rewarded ads.'
      },
      {
        title: '5. Menu Meta Loop',
        body: 'Daily rewards grow your wallet, keepsakes stay collected permanently, and later stages unlock immediately after a clear.'
      }
    ] as const;

    this.helpLayer.addChild(blocker, panel, title, subtitle);

    sections.forEach((section, index) => {
      const sectionY = 394 + index * 88;
      const sectionTitle = new Text(section.title, new TextStyle({
        fontFamily: 'Trebuchet MS',
        fontSize: 20,
        fill: 0x33424c,
        fontWeight: 'bold'
      }));
      sectionTitle.position.set(84, sectionY);

      const sectionBody = new Text(section.body, new TextStyle({
        fontFamily: 'Trebuchet MS',
        fontSize: 15,
        fill: 0x6f6d61,
        wordWrap: true,
        wordWrapWidth: 530,
        lineHeight: 21
      }));
      sectionBody.position.set(84, sectionY + 28);

      this.helpLayer.addChild(sectionTitle, sectionBody);
    });

    const footer = new Text(
      this.helpOverlayState.firstRun
        ? 'Recommended: close this guide and tap the first stage card, or jump straight in with the button below.'
        : 'Menu button labels: Play for a fresh clear, Replay for a cleared board, Resume for the recommended next board.',
      new TextStyle({
        fontFamily: 'Trebuchet MS',
        fontSize: 14,
        fill: 0x8a7c62,
        wordWrap: true,
        wordWrapWidth: 530,
        lineHeight: 19
      })
    );
    footer.position.set(84, 814);
    this.helpLayer.addChild(footer);

    const closeButton = new UIButton(this.width - 190, 242, 106, 44, this.helpOverlayState.firstRun ? 'Got It' : 'Close', 0x8b7b69, () => {
      this.actions.onDismissHelp();
    }, true);
    this.helpLayer.addChild(closeButton.container);

    if (this.helpOverlayState.firstRun) {
      const startButton = new UIButton(84, 828, 192, 46, 'Play Stage 1', 0x8ea664, () => {
        this.actions.onDismissHelp();
        this.menuLayer.visible = false;
        this.actions.onStartStage(0);
      }, true);
      this.helpLayer.addChild(startButton.container);
    }
  }
}
