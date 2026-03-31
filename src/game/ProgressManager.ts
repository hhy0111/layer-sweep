import {
  ChargeSpendResult,
  DailyPlayBundleClaimResult,
  DailyPlaySpendResult,
  DailyPlayStatus,
  DailyRewardClaimResult,
  DailyRewardStatus,
  GameProgressData,
  HintSpendResult,
  ShopPurchaseResult,
  StageClearProgressResult
} from './core/types';

const STORAGE_KEY = 'layer-sweep-progress-v1';
const PROGRESS_VERSION = 4;
const DEFAULT_HINT_CHARGES = 3;
const DAILY_BASE_PLAY_ATTEMPTS = 10;
const DAILY_AD_BUNDLE_ATTEMPTS = 5;
const DAILY_REWARD_TABLE = [
  { coins: 20, hints: 0 },
  { coins: 30, hints: 0 },
  { coins: 45, hints: 1 },
  { coins: 60, hints: 0 },
  { coins: 80, hints: 1 },
  { coins: 100, hints: 1 },
  { coins: 140, hints: 2 }
] as const;

function clampInteger(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return fallback;
  }

  const normalized = Math.floor(value);
  return Math.min(max, Math.max(min, normalized));
}

function sanitizeScoreMap(candidate: unknown): Record<string, number> {
  if (!candidate || typeof candidate !== 'object') {
    return {};
  }

  const scores: Record<string, number> = {};

  for (const [stageId, value] of Object.entries(candidate)) {
    if (typeof value === 'number' && Number.isFinite(value) && value >= 0) {
      scores[stageId] = Math.floor(value);
    }
  }

  return scores;
}

function sanitizeStringList(candidate: unknown): string[] {
  if (!Array.isArray(candidate)) {
    return [];
  }

  return [...new Set(candidate.filter((value): value is string => typeof value === 'string' && value.length > 0))];
}

function parseDateKey(value: unknown): number | null {
  if (typeof value !== 'string') {
    return null;
  }

  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) {
    return null;
  }

  const [, yearText, monthText, dayText] = match;
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  const timestamp = Date.UTC(year, month - 1, day);
  const date = new Date(timestamp);

  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }

  return timestamp;
}

function getDayDelta(previousDateKey: string | null, currentDateKey: string): number | null {
  const previousTimestamp = parseDateKey(previousDateKey);
  const currentTimestamp = parseDateKey(currentDateKey);

  if (previousTimestamp === null || currentTimestamp === null) {
    return null;
  }

  return Math.round((currentTimestamp - previousTimestamp) / 86400000);
}

function cloneProgress(progress: GameProgressData): GameProgressData {
  return {
    version: progress.version,
    unlockedStageCount: progress.unlockedStageCount,
    lastPlayedStageIndex: progress.lastPlayedStageIndex,
    completedStageIds: [...progress.completedStageIds],
    bestCoinsByStage: { ...progress.bestCoinsByStage },
    bestMovesLeftByStage: { ...progress.bestMovesLeftByStage },
    totalCoins: progress.totalCoins,
    hintCharges: progress.hintCharges,
    extraMoveCharges: progress.extraMoveCharges,
    continueCharges: progress.continueCharges,
    collectedItemIds: [...progress.collectedItemIds],
    lastDailyRewardDate: progress.lastDailyRewardDate,
    dailyRewardStreak: progress.dailyRewardStreak,
    dailyPlayDate: progress.dailyPlayDate,
    dailyAttemptsUsed: progress.dailyAttemptsUsed,
    dailyAdBundleClaims: progress.dailyAdBundleClaims
  };
}

export class ProgressManager {
  private progress: GameProgressData;

  constructor(private readonly stageCount: number) {
    this.progress = this.load();
  }

  getSnapshot(): GameProgressData {
    return cloneProgress(this.progress);
  }

  isUnlocked(index: number): boolean {
    return index >= 0 && index < this.progress.unlockedStageCount;
  }

  markStageOpened(index: number): void {
    const maxIndex = Math.max(0, this.progress.unlockedStageCount - 1);
    const normalizedIndex = clampInteger(index, 0, maxIndex, 0);

    if (this.progress.lastPlayedStageIndex === normalizedIndex) {
      return;
    }

    this.progress.lastPlayedStageIndex = normalizedIndex;
    this.save();
  }

  recordStageClear(stageId: string, stageIndex: number, coins: number, movesLeft: number): StageClearProgressResult {
    const normalizedIndex = clampInteger(stageIndex, 0, Math.max(0, this.stageCount - 1), 0);
    const safeCoins = Math.max(0, Math.floor(coins));
    const safeMovesLeft = Math.max(0, Math.floor(movesLeft));

    if (!this.progress.completedStageIds.includes(stageId)) {
      this.progress.completedStageIds = [...this.progress.completedStageIds, stageId];
    }

    this.progress.bestCoinsByStage[stageId] = Math.max(this.progress.bestCoinsByStage[stageId] ?? 0, safeCoins);
    this.progress.bestMovesLeftByStage[stageId] = Math.max(this.progress.bestMovesLeftByStage[stageId] ?? 0, safeMovesLeft);
    this.progress.totalCoins += safeCoins;

    let newlyUnlockedStageIndex: number | null = null;
    const nextStageIndex = normalizedIndex + 1;

    if (nextStageIndex < this.stageCount && nextStageIndex >= this.progress.unlockedStageCount) {
      this.progress.unlockedStageCount = nextStageIndex + 1;
      newlyUnlockedStageIndex = nextStageIndex;
    }

    const preferredStageIndex = nextStageIndex < this.progress.unlockedStageCount ? nextStageIndex : normalizedIndex;
    this.progress.lastPlayedStageIndex = preferredStageIndex;
    this.save();

    return {
      newlyUnlockedStageIndex,
      progress: this.getSnapshot()
    };
  }

  recordCollectedItems(itemIds: string[]): string[] {
    const newItems = itemIds.filter((itemId) => !this.progress.collectedItemIds.includes(itemId));

    if (newItems.length === 0) {
      return [];
    }

    this.progress.collectedItemIds = [...this.progress.collectedItemIds, ...newItems];
    this.save();
    return newItems;
  }

  spendHintCharge(): HintSpendResult {
    const spendResult = this.spendCharge('hintCharges');
    return {
      success: spendResult.success,
      remainingHints: spendResult.remainingCharges,
      progress: spendResult.progress
    };
  }

  grantHintCharges(amount: number): GameProgressData {
    return this.grantCharge('hintCharges', amount);
  }

  spendExtraMoveCharge(): ChargeSpendResult {
    return this.spendCharge('extraMoveCharges');
  }

  grantExtraMoveCharges(amount: number): GameProgressData {
    return this.grantCharge('extraMoveCharges', amount);
  }

  spendContinueCharge(): ChargeSpendResult {
    return this.spendCharge('continueCharges');
  }

  grantContinueCharges(amount: number): GameProgressData {
    return this.grantCharge('continueCharges', amount);
  }

  grantCoins(amount: number): GameProgressData {
    const safeAmount = Math.max(0, Math.floor(amount));
    if (safeAmount <= 0) {
      return this.getSnapshot();
    }

    this.progress.totalCoins += safeAmount;
    this.save();
    return this.getSnapshot();
  }

  purchaseHintCharge(cost: number): ShopPurchaseResult {
    return this.purchase(cost, () => {
      this.progress.hintCharges += 1;
    });
  }

  purchaseExtraMoveCharge(cost: number): ShopPurchaseResult {
    return this.purchase(cost, () => {
      this.progress.extraMoveCharges += 1;
    });
  }

  purchaseContinueCharge(cost: number): ShopPurchaseResult {
    return this.purchase(cost, () => {
      this.progress.continueCharges += 1;
    });
  }

  purchaseFocusPack(cost: number): ShopPurchaseResult {
    return this.purchase(cost, () => {
      this.progress.hintCharges += 1;
      this.progress.extraMoveCharges += 1;
    });
  }

  purchaseRecoveryPack(cost: number): ShopPurchaseResult {
    return this.purchase(cost, () => {
      this.progress.hintCharges += 1;
      this.progress.continueCharges += 1;
    });
  }

  getDailyRewardStatus(todayKey: string): DailyRewardStatus {
    const delta = getDayDelta(this.progress.lastDailyRewardDate, todayKey);
    const claimable = delta !== 0;
    const streak = claimable
      ? delta === 1
        ? Math.min(DAILY_REWARD_TABLE.length, Math.max(1, this.progress.dailyRewardStreak + 1))
        : 1
      : Math.max(1, this.progress.dailyRewardStreak || 1);
    const rewardEntry = DAILY_REWARD_TABLE[Math.max(0, Math.min(DAILY_REWARD_TABLE.length - 1, streak - 1))];

    return {
      claimable,
      rewardCoins: rewardEntry.coins,
      rewardHints: rewardEntry.hints,
      streak
    };
  }

  claimDailyReward(todayKey: string): DailyRewardClaimResult {
    const status = this.getDailyRewardStatus(todayKey);

    if (!status.claimable) {
      return {
        ...status,
        claimed: false,
        progress: this.getSnapshot()
      };
    }

    this.progress.lastDailyRewardDate = todayKey;
    this.progress.dailyRewardStreak = status.streak;
    this.progress.totalCoins += status.rewardCoins;
    this.progress.hintCharges += status.rewardHints;
    this.save();

    return {
      ...status,
      claimed: true,
      progress: this.getSnapshot()
    };
  }

  getDailyPlayStatus(todayKey: string, paidBonusAttempts: number): DailyPlayStatus {
    this.resetDailyPlayWindowIfNeeded(todayKey);
    const safePaidBonusAttempts = Math.max(0, Math.floor(paidBonusAttempts));
    const adBundleClaims = Math.max(0, this.progress.dailyAdBundleClaims);
    const adBonusAttempts = adBundleClaims * DAILY_AD_BUNDLE_ATTEMPTS;
    const totalAttempts = DAILY_BASE_PLAY_ATTEMPTS + safePaidBonusAttempts + adBonusAttempts;
    const attemptsUsed = Math.max(0, Math.min(totalAttempts, this.progress.dailyAttemptsUsed));
    const attemptsRemaining = Math.max(0, totalAttempts - attemptsUsed);

    return {
      dateKey: todayKey,
      baseAttempts: DAILY_BASE_PLAY_ATTEMPTS,
      paidBonusAttempts: safePaidBonusAttempts,
      adBundleClaims,
      adBonusAttempts,
      attemptsUsed,
      totalAttempts,
      attemptsRemaining,
      canSpendAttempt: attemptsRemaining > 0
    };
  }

  spendDailyPlayAttempt(todayKey: string, paidBonusAttempts: number): DailyPlaySpendResult {
    const status = this.getDailyPlayStatus(todayKey, paidBonusAttempts);

    if (!status.canSpendAttempt) {
      return {
        ...status,
        success: false,
        progress: this.getSnapshot()
      };
    }

    this.progress.dailyAttemptsUsed += 1;
    this.save();

    return {
      ...this.getDailyPlayStatus(todayKey, paidBonusAttempts),
      success: true,
      progress: this.getSnapshot()
    };
  }

  claimDailyAdPlayBundle(todayKey: string, paidBonusAttempts: number): DailyPlayBundleClaimResult {
    this.getDailyPlayStatus(todayKey, paidBonusAttempts);
    this.progress.dailyAdBundleClaims += 1;
    this.save();

    return {
      ...this.getDailyPlayStatus(todayKey, paidBonusAttempts),
      claimed: true,
      bundleSize: DAILY_AD_BUNDLE_ATTEMPTS,
      progress: this.getSnapshot()
    };
  }

  private createDefaultProgress(): GameProgressData {
    return {
      version: PROGRESS_VERSION,
      unlockedStageCount: this.stageCount > 0 ? 1 : 0,
      lastPlayedStageIndex: 0,
      completedStageIds: [],
      bestCoinsByStage: {},
      bestMovesLeftByStage: {},
      totalCoins: 0,
      hintCharges: DEFAULT_HINT_CHARGES,
      extraMoveCharges: 0,
      continueCharges: 0,
      collectedItemIds: [],
      lastDailyRewardDate: null,
      dailyRewardStreak: 0,
      dailyPlayDate: null,
      dailyAttemptsUsed: 0,
      dailyAdBundleClaims: 0
    };
  }

  private load(): GameProgressData {
    const fallback = this.createDefaultProgress();

    if (typeof window === 'undefined' || !window.localStorage) {
      return fallback;
    }

    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return fallback;
      }

      const parsed = JSON.parse(raw) as Partial<GameProgressData>;
      return this.normalize(parsed);
    } catch {
      return fallback;
    }
  }

  private normalize(candidate: Partial<GameProgressData> | null | undefined): GameProgressData {
    const fallback = this.createDefaultProgress();

    if (!candidate || typeof candidate !== 'object') {
      return fallback;
    }

    const unlockedStageCount = clampInteger(candidate.unlockedStageCount, 1, Math.max(1, this.stageCount), fallback.unlockedStageCount);
    const completedStageIds = sanitizeStringList(candidate.completedStageIds);
    const bestCoinsByStage = sanitizeScoreMap(candidate.bestCoinsByStage);
    const bestMovesLeftByStage = sanitizeScoreMap(candidate.bestMovesLeftByStage);
    const lastPlayedStageIndex = clampInteger(
      candidate.lastPlayedStageIndex,
      0,
      Math.max(0, unlockedStageCount - 1),
      0
    );
    const totalCoins = clampInteger(candidate.totalCoins, 0, 999999, 0);
    const hintCharges = clampInteger(candidate.hintCharges, 0, 99, DEFAULT_HINT_CHARGES);
    const extraMoveCharges = clampInteger((candidate as Partial<GameProgressData>).extraMoveCharges, 0, 99, 0);
    const continueCharges = clampInteger((candidate as Partial<GameProgressData>).continueCharges, 0, 99, 0);
    const collectedItemIds = sanitizeStringList(candidate.collectedItemIds);
    const lastDailyRewardDate = parseDateKey(candidate.lastDailyRewardDate) === null
      ? null
      : (candidate.lastDailyRewardDate as string);
    const dailyRewardStreak = clampInteger(candidate.dailyRewardStreak, 0, DAILY_REWARD_TABLE.length, 0);
    const dailyPlayDate = parseDateKey((candidate as Partial<GameProgressData>).dailyPlayDate) === null
      ? null
      : ((candidate as Partial<GameProgressData>).dailyPlayDate as string);
    const dailyAttemptsUsed = clampInteger((candidate as Partial<GameProgressData>).dailyAttemptsUsed, 0, 999, 0);
    const dailyAdBundleClaims = clampInteger((candidate as Partial<GameProgressData>).dailyAdBundleClaims, 0, 999, 0);

    return {
      version: PROGRESS_VERSION,
      unlockedStageCount,
      lastPlayedStageIndex,
      completedStageIds,
      bestCoinsByStage,
      bestMovesLeftByStage,
      totalCoins,
      hintCharges,
      extraMoveCharges,
      continueCharges,
      collectedItemIds,
      lastDailyRewardDate,
      dailyRewardStreak,
      dailyPlayDate,
      dailyAttemptsUsed,
      dailyAdBundleClaims
    };
  }

  private resetDailyPlayWindowIfNeeded(todayKey: string): void {
    if (this.progress.dailyPlayDate === todayKey) {
      return;
    }

    this.progress.dailyPlayDate = todayKey;
    this.progress.dailyAttemptsUsed = 0;
    this.progress.dailyAdBundleClaims = 0;
    this.save();
  }

  private spendCharge(chargeKey: 'hintCharges' | 'extraMoveCharges' | 'continueCharges'): ChargeSpendResult {
    if (this.progress[chargeKey] <= 0) {
      return {
        success: false,
        remainingCharges: 0,
        progress: this.getSnapshot()
      };
    }

    this.progress[chargeKey] -= 1;
    this.save();

    return {
      success: true,
      remainingCharges: this.progress[chargeKey],
      progress: this.getSnapshot()
    };
  }

  private grantCharge(chargeKey: 'hintCharges' | 'extraMoveCharges' | 'continueCharges', amount: number): GameProgressData {
    const safeAmount = Math.max(0, Math.floor(amount));
    if (safeAmount <= 0) {
      return this.getSnapshot();
    }

    this.progress[chargeKey] += safeAmount;
    this.save();
    return this.getSnapshot();
  }

  private purchase(cost: number, applyInventory: () => void): ShopPurchaseResult {
    const safeCost = Math.max(0, Math.floor(cost));
    if (safeCost <= 0 || this.progress.totalCoins < safeCost) {
      return {
        success: false,
        remainingCoins: this.progress.totalCoins,
        progress: this.getSnapshot()
      };
    }

    this.progress.totalCoins -= safeCost;
    applyInventory();
    this.save();

    return {
      success: true,
      remainingCoins: this.progress.totalCoins,
      progress: this.getSnapshot()
    };
  }

  private save(): void {
    if (typeof window === 'undefined' || !window.localStorage) {
      return;
    }

    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.progress));
    } catch {
      // Ignore persistence failures so gameplay can continue.
    }
  }
}
