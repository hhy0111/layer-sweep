export type GameMode = 'boot' | 'menu' | 'loading' | 'playing' | 'result';

export type ObjectType =
  | 'normal'
  | 'locked'
  | 'hidden'
  | 'linked'
  | 'obstacle'
  | 'collectible';

export type ObjectShape = 'rounded' | 'circle' | 'capsule' | 'sheet';

export interface StageObjectData {
  id: string;
  label: string;
  type: ObjectType;
  shape: ObjectShape;
  x: number;
  y: number;
  width: number;
  height: number;
  layer: number;
  palette: string;
  goal?: boolean;
  removable?: boolean;
  hiddenBy?: string[];
  lockedBy?: string[];
  linkedGroup?: string;
  rewardCoins?: number;
}

export interface StageData {
  id: string;
  name: string;
  theme: string;
  description: string;
  moves: number;
  targetCoins: number;
  board: {
    width: number;
    height: number;
  };
  goalIds: string[];
  objects: StageObjectData[];
}

export interface GameProgressData {
  version: number;
  unlockedStageCount: number;
  lastPlayedStageIndex: number;
  completedStageIds: string[];
  bestCoinsByStage: Record<string, number>;
  bestMovesLeftByStage: Record<string, number>;
  totalCoins: number;
  hintCharges: number;
  extraMoveCharges: number;
  continueCharges: number;
  collectedItemIds: string[];
  lastDailyRewardDate: string | null;
  dailyRewardStreak: number;
  dailyPlayDate: string | null;
  dailyAttemptsUsed: number;
  dailyAdBundleClaims: number;
}

export interface StageClearProgressResult {
  newlyUnlockedStageIndex: number | null;
  progress: GameProgressData;
}

export interface DailyRewardStatus {
  claimable: boolean;
  rewardCoins: number;
  rewardHints: number;
  streak: number;
}

export interface DailyRewardClaimResult extends DailyRewardStatus {
  claimed: boolean;
  progress: GameProgressData;
}

export interface DailyPlayStatus {
  dateKey: string;
  baseAttempts: number;
  paidBonusAttempts: number;
  adBundleClaims: number;
  adBonusAttempts: number;
  attemptsUsed: number;
  totalAttempts: number;
  attemptsRemaining: number;
  canSpendAttempt: boolean;
}

export interface DailyPlaySpendResult extends DailyPlayStatus {
  success: boolean;
  progress: GameProgressData;
}

export interface DailyPlayBundleClaimResult extends DailyPlayStatus {
  claimed: boolean;
  bundleSize: number;
  progress: GameProgressData;
}

export interface HintSpendResult {
  success: boolean;
  remainingHints: number;
  progress: GameProgressData;
}

export interface ChargeSpendResult {
  success: boolean;
  remainingCharges: number;
  progress: GameProgressData;
}

export interface ShopPurchaseResult {
  success: boolean;
  remainingCoins: number;
  progress: GameProgressData;
}

export interface RuntimeObjectState {
  data: StageObjectData;
  removed: boolean;
  removing: boolean;
  visible: boolean;
  locked: boolean;
  hintedUntil: number;
  justRevealed: boolean;
}

export interface BoardActionResult {
  success: boolean;
  reason?:
    | 'none'
    | 'blocked'
    | 'locked'
    | 'obstacle'
    | 'linked-blocked'
    | 'empty'
    | 'menu';
  removedIds?: string[];
  removedCollectibleIds?: string[];
  rewardCoins?: number;
  chainSize?: number;
  hintTargetId?: string;
  clickId?: string;
}

export interface VisibleObjectSnapshot {
  id: string;
  type: ObjectType;
  x: number;
  y: number;
  layer: number;
  locked: boolean;
  goal: boolean;
}
