import { Container, Graphics, Text, TextStyle } from 'pixi.js';
import type { MenuAdSnapshot } from './AdManager';
import { MENU_NATIVE_AD_FRAME } from './data/adLayout';
import { AD_PLACEMENT_DEBUG_ACTIONS, AD_PLACEMENT_DEBUG_LABELS, type AdPlacementDebugAction } from './data/adDebugPlacements';
import { LANGUAGE_CODES, type LanguageCode, LocalizationManager } from './LocalizationManager';
import { SHOW_KEYBOARD_CONTROL_HINTS } from './runtimeConfig';

interface StageCardData {
  index: number;
  title: string;
  flavor: string;
  locked: boolean;
  playLocked: boolean;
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
  dailyPlayLabel: string;
  dailyPlayDetail: string;
  canClaimDailyPlayRefill: boolean;
  dailyPlayRefillLabel: string;
  dailyRewardLabel: string;
  dailyRewardClaimable: boolean;
  dailyRewardStreak: number;
  dailyPassStatusLabel: string;
  dailyPassPriceLabel: string;
  dailyPassOwned: boolean;
  dailyPassButtonLabel: string;
  canBuyDailyPass: boolean;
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
  onClaimDailyPlayRefill: () => void;
  onClaimTransitionReward: () => void;
  onBuyDailyPlayPass: () => void;
  onBuyHintCharge: () => void;
  onBuyExtraMoveCharge: () => void;
  onBuyContinueCharge: () => void;
  onBuyFocusPack: () => void;
  onBuyRecoveryPack: () => void;
  onRunAdPlacementTest: (action: AdPlacementDebugAction) => void;
  onSetLanguage: (language: LanguageCode) => void;
  onMenuOverlayVisibilityChange: (visible: boolean) => void;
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
    const fontSize = Math.max(16, Math.min(small ? 22 : 30, Math.floor(height * (small ? 0.48 : 0.52))));
    this.label = new Text(
      text,
      new TextStyle({
        fontFamily: 'Trebuchet MS',
        fontSize,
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
  private static readonly MENU_PAGE_SIZE = 4;
  private static readonly MENU_TOP_ROW_Y = 32;
  private static readonly MENU_TOP_ROW_MARGIN = 52;
  private static readonly MENU_TOP_ROW_GAP = 12;
  private static readonly HUD_TOP_ROW_Y = 44;
  private static readonly HUD_TOP_ROW_GAP = 12;
  private static readonly HUD_TOP_ROW_RIGHT_MARGIN = 42;

  private readonly menuLayer = new Container();
  private readonly hudLayer = new Container();
  private readonly resultLayer = new Container();
  private readonly qaLayer = new Container();
  private readonly shopLayer = new Container();
  private readonly optionsLayer = new Container();
  private readonly helpLayer = new Container();
  private readonly toastLayer = new Container();
  private readonly controlLayer = new Container();

  private readonly stageText = new Text('', new TextStyle({
    fontFamily: 'Trebuchet MS',
    fontSize: 30,
    fill: 0x32424f,
    fontWeight: 'bold',
    wordWrap: true,
    wordWrapWidth: 632
  }));
  private readonly subtitleText = new Text('', new TextStyle({
    fontFamily: 'Trebuchet MS',
    fontSize: 18,
    fill: 0x6f766d,
    wordWrap: true,
    wordWrapWidth: 632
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
  private readonly controlsText = new Text('', new TextStyle({
    fontFamily: 'Trebuchet MS',
    fontSize: 18,
    fill: 0x6e766e
  }));
  private readonly toastText = new Text('', new TextStyle({
    fontFamily: 'Trebuchet MS',
    fontSize: 28,
    fill: 0xfaf3e5,
    fontWeight: 'bold'
  }));

  private readonly menuAudioButton: UIButton;
  private readonly hudAudioButton: UIButton;
  private readonly helpButton: UIButton;
  private readonly shopButton: UIButton;
  private readonly optionsButton: UIButton;
  private readonly privacyButton: UIButton;
  private readonly adQaButton: UIButton;
  private readonly lobbyButton: UIButton;
  private readonly hintButton: UIButton;
  private readonly restartButton: UIButton;
  private readonly extraMovesButton: UIButton;
  private readonly hudTopRowButtons: UIButton[] = [];
  private toastTimer = 0;
  private audioEnabled = true;
  private hintCount = 0;
  private extraMovesEnabled = false;
  private extraMovesUsed = false;
  private extraMovesSavedCharge = false;
  private menuCards: StageCardData[] = [];
  private menuSummary: MenuSummaryData | null = null;
  private menuAds: MenuAdSnapshot | null = null;
  private menuPage = 0;
  private adQaPanelVisible = false;
  private shopPanelVisible = false;
  private optionsPanelVisible = false;
  private helpOverlayState: HelpOverlayState | null = null;

  constructor(
    private readonly root: Container,
    private readonly width: number,
    private readonly height: number,
    private readonly i18n: LocalizationManager,
    private readonly actions: UIActions
  ) {
    this.root.addChild(
      this.menuLayer,
      this.hudLayer,
      this.resultLayer,
      this.qaLayer,
      this.shopLayer,
      this.optionsLayer,
      this.helpLayer,
      this.toastLayer,
      this.controlLayer
    );

    this.buildHud();

    this.chainText.anchor.set(1, 0.5);
    this.chainText.position.set(this.width - 30, 170);
    this.hudLayer.addChild(this.chainText);

    this.toastText.anchor.set(0.5);
    this.toastText.position.set(this.width / 2, this.height - 118);
    this.toastLayer.addChild(this.toastText);
    this.toastLayer.visible = false;

    this.menuAudioButton = new UIButton(0, UIManager.MENU_TOP_ROW_Y, 122, 50, this.i18n.localize('Audio On'), 0x6e8ba8, this.actions.onToggleAudio, true);
    this.hudAudioButton = new UIButton(0, UIManager.HUD_TOP_ROW_Y, 104, 58, this.i18n.localize('Audio On'), 0x6e8ba8, this.actions.onToggleAudio, true);
    this.helpButton = new UIButton(0, UIManager.MENU_TOP_ROW_Y, 84, 50, this.i18n.localize('Help'), 0x8b7b69, this.actions.onOpenHelp, true);
    this.shopButton = new UIButton(0, UIManager.MENU_TOP_ROW_Y, 84, 50, this.i18n.localize('Shop'), 0x8e6e57, () => {
      this.toggleShopPanel();
    }, true);
    this.optionsButton = new UIButton(0, UIManager.MENU_TOP_ROW_Y, 112, 50, this.i18n.localize('Options'), 0x8b7b69, () => {
      this.toggleOptionsPanel();
    }, true);
    this.privacyButton = new UIButton(0, UIManager.MENU_TOP_ROW_Y, 108, 50, this.i18n.localize('Privacy'), 0x8b7b69, this.actions.onManagePrivacyOptions, true);
    this.adQaButton = new UIButton(0, UIManager.MENU_TOP_ROW_Y, 104, 50, this.i18n.localize('Ads QA'), 0x94664d, () => {
      this.toggleAdQaPanel();
    }, true);
    this.lobbyButton = new UIButton(0, UIManager.HUD_TOP_ROW_Y, 104, 58, this.i18n.localize('Lobby'), 0x7b8fa0, this.actions.onMenu, true);
    this.hintButton = new UIButton(0, UIManager.HUD_TOP_ROW_Y, 102, 58, this.i18n.format('hud.hintButton', { count: 0 }), 0x7bb39a, this.actions.onHint, true);
    this.restartButton = new UIButton(0, UIManager.HUD_TOP_ROW_Y, 96, 58, this.i18n.localize('Retry'), 0xbc8672, this.actions.onRestart, true);
    this.hudTopRowButtons.push(this.lobbyButton, this.hudAudioButton, this.hintButton, this.restartButton);
    this.layoutHudTopRow();
    this.extraMovesButton = new UIButton(this.width / 2 - 96, this.height - 170, 192, 58, this.i18n.localize('Ad +2 Moves'), 0xb59059, this.actions.onExtraMoves, true);
    this.extraMovesButton.container.visible = false;
    this.hudAudioButton.container.visible = false;
    this.helpButton.container.visible = false;
    this.shopButton.container.visible = false;
    this.privacyButton.container.visible = false;
    this.adQaButton.container.visible = false;
    this.controlLayer.addChild(
      this.helpButton.container,
      this.shopButton.container,
      this.optionsButton.container,
      this.adQaButton.container,
      this.privacyButton.container,
      this.menuAudioButton.container
    );
    this.hudLayer.addChild(
      this.lobbyButton.container,
      this.hudAudioButton.container,
      this.hintButton.container,
      this.restartButton.container,
      this.extraMovesButton.container
    );
  }

  setAudioEnabled(enabled: boolean): void {
    this.audioEnabled = enabled;
    const text = enabled ? this.i18n.localize('Audio On') : this.i18n.localize('Audio Off');
    const fill = enabled ? 0x6e8ba8 : 0x91867a;
    this.menuAudioButton.setText(text);
    this.menuAudioButton.setFill(fill);
    this.hudAudioButton.setText(text);
    this.hudAudioButton.setFill(fill);
  }

  setHintCount(count: number): void {
    this.hintCount = count;
    this.hintButton.setText(this.i18n.format('hud.hintButton', { count }));
    this.hintButton.setFill(count > 0 ? 0x7bb39a : 0xa79687);
  }

  setExtraMovesState(enabled: boolean, used: boolean, hasSavedCharge: boolean): void {
    this.extraMovesEnabled = enabled;
    this.extraMovesUsed = used;
    this.extraMovesSavedCharge = hasSavedCharge;
    this.extraMovesButton.setEnabled(enabled);
    this.extraMovesButton.setText(
      used
        ? this.i18n.localize('Moves Claimed')
        : enabled
          ? (hasSavedCharge ? this.i18n.localize('Use +2 Moves') : this.i18n.localize('Ad +2 Moves'))
          : this.i18n.localize('Ad Locked')
    );
    this.extraMovesButton.setFill(enabled ? 0xb59059 : 0xaaa193);
  }

  refreshLocalizedChrome(): void {
    this.helpButton.setText(this.i18n.localize('Help'));
    this.shopButton.setText(this.i18n.localize('Shop'));
    this.optionsButton.setText(this.i18n.localize('Options'));
    this.privacyButton.setText(this.i18n.localize('Privacy'));
    this.adQaButton.setText(this.i18n.localize('Ads QA'));
    this.lobbyButton.setText(this.i18n.localize('Lobby'));
    this.restartButton.setText(this.i18n.localize('Retry'));
    if (SHOW_KEYBOARD_CONTROL_HINTS) {
      this.controlsText.text = this.i18n.localize('Keys: D debug  H hint  R restart  M menu  P privacy  S sound  F fullscreen');
    }
    this.setAudioEnabled(this.audioEnabled);
    this.setHintCount(this.hintCount);
    this.setExtraMovesState(this.extraMovesEnabled, this.extraMovesUsed, this.extraMovesSavedCharge);
  }

  showMenu(cards: StageCardData[], summary: MenuSummaryData, ads: MenuAdSnapshot): void {
    this.menuAudioButton.container.visible = true;
    this.hudAudioButton.container.visible = false;
    this.helpButton.container.visible = true;
    this.shopButton.container.visible = true;
    this.optionsButton.container.visible = true;
    this.privacyButton.container.visible = false;
    this.privacyButton.setText(ads.privacyActionLabel);
    this.privacyButton.setEnabled(ads.privacyActionEnabled);
    this.privacyButton.setFill(ads.privacyActionEnabled ? 0x8b7b69 : 0xaaa193);
    this.adQaButton.container.visible = false;
    this.extraMovesButton.container.visible = false;
    this.layoutMenuTopRow();
    this.menuCards = cards;
    this.menuSummary = summary;
    this.menuAds = ads;
    this.menuPage = this.getDefaultMenuPage(cards);
    this.renderMenu();
    this.notifyMenuOverlayVisibility();
  }

  showHud(stageName: string, description: string, stageIndex: number, stageTotal: number): void {
    this.layoutHudTopRow();
    this.hideShopPanel();
    this.hideAdQaPanel();
    this.hideOptionsPanel();
    this.hideHelpPanel();
    this.menuAudioButton.container.visible = false;
    this.hudAudioButton.container.visible = true;
    this.helpButton.container.visible = false;
    this.shopButton.container.visible = false;
    this.optionsButton.container.visible = false;
    this.adQaButton.container.visible = false;
    this.privacyButton.container.visible = false;
    this.extraMovesButton.container.visible = true;
    this.hudLayer.visible = true;
    this.resultLayer.visible = false;
    this.controlLayer.visible = true;
    this.stageText.text = this.i18n.format('hud.stageHeader', { current: stageIndex + 1, total: stageTotal, name: stageName });
    this.subtitleText.text = description;
    this.chainText.text = '';
    this.notifyMenuOverlayVisibility();
  }

  updateHud(snapshot: HudSnapshot): void {
    this.movesText.text = this.i18n.format('hud.moves', { moves: snapshot.movesLeft });
    this.goalsText.text = this.i18n.format('hud.goals', { remaining: snapshot.goalRemaining, total: snapshot.totalGoals });
    this.coinsText.text = this.i18n.format('hud.coins', { coins: snapshot.coins });
    this.chainText.text = snapshot.chainLabel ?? '';
  }

  showResult(snapshot: ResultSnapshot): void {
    this.clearContainer(this.resultLayer);
    this.resultLayer.visible = true;
    this.controlLayer.visible = true;
    this.hideShopPanel();
    this.hideAdQaPanel();
    this.hideOptionsPanel();
    this.hideHelpPanel();
    this.helpButton.container.visible = false;
    this.shopButton.container.visible = false;
    this.optionsButton.container.visible = false;
    this.adQaButton.container.visible = false;
    this.extraMovesButton.container.visible = false;

    const blocker = new Graphics();
    blocker.beginFill(0x16202a, 0.46);
    blocker.drawRect(0, 0, this.width, this.height);
    blocker.endFill();
    blocker.eventMode = 'static';
    this.resultLayer.addChild(blocker);

    const panelX = 56;
    const panelWidth = this.width - 112;
    const contentWidth = panelWidth - 120;
    const titleTopPadding = 44;
    const titleBottomGap = 18;
    const subtitleBottomGap = snapshot.bonusActionLabel ? 28 : 34;
    const bonusButtonHeight = 54;
    const bonusBottomGap = 24;
    const actionButtonHeight = 68;
    const panelBottomPadding = 42;

    const title = new Text(snapshot.title, new TextStyle({
      fontFamily: 'Trebuchet MS',
      fontSize: 46,
      fill: snapshot.win ? 0x345847 : 0x6e4a45,
      fontWeight: 'bold'
    }));
    title.anchor.set(0.5, 0);

    const subtitle = new Text(snapshot.subtitle, new TextStyle({
      fontFamily: 'Trebuchet MS',
      fontSize: 22,
      fill: 0x6a746b,
      align: 'center',
      wordWrap: true,
      wordWrapWidth: contentWidth,
      lineHeight: 30
    }));
    subtitle.anchor.set(0.5, 0);

    const actionButtons = [
      {
        label: this.i18n.localize('Menu'),
        fill: 0x7992a8,
        onTap: this.actions.onMenu
      },
      {
        label: this.i18n.localize('Retry'),
        fill: 0xbc8672,
        onTap: this.actions.onRestart
      }
    ];

    if (snapshot.win && snapshot.canNext) {
      actionButtons.push({
        label: this.i18n.localize('Next'),
        fill: 0x8ea664,
        onTap: this.actions.onNextStage
      });
    } else if (!snapshot.win && snapshot.canContinue) {
      actionButtons.push({
        label: snapshot.continueActionLabel ?? this.i18n.localize('+3 Moves'),
        fill: 0x7bb39a,
        onTap: this.actions.onContinue
      });
    }

    const panelHeight = titleTopPadding
      + title.height
      + titleBottomGap
      + subtitle.height
      + subtitleBottomGap
      + (snapshot.bonusActionLabel ? bonusButtonHeight + bonusBottomGap : 0)
      + actionButtonHeight
      + panelBottomPadding;
    const panelY = Math.round((this.height - panelHeight) / 2);

    const panel = new Graphics();
    panel.beginFill(0xf8f3e8, 0.98);
    panel.drawRoundedRect(panelX, panelY, panelWidth, panelHeight, 34);
    panel.endFill();
    panel.lineStyle(6, 0xffffff, 0.5);
    panel.drawRoundedRect(panelX + 12, panelY + 12, panelWidth - 24, panelHeight - 24, 28);
    this.resultLayer.addChild(panel);

    title.position.set(this.width / 2, panelY + titleTopPadding);
    subtitle.position.set(this.width / 2, title.y + title.height + titleBottomGap);
    this.resultLayer.addChild(title, subtitle);

    let buttonRowY = subtitle.y + subtitle.height + subtitleBottomGap;
    if (snapshot.bonusActionLabel) {
      const bonusButtonWidth = Math.min(panelWidth - 112, 340);
      const bonusButton = new UIButton(
        Math.round(this.width / 2 - bonusButtonWidth / 2),
        buttonRowY,
        bonusButtonWidth,
        bonusButtonHeight,
        snapshot.bonusActionLabel,
        0xb59059,
        this.actions.onClaimTransitionReward,
        true
      );
      this.resultLayer.addChild(bonusButton.container);
      buttonRowY += bonusButtonHeight + bonusBottomGap;
    }

    const actionButtonGap = actionButtons.length >= 3 ? 20 : 24;
    const actionButtonWidth = actionButtons.length >= 3 ? 156 : 182;
    const actionRowWidth = actionButtons.length * actionButtonWidth + (actionButtons.length - 1) * actionButtonGap;
    let actionButtonX = Math.round((this.width - actionRowWidth) / 2);
    for (const button of actionButtons) {
      const uiButton = new UIButton(
        actionButtonX,
        buttonRowY,
        actionButtonWidth,
        actionButtonHeight,
        button.label,
        button.fill,
        button.onTap,
        true
      );
      this.resultLayer.addChild(uiButton.container);
      actionButtonX += actionButtonWidth + actionButtonGap;
    }

    this.notifyMenuOverlayVisibility();
  }

  hideResult(): void {
    this.resultLayer.visible = false;
    this.clearContainer(this.resultLayer);
    this.extraMovesButton.container.visible = this.hudLayer.visible;
    this.notifyMenuOverlayVisibility();
  }

  showHelpPanel(firstRun: boolean): void {
    this.hideShopPanel();
    this.hideAdQaPanel();
    this.helpOverlayState = { firstRun };
    this.renderHelpPanel();
    this.notifyMenuOverlayVisibility();
  }

  hideHelpPanel(): void {
    this.helpOverlayState = null;
    this.renderHelpPanel();
    this.notifyMenuOverlayVisibility();
  }

  isHelpPanelVisible(): boolean {
    return this.helpOverlayState !== null;
  }

  isFirstRunHelpVisible(): boolean {
    return this.helpOverlayState?.firstRun ?? false;
  }

  isMenuOverlayVisible(): boolean {
    return this.helpOverlayState !== null
      || this.shopPanelVisible
      || this.adQaPanelVisible
      || this.optionsPanelVisible;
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
    this.renderOptionsPanel();
    this.renderHelpPanel();

    const overlay = new Graphics();
    overlay.beginFill(0xf9f2e6, 0.9);
    overlay.drawRoundedRect(24, 14, this.width - 48, this.height - 28, 34);
    overlay.endFill();
    overlay.lineStyle(6, 0xffffff, 0.4);
    overlay.drawRoundedRect(34, 24, this.width - 68, this.height - 48, 28);
    this.menuLayer.addChild(overlay);

    const menuPanelX = 56;
    const menuPanelWidth = this.width - 112;

    const headerPanel = new Graphics();
    headerPanel.beginFill(0xfffbf2, 0.98);
    headerPanel.drawRoundedRect(menuPanelX, 98, menuPanelWidth, 190, 28);
    headerPanel.endFill();
    headerPanel.lineStyle(4, 0xe7d6b8, 0.95);
    headerPanel.drawRoundedRect(menuPanelX, 98, menuPanelWidth, 190, 28);

    const title = new Text(this.i18n.localize('Layer Sweep'), new TextStyle({
      fontFamily: 'Trebuchet MS',
      fontSize: 50,
      fill: 0x2f3e4b,
      fontWeight: 'bold'
    }));
    title.anchor.set(0.5, 0);
    title.position.set(this.width / 2, 120);

    const subtitle = new Text(
      this.i18n.localize('Tap the topmost clutter, reveal hidden pieces, and finish before your moves run out.'),
      new TextStyle({
        fontFamily: 'Trebuchet MS',
        fontSize: 19,
        fill: 0x6d766d,
        align: 'center',
        wordWrap: true,
        wordWrapWidth: 500,
        lineHeight: 25
      })
    );
    subtitle.anchor.set(0.5, 0);
    subtitle.position.set(this.width / 2, 172);

    const clearedChip = new Graphics();
    clearedChip.beginFill(0xf1e6cd, 1);
    clearedChip.drawRoundedRect(146, 226, 170, 34, 17);
    clearedChip.endFill();

    const clearedText = new Text(
      this.i18n.format('menu.cleared', {
        cleared: this.menuSummary.clearedCount,
        total: this.menuSummary.totalCount
      }),
      new TextStyle({
        fontFamily: 'Trebuchet MS',
        fontSize: 16,
        fill: 0x7f6840,
        fontWeight: 'bold'
      })
    );
    clearedText.anchor.set(0.5);
    clearedText.position.set(231, 243);

    const unlockedChip = new Graphics();
    unlockedChip.beginFill(0xe7efde, 1);
    unlockedChip.drawRoundedRect(404, 226, 170, 34, 17);
    unlockedChip.endFill();

    const unlockedText = new Text(
      this.i18n.format('menu.unlocked', {
        unlocked: this.menuSummary.unlockedCount,
        total: this.menuSummary.totalCount
      }),
      new TextStyle({
        fontFamily: 'Trebuchet MS',
        fontSize: 16,
        fill: 0x55724c,
        fontWeight: 'bold'
      })
    );
    unlockedText.anchor.set(0.5);
    unlockedText.position.set(489, 243);

    const inventoryText = new Text(
      this.i18n.format('menu.inventory', {
        coins: this.menuSummary.totalCoins,
        hints: this.menuSummary.hintCharges,
        moves: this.menuSummary.extraMoveCharges
      }),
      new TextStyle({
        fontFamily: 'Trebuchet MS',
        fontSize: 16,
        fill: 0x6f6d61,
        fontWeight: 'bold'
      })
    );
    inventoryText.anchor.set(0.5, 0);
    inventoryText.position.set(this.width / 2, 268);

    const supportText = new Text(
      this.i18n.format('menu.support', {
        continues: this.menuSummary.continueCharges,
        keepsakes: this.menuSummary.collectionCount
      }),
      new TextStyle({
        fontFamily: 'Trebuchet MS',
        fontSize: 14,
        fill: 0x8b826d,
        fontWeight: 'bold'
      })
    );
    supportText.anchor.set(0.5, 0);
    supportText.position.set(this.width / 2, 290);

    const pageCount = Math.max(1, Math.ceil(this.menuCards.length / UIManager.MENU_PAGE_SIZE));
    const startIndex = this.menuPage * UIManager.MENU_PAGE_SIZE;
    const endIndex = Math.min(this.menuCards.length, startIndex + UIManager.MENU_PAGE_SIZE);

    const dailyPanel = new Graphics();
    dailyPanel.beginFill(0xfffaf2, 0.96);
    dailyPanel.drawRoundedRect(56, 320, 266, 126, 24);
    dailyPanel.endFill();
    dailyPanel.lineStyle(4, 0xe1d1b2, 0.95);
    dailyPanel.drawRoundedRect(56, 320, 266, 126, 24);

    const dailyTitle = new Text(
      this.i18n.localize('Daily Cycle'),
      new TextStyle({
        fontFamily: 'Trebuchet MS',
        fontSize: 18,
        fill: 0x7f6840,
        fontWeight: 'bold'
      })
    );
    dailyTitle.position.set(78, 336);

    const playStatusText = new Text(
      this.menuSummary.dailyPlayLabel,
      new TextStyle({
        fontFamily: 'Trebuchet MS',
        fontSize: 19,
        fill: 0x5f675d,
        fontWeight: 'bold'
      })
    );
    playStatusText.position.set(78, 363);

    const playDetailText = new Text(
      this.menuSummary.dailyPlayDetail,
      new TextStyle({
        fontFamily: 'Trebuchet MS',
        fontSize: 13,
        fill: 0x7d735f,
        wordWrap: true,
        wordWrapWidth: 188,
        lineHeight: 16
      })
    );
    playDetailText.position.set(78, 389);

    const streakChip = new Graphics();
    streakChip.beginFill(this.menuSummary.dailyRewardClaimable ? 0xf4e1bb : 0xe7dfcf, 1);
    streakChip.drawRoundedRect(242, 332, 56, 28, 14);
    streakChip.endFill();

    const streakText = new Text(
      this.i18n.format('menu.streak', { streak: Math.max(1, this.menuSummary.dailyRewardStreak) }),
      new TextStyle({
        fontFamily: 'Trebuchet MS',
        fontSize: 14,
        fill: this.menuSummary.dailyRewardClaimable ? 0x8a7143 : 0x8c8370,
        fontWeight: 'bold'
      })
    );
    streakText.anchor.set(0.5);
    streakText.position.set(270, 346);

    const dailyButton = new UIButton(
      72,
      412,
      104,
      28,
      this.i18n.localize('Reward'),
      this.menuSummary.dailyRewardClaimable ? 0xb59059 : 0xaaa193,
      this.actions.onClaimDailyReward,
      true
    );
    dailyButton.setEnabled(this.menuSummary.dailyRewardClaimable);

    const refillButton = new UIButton(
      184,
      412,
      116,
      28,
      this.menuSummary.dailyPlayRefillLabel,
      this.menuSummary.canClaimDailyPlayRefill ? 0x8ea664 : 0xaaa193,
      this.actions.onClaimDailyPlayRefill,
      true
    );
    refillButton.setEnabled(this.menuSummary.canClaimDailyPlayRefill);

    const navPanel = new Graphics();
    navPanel.beginFill(0xfffaf2, 0.94);
    navPanel.drawRoundedRect(menuPanelX, 466, menuPanelWidth, 44, 20);
    navPanel.endFill();
    navPanel.lineStyle(3, 0xe1d1b2, 0.9);
    navPanel.drawRoundedRect(menuPanelX, 466, menuPanelWidth, 44, 20);

    const pageLabel = new Text(
      this.i18n.format('menu.page', {
        page: this.menuPage + 1,
        total: pageCount,
        start: startIndex + 1,
        end: endIndex
      }),
      new TextStyle({
        fontFamily: 'Trebuchet MS',
        fontSize: 15,
        fill: 0x7d735f,
        fontWeight: 'bold'
      })
    );
    pageLabel.anchor.set(0.5);
    pageLabel.position.set(this.width / 2, 488);

    this.menuLayer.addChild(
      headerPanel,
      title,
      subtitle,
      clearedChip,
      clearedText,
      unlockedChip,
      unlockedText,
      inventoryText,
      supportText,
      dailyPanel,
      dailyTitle,
      playStatusText,
      playDetailText,
      streakChip,
      streakText,
      pageLabel,
      navPanel,
      dailyButton.container,
      refillButton.container
    );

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
      nativeBadge.position.set(MENU_NATIVE_AD_FRAME.x + 18, MENU_NATIVE_AD_FRAME.y + 14);

      const nativeTitle = new Text(this.menuAds.nativeTitle, new TextStyle({
        fontFamily: 'Trebuchet MS',
        fontSize: 19,
        fill: 0x35434d,
        fontWeight: 'bold',
        wordWrap: true,
        wordWrapWidth: 188
      }));
      nativeTitle.position.set(MENU_NATIVE_AD_FRAME.x + 18, MENU_NATIVE_AD_FRAME.y + 34);

      const nativeBody = new Text(this.menuAds.nativeBody, new TextStyle({
        fontFamily: 'Trebuchet MS',
        fontSize: 14,
        fill: 0x6d766d,
        wordWrap: true,
        wordWrapWidth: 188,
        lineHeight: 17
      }));
      nativeBody.position.set(MENU_NATIVE_AD_FRAME.x + 18, MENU_NATIVE_AD_FRAME.y + 58);

      const nativeCta = new Graphics();
      nativeCta.beginFill(0x8ea664, 1);
      nativeCta.drawRoundedRect(
        MENU_NATIVE_AD_FRAME.x + MENU_NATIVE_AD_FRAME.width - 110,
        MENU_NATIVE_AD_FRAME.y + MENU_NATIVE_AD_FRAME.height - 42,
        96,
        30,
        14
      );
      nativeCta.endFill();

      const nativeCtaText = new Text(this.menuAds.nativeCta, new TextStyle({
        fontFamily: 'Trebuchet MS',
        fontSize: 11,
        fill: 0xfef8ea,
        fontWeight: 'bold',
        align: 'center'
      }));
      nativeCtaText.anchor.set(0.5);
      nativeCtaText.position.set(
        MENU_NATIVE_AD_FRAME.x + MENU_NATIVE_AD_FRAME.width - 62,
        MENU_NATIVE_AD_FRAME.y + MENU_NATIVE_AD_FRAME.height - 27
      );

      this.menuLayer.addChild(nativeCard, nativeBadge, nativeTitle, nativeBody, nativeCta, nativeCtaText);
    }

    const showAdStatus = this.menuAds.qaPanelEnabled || Boolean(this.menuAds.testingLabel);

    if (showAdStatus) {
      const adStatusText = new Text(
        this.menuAds.testingLabel
          ? `${this.menuAds.consentStatusLabel} | ${this.menuAds.testingLabel}`
          : this.menuAds.consentStatusLabel,
        new TextStyle({
          fontFamily: 'Trebuchet MS',
          fontSize: 13,
          fill: 0x867760,
          fontWeight: 'bold',
          align: 'center',
          wordWrap: true,
          wordWrapWidth: 560
        })
      );
      adStatusText.anchor.set(0.5, 0);
      adStatusText.position.set(this.width / 2, 516);
      this.menuLayer.addChild(adStatusText);
    }

    if (pageCount > 1) {
      const firstButton = new UIButton(64, 471, 62, 34, '<<', 0x8da2b4, () => {
        this.menuPage = 0;
        this.renderMenu();
      }, true);
      const prevButton = new UIButton(134, 471, 66, 34, this.i18n.localize('Prev'), 0x8da2b4, () => {
        this.menuPage = Math.max(0, this.menuPage - 1);
        this.renderMenu();
      }, true);
      const nextButton = new UIButton(520, 471, 66, 34, this.i18n.localize('Next'), 0x8da2b4, () => {
        this.menuPage = Math.min(pageCount - 1, this.menuPage + 1);
        this.renderMenu();
      }, true);
      const lastButton = new UIButton(594, 471, 62, 34, '>>', 0x8da2b4, () => {
        this.menuPage = pageCount - 1;
        this.renderMenu();
      }, true);
      firstButton.setEnabled(this.menuPage > 0);
      prevButton.setEnabled(this.menuPage > 0);
      nextButton.setEnabled(this.menuPage < pageCount - 1);
      lastButton.setEnabled(this.menuPage < pageCount - 1);
      this.menuLayer.addChild(firstButton.container, prevButton.container, nextButton.container, lastButton.container);
    }

    const pageCards = this.menuCards.slice(startIndex, startIndex + UIManager.MENU_PAGE_SIZE);

    pageCards.forEach((card, localIndex) => {
      const cardY = (showAdStatus ? 548 : 524) + localIndex * 142;
      const panel = new Graphics();
      const panelFill = card.locked
        ? 0xf1ebdf
        : card.playLocked
          ? 0xf5efe4
          : card.completed
            ? 0xf1f8ee
            : 0xffffff;
      const borderColor = card.locked
        ? 0xd9ccb8
        : card.playLocked
          ? 0xd3c3a9
          : card.completed
            ? 0xa7c39e
            : 0xe6d7bf;
      panel.beginFill(panelFill, card.locked ? 0.88 : 0.84);
      panel.drawRoundedRect(menuPanelX, cardY, menuPanelWidth, 132, 28);
      panel.endFill();
      panel.lineStyle(4, borderColor, 0.95);
      panel.drawRoundedRect(menuPanelX, cardY, menuPanelWidth, 132, 28);
      this.menuLayer.addChild(panel);

      const cardTitle = new Text(this.i18n.localize(card.title), new TextStyle({
        fontFamily: 'Trebuchet MS',
        fontSize: 30,
        fill: card.locked || card.playLocked ? 0x798078 : 0x31404b,
        fontWeight: 'bold'
      }));
      cardTitle.position.set(82, cardY + 18);

      const cardFlavor = new Text(this.i18n.localize(card.flavor), new TextStyle({
        fontFamily: 'Trebuchet MS',
        fontSize: 18,
        fill: card.locked || card.playLocked ? 0x838376 : 0x6e766a,
        wordWrap: true,
        wordWrapWidth: 346,
        lineHeight: 22
      }));
      cardFlavor.position.set(82, cardY + 48);

      const metaText = new Text(this.getStageMetaText(card), new TextStyle({
        fontFamily: 'Trebuchet MS',
        fontSize: 16,
        fill: card.locked
          ? 0x9b8f7d
          : card.playLocked
            ? 0x8a795d
            : card.completed
              ? 0x5f7b59
              : 0x8a7c62,
        fontWeight: card.completed || card.recommended ? 'bold' : 'normal'
      }));
      metaText.position.set(82, cardY + 102);

      const badge = new Graphics();
      const badgeFill = card.locked
        ? 0xb3a691
        : card.playLocked
          ? 0xbe9c6e
          : card.completed
            ? 0x85a875
            : card.recommended
              ? 0x7fa893
              : 0xc6b792;
      badge.beginFill(badgeFill, 1);
      badge.drawRoundedRect(484, cardY + 18, 158, 30, 15);
      badge.endFill();

      const badgeText = new Text(this.getStageStatusLabel(card), new TextStyle({
        fontFamily: 'Trebuchet MS',
        fontSize: 16,
        fill: 0xfef8ea,
        fontWeight: 'bold'
      }));
      badgeText.anchor.set(0.5);
      badgeText.position.set(563, cardY + 33);

      const buttonText = card.locked
        ? this.i18n.localize('Locked')
        : card.playLocked
          ? this.i18n.localize('Need Plays')
          : card.recommended
            ? this.i18n.localize('Resume')
            : card.completed
              ? this.i18n.localize('Replay')
              : this.i18n.localize('Play');
      const buttonColor = card.locked || card.playLocked
        ? 0xaaa193
        : card.recommended
          ? 0x6f9d82
          : card.completed
            ? 0x89a96e
            : 0x8ea664;
      const startButton = new UIButton(484, cardY + 72, 158, 50, buttonText, buttonColor, () => {
        this.hideShopPanel();
        this.hideAdQaPanel();
        this.menuLayer.visible = false;
        this.actions.onStartStage(card.index);
      }, true);
      startButton.setEnabled(!card.locked && !card.playLocked);

      this.menuLayer.addChild(cardTitle, cardFlavor, metaText, badge, badgeText, startButton.container);
    });

    if (this.menuAds.renderMode === 'canvas') {
      const bannerPanel = new Graphics();
      bannerPanel.beginFill(0xefe2c4, 0.96);
      bannerPanel.drawRoundedRect(menuPanelX, this.height - 136, menuPanelWidth, 60, 22);
      bannerPanel.endFill();
      bannerPanel.lineStyle(4, 0xd5b980, 0.95);
      bannerPanel.drawRoundedRect(menuPanelX, this.height - 136, menuPanelWidth, 60, 22);

      const bannerLabel = new Text(this.menuAds.bannerLabel, new TextStyle({
        fontFamily: 'Trebuchet MS',
        fontSize: 18,
        fill: 0x735b2f,
        fontWeight: 'bold'
      }));
      bannerLabel.position.set(78, this.height - 118);

      const bannerUnit = new Text(this.menuAds.bannerUnitId, new TextStyle({
        fontFamily: 'Trebuchet MS',
        fontSize: 12,
        fill: 0x8c7c62
      }));
      bannerUnit.position.set(78, this.height - 94);

      this.menuLayer.addChild(bannerPanel, bannerLabel, bannerUnit);
    }
  }

  private getDefaultMenuPage(cards: StageCardData[]): number {
    const recommendedIndex = cards.findIndex((card) => card.recommended);
    const preferredIndex = recommendedIndex >= 0
      ? recommendedIndex
      : cards.findIndex((card) => !card.locked && !card.playLocked && !card.completed);

    if (preferredIndex < 0) {
      return 0;
    }

    return Math.floor(preferredIndex / UIManager.MENU_PAGE_SIZE);
  }

  private buildHud(): void {
    const bar = new Graphics();
    bar.beginFill(0xf8f1e4, 0.94);
    bar.drawRoundedRect(24, 28, this.width - 48, 188, 34);
    bar.endFill();
    bar.lineStyle(5, 0xffffff, 0.45);
    bar.drawRoundedRect(34, 38, this.width - 68, 168, 28);
    this.hudLayer.addChild(bar);

    this.stageText.position.set(42, 102);
    this.subtitleText.position.set(44, 136);
    this.movesText.position.set(44, 170);
    this.goalsText.position.set(214, 170);
    this.coinsText.position.set(384, 170);
    this.hudLayer.addChild(this.stageText, this.subtitleText, this.movesText, this.goalsText, this.coinsText);

    if (SHOW_KEYBOARD_CONTROL_HINTS) {
      this.controlsText.text = this.i18n.localize('Keys: D debug  H hint  R restart  M menu  P privacy  S sound  F fullscreen');
      this.controlsText.anchor.set(0.5);
      this.controlsText.position.set(this.width / 2, this.height - 38);
      this.hudLayer.addChild(this.controlsText);
    }
  }

  private layoutHudTopRow(): void {
    const gap = UIManager.HUD_TOP_ROW_GAP;
    const y = UIManager.HUD_TOP_ROW_Y;
    const totalWidth = this.hudTopRowButtons.reduce(
      (sum, button, index) => sum + button.container.width + (index > 0 ? gap : 0),
      0
    );
    let cursorX = this.width - UIManager.HUD_TOP_ROW_RIGHT_MARGIN - totalWidth;

    for (const button of this.hudTopRowButtons) {
      button.setPosition(cursorX, y);
      cursorX += button.container.width + gap;
    }
  }

  private layoutMenuTopRow(): void {
    const y = UIManager.MENU_TOP_ROW_Y;
    const gap = UIManager.MENU_TOP_ROW_GAP;
    let leftX = UIManager.MENU_TOP_ROW_MARGIN;

    for (const button of [this.helpButton, this.shopButton]) {
      button.setPosition(leftX, y);
      leftX += button.container.width + gap;
    }

    let rightX = this.width - UIManager.MENU_TOP_ROW_MARGIN;
    const rightButtons = [this.optionsButton, this.menuAudioButton];

    for (const button of rightButtons.reverse()) {
      rightX -= button.container.width;
      button.setPosition(rightX, y);
      rightX -= gap;
    }
  }

  private getStageStatusLabel(card: StageCardData): string {
    if (card.locked) {
      return this.i18n.localize('Locked');
    }

    if (card.playLocked) {
      return this.i18n.localize('Need Plays');
    }

    if (card.completed) {
      return this.i18n.localize('Cleared');
    }

    if (card.recommended) {
      return this.i18n.localize('Next Up');
    }

    return this.i18n.localize('Ready');
  }

  private getStageMetaText(card: StageCardData): string {
    if (card.locked) {
      return this.i18n.localize('Clear the previous board to unlock this stage.');
    }

    if (card.playLocked) {
      return this.i18n.localize('Daily plays are empty. Watch +5 plays or enable the daily pass.');
    }

    if (card.completed) {
      return this.i18n.format('menu.completedMeta', {
        coins: card.bestCoins ?? 0,
        moves: card.bestMovesLeft ?? 0
      });
    }

    if (card.recommended) {
      return this.i18n.localize('Recommended next board.');
    }

    return this.i18n.localize('Available now.');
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
      this.hideOptionsPanel();
      this.hideHelpPanel();
    }
    this.adQaPanelVisible = !this.adQaPanelVisible;
    this.renderAdQaPanel();
    this.notifyMenuOverlayVisibility();
  }

  private hideAdQaPanel(): void {
    this.adQaPanelVisible = false;
    this.renderAdQaPanel();
    this.notifyMenuOverlayVisibility();
  }

  private toggleShopPanel(): void {
    if (!this.menuSummary || !this.menuLayer.visible) {
      return;
    }

    if (!this.shopPanelVisible) {
      this.hideAdQaPanel();
      this.hideOptionsPanel();
      this.hideHelpPanel();
    }
    this.shopPanelVisible = !this.shopPanelVisible;
    this.renderShopPanel();
    this.notifyMenuOverlayVisibility();
  }

  private hideShopPanel(): void {
    this.shopPanelVisible = false;
    this.renderShopPanel();
    this.notifyMenuOverlayVisibility();
  }

  private toggleOptionsPanel(): void {
    if (!this.menuLayer.visible) {
      return;
    }

    if (!this.optionsPanelVisible) {
      this.hideShopPanel();
      this.hideAdQaPanel();
      this.hideHelpPanel();
    }
    this.optionsPanelVisible = !this.optionsPanelVisible;
    this.renderOptionsPanel();
    this.notifyMenuOverlayVisibility();
  }

  private hideOptionsPanel(): void {
    this.optionsPanelVisible = false;
    this.renderOptionsPanel();
    this.notifyMenuOverlayVisibility();
  }

  private notifyMenuOverlayVisibility(): void {
    this.actions.onMenuOverlayVisibilityChange(this.isMenuOverlayVisible());
  }

  private renderOptionsPanel(): void {
    this.clearContainer(this.optionsLayer);
    this.optionsLayer.visible = false;

    if (!this.optionsPanelVisible || !this.menuLayer.visible || !this.menuAds) {
      return;
    }

    this.optionsLayer.visible = true;

    const blocker = new Graphics();
    blocker.beginFill(0x13202a, 0.44);
    blocker.drawRect(0, 0, this.width, this.height);
    blocker.endFill();
    blocker.eventMode = 'static';
    blocker.on('pointertap', () => {
      this.hideOptionsPanel();
    });

    const panel = new Graphics();
    panel.beginFill(0xf7f1e4, 0.99);
    panel.drawRoundedRect(54, 394, this.width - 108, 304, 28);
    panel.endFill();
    panel.lineStyle(5, 0xffffff, 0.45);
    panel.drawRoundedRect(64, 404, this.width - 128, 284, 24);

    const title = new Text(this.i18n.localize('Options'), new TextStyle({
      fontFamily: 'Trebuchet MS',
      fontSize: 32,
      fill: 0x33424c,
      fontWeight: 'bold'
    }));
    title.position.set(84, 420);

    const subtitle = new Text(
      this.i18n.format('options.currentLanguage', {
        language: this.i18n.getLanguageLabel(this.i18n.getLanguage())
      }),
      new TextStyle({
        fontFamily: 'Trebuchet MS',
        fontSize: 16,
        fill: 0x6d766d,
        wordWrap: true,
        wordWrapWidth: 470,
        lineHeight: 22
      })
    );
    subtitle.position.set(84, 462);

    const closeButton = new UIButton(this.width - 182, 418, 96, 44, this.i18n.localize('Close'), 0x8b7b69, () => {
      this.hideOptionsPanel();
    }, true);

    this.optionsLayer.addChild(blocker, panel, title, subtitle, closeButton.container);

    LANGUAGE_CODES.forEach((language, index) => {
      const button = new UIButton(
        84 + index * 182,
        528,
        164,
        46,
        this.i18n.getLanguageLabel(language),
        language === this.i18n.getLanguage() ? 0x7fa893 : 0x8da2b4,
        () => {
          this.hideOptionsPanel();
          this.actions.onSetLanguage(language);
        },
        true
      );
      button.setEnabled(language !== this.i18n.getLanguage());
      this.optionsLayer.addChild(button.container);
    });

    const privacyButton = new UIButton(
      84,
      606,
      164,
      42,
      this.menuAds.privacyActionLabel,
      this.menuAds.privacyActionEnabled ? 0x8b7b69 : 0xaaa193,
      () => {
        this.hideOptionsPanel();
        this.actions.onManagePrivacyOptions();
      },
      true
    );
    privacyButton.setEnabled(this.menuAds.privacyActionEnabled);
    this.optionsLayer.addChild(privacyButton.container);

    if (this.menuAds.qaPanelEnabled) {
      const adQaButton = new UIButton(
        266,
        606,
        164,
        42,
        this.i18n.localize('Ads QA'),
        0x94664d,
        () => {
          this.hideOptionsPanel();
          this.toggleAdQaPanel();
        },
        true
      );
      this.optionsLayer.addChild(adQaButton.container);
    }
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
    panel.drawRoundedRect(54, 336, this.width - 108, 558, 28);
    panel.endFill();
    panel.lineStyle(5, 0xffffff, 0.45);
    panel.drawRoundedRect(64, 346, this.width - 128, 538, 24);

    const title = new Text(this.i18n.localize('Supply Shop'), new TextStyle({
      fontFamily: 'Trebuchet MS',
      fontSize: 32,
      fill: 0x33424c,
      fontWeight: 'bold'
    }));
    title.position.set(84, 360);

    const subtitle = new Text(
      this.i18n.localize('Coin boosts are stored for later runs. The Daily Sweep Pass is a Google Play purchase that adds +10 plays every day.'),
      new TextStyle({
        fontFamily: 'Trebuchet MS',
        fontSize: 16,
        fill: 0x6d766d,
        wordWrap: true,
        wordWrapWidth: 470,
        lineHeight: 22
      })
    );
    subtitle.position.set(84, 400);

    const wallet = new Text(
      this.i18n.format('shop.wallet', {
        coins: this.menuSummary.totalCoins,
        plays: this.menuSummary.dailyPlayLabel,
        hints: this.menuSummary.hintCharges,
        moves: this.menuSummary.extraMoveCharges,
        continues: this.menuSummary.continueCharges
      }),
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
    wallet.position.set(84, 454);

    const closeButton = new UIButton(this.width - 182, 354, 96, 44, this.i18n.localize('Close'), 0x8b7b69, () => {
      this.hideShopPanel();
    }, true);

    this.shopLayer.addChild(blocker, panel, title, subtitle, wallet, closeButton.container);

    const offers = [
      {
        title: this.menuSummary.dailyPassStatusLabel,
        detail: this.menuSummary.dailyPassOwned
          ? this.i18n.format('shop.dailyPassActiveDetail', { price: this.menuSummary.dailyPassPriceLabel })
          : this.i18n.format('shop.dailyPassInactiveDetail', { price: this.menuSummary.dailyPassPriceLabel }),
        buttonLabel: this.menuSummary.dailyPassButtonLabel,
        affordable: this.menuSummary.canBuyDailyPass,
        fill: this.menuSummary.dailyPassOwned ? 0x7fa893 : this.menuSummary.canBuyDailyPass ? 0x8ea664 : 0xaaa193,
        onBuy: this.actions.onBuyDailyPlayPass
      },
      {
        title: this.i18n.localize('Hint Charge'),
        detail: this.i18n.format('shop.hintDetail', { count: this.menuSummary.hintCharges }),
        buttonLabel: this.i18n.format('shop.buyCost', { cost: this.menuSummary.shopHintCost }),
        affordable: this.menuSummary.canBuyHintCharge,
        fill: this.menuSummary.canBuyHintCharge ? 0x8ea664 : 0xaaa193,
        onBuy: this.actions.onBuyHintCharge
      },
      {
        title: this.i18n.localize('+2 Moves Boost'),
        detail: this.i18n.format('shop.movesDetail', { count: this.menuSummary.extraMoveCharges }),
        buttonLabel: this.i18n.format('shop.buyCost', { cost: this.menuSummary.shopExtraMoveCost }),
        affordable: this.menuSummary.canBuyExtraMoveCharge,
        fill: this.menuSummary.canBuyExtraMoveCharge ? 0x8ea664 : 0xaaa193,
        onBuy: this.actions.onBuyExtraMoveCharge
      },
      {
        title: this.i18n.localize('Continue Charge'),
        detail: this.i18n.format('shop.continueDetail', { count: this.menuSummary.continueCharges }),
        buttonLabel: this.i18n.format('shop.buyCost', { cost: this.menuSummary.shopContinueCost }),
        affordable: this.menuSummary.canBuyContinueCharge,
        fill: this.menuSummary.canBuyContinueCharge ? 0x8ea664 : 0xaaa193,
        onBuy: this.actions.onBuyContinueCharge
      },
      {
        title: this.i18n.localize('Focus Pack'),
        detail: this.i18n.localize('+1 Hint, +1 Moves | Better value than buying both singles'),
        buttonLabel: this.i18n.format('shop.buyCost', { cost: this.menuSummary.shopFocusPackCost }),
        affordable: this.menuSummary.canBuyFocusPack,
        fill: this.menuSummary.canBuyFocusPack ? 0x8ea664 : 0xaaa193,
        onBuy: this.actions.onBuyFocusPack
      },
      {
        title: this.i18n.localize('Recovery Pack'),
        detail: this.i18n.localize('+1 Hint, +1 Continue | Keeps a late-stage reset stocked'),
        buttonLabel: this.i18n.format('shop.buyCost', { cost: this.menuSummary.shopRecoveryPackCost }),
        affordable: this.menuSummary.canBuyRecoveryPack,
        fill: this.menuSummary.canBuyRecoveryPack ? 0x8ea664 : 0xaaa193,
        onBuy: this.actions.onBuyRecoveryPack
      }
    ] as const;

    offers.forEach((offer, index) => {
      const rowY = 516 + index * 58;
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
        offer.buttonLabel,
        offer.fill,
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

    const title = new Text(this.i18n.localize('Android Ads QA'), new TextStyle({
      fontFamily: 'Trebuchet MS',
      fontSize: 32,
      fill: 0x33424c,
      fontWeight: 'bold'
    }));
    title.position.set(84, 388);

    const subtitle = new Text(
      this.i18n.localize('Tap a placement to trigger it from in-app input. This avoids the foreground issues seen with direct DevTools calls.'),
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

    const closeButton = new UIButton(this.width - 182, 386, 96, 44, this.i18n.localize('Close'), 0x8b7b69, () => {
      this.hideAdQaPanel();
    }, true);

    this.qaLayer.addChild(blocker, panel, title, subtitle, status, closeButton.container);

    AD_PLACEMENT_DEBUG_ACTIONS.forEach((action, index) => {
      const column = index % 3;
      const row = Math.floor(index / 3);
      const x = 84 + column * 174;
      const y = 542 + row * 52;
      const button = new UIButton(x, y, 156, 40, this.i18n.localize(AD_PLACEMENT_DEBUG_LABELS[action]), 0x94664d, () => {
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

    const title = new Text(this.helpOverlayState.firstRun ? this.i18n.localize('Welcome to Layer Sweep') : this.i18n.localize('How To Play'), new TextStyle({
      fontFamily: 'Trebuchet MS',
      fontSize: 34,
      fill: 0x34424d,
      fontWeight: 'bold'
    }));
    title.position.set(84, 248);

    const subtitle = new Text(
      this.helpOverlayState.firstRun
        ? this.i18n.localize('This first board teaches the full puzzle loop. You only need one rule at a time: remove what is actually exposed on top.')
        : this.i18n.localize('Use this quick guide whenever you need a reminder about board rules, saved boosts, or ad fallback behavior.'),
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
        title: this.i18n.localize('1. Clear The Goal Items'),
        body: this.i18n.localize('The board ends in a win when every goal item is removed before the moves counter reaches zero.')
      },
      {
        title: this.i18n.localize('2. Only Exposed Items Are Tappable'),
        body: this.i18n.localize('If an item is visually covered by something above it, it will not be clickable yet. Remove the covering pieces first.')
      },
      {
        title: this.i18n.localize('3. Special Rule Pieces'),
        body: this.i18n.localize('Hidden pieces reveal after their listed covers leave. Locked pieces wait for their key items. Linked pieces clear together in one move. Obstacles never clear.')
      },
      {
        title: this.getCarefulHelpTitle(),
        body: this.getCarefulHelpBody()
      },
      {
        title: this.getBoostMetaHelpTitle(),
        body: this.getBoostMetaHelpBody()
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
        ? this.i18n.localize('Recommended: close this guide and tap the first stage card, or jump straight in with the button below.')
        : this.i18n.localize('Menu button labels: Play for a fresh clear, Replay for a cleared board, Resume for the recommended next board.'),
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

    const closeButton = new UIButton(this.width - 190, 242, 106, 44, this.helpOverlayState.firstRun ? this.i18n.localize('Got It') : this.i18n.localize('Close'), 0x8b7b69, () => {
      this.actions.onDismissHelp();
    }, true);
    this.helpLayer.addChild(closeButton.container);

    if (this.helpOverlayState.firstRun) {
      const startButton = new UIButton(84, 828, 192, 46, this.i18n.localize('Play Stage 1'), 0x8ea664, () => {
        this.actions.onDismissHelp();
        this.menuLayer.visible = false;
        this.actions.onStartStage(0);
      }, true);
      this.helpLayer.addChild(startButton.container);
    }
  }

  private getCarefulHelpTitle(): string {
    switch (this.i18n.getLanguage()) {
      case 'ko':
        return '4. 신중 보드는 떠보기 탭도 벌점을 줍니다';
      case 'ja':
        return '4. 慎重ボードは様子見タップにも代償があります';
      default:
        return '4. Careful Boards Punish Probing';
    }
  }

  private getCarefulHelpBody(): string {
    switch (this.i18n.getLanguage()) {
      case 'ko':
        return '6스테이지부터는 잠긴 조각, 장애물, 아직 준비되지 않은 연결 짝을 누르면 이동 1을 잃습니다. 떠보기 전에 보드를 읽어야 합니다.';
      case 'ja':
        return 'ステージ 6 以降は、ロック中のピース、障害物、まだ準備できていないリンクペアをタップすると 1 ムーブ失います。様子見の前に盤面を読んでください。';
      default:
        return 'From stage 6 onward, tapping locked pieces, blockers, or unready linked pairs costs 1 move. Read the board before you probe.';
    }
  }

  private getBoostMetaHelpTitle(): string {
    switch (this.i18n.getLanguage()) {
      case 'ko':
        return '5. 저장 부스트와 일일 플레이';
      case 'ja':
        return '5. 保存ブーストとデイリープレイ';
      default:
        return '5. Saved Boosts And Daily Plays';
    }
  }

  private getBoostMetaHelpBody(): string {
    switch (this.i18n.getLanguage()) {
      case 'ko':
        return '상점에서 확보한 힌트, +2 이동, 이어하기가 먼저 소모됩니다. 기본 일일 플레이는 10회이고, 보상형 광고는 +5회, 데일리 스윕 패스는 활성화된 동안 매일 +10회를 더합니다.';
      case 'ja':
        return 'ショップで確保したヒント、+2 ムーブ、コンティニューが先に消費されます。基本のデイリープレイは 10 回で、報酬広告は +5 回、デイリースイープパスは有効中毎日 +10 回を追加します。';
      default:
        return 'Hints, +2 moves, and continues from the shop are spent first. You start with 10 plays per day, rewarded ads add +5 more, and the Daily Sweep Pass adds +10 every day while active.';
    }
  }
}
