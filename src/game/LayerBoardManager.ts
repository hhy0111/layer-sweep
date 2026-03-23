import { Container, Graphics } from 'pixi.js';
import { AnimationManager } from './AnimationManager';
import { EffectManager } from './EffectManager';
import { ObjectEntity } from './ObjectEntity';
import {
  BoardActionResult,
  RuntimeObjectState,
  StageData,
  VisibleObjectSnapshot
} from './core/types';
import { paletteMap } from './data/palette';

export class LayerBoardManager {
  private readonly boardPanel = new Graphics();
  private readonly boardFrame = new Graphics();
  private readonly objectLayer = new Container();
  private stage: StageData | null = null;
  private readonly states = new Map<string, RuntimeObjectState>();
  private readonly entities = new Map<string, ObjectEntity>();

  constructor(
    private readonly root: Container,
    private readonly animations: AnimationManager,
    private readonly effects: EffectManager,
    private readonly log: (message: string) => void
  ) {
    this.root.addChild(this.boardPanel, this.boardFrame, this.objectLayer);
  }

  clear(): void {
    this.stage = null;
    this.states.clear();
    this.entities.clear();
    const children = this.objectLayer.removeChildren();
    for (const child of children) {
      child.destroy({ children: true });
    }
  }

  loadStage(stage: StageData): void {
    this.clear();
    this.stage = stage;
    this.drawBoard(stage.board.width, stage.board.height);

    const sortedObjects = [...stage.objects].sort((left, right) => left.layer - right.layer);

    for (const objectData of sortedObjects) {
      const runtimeState: RuntimeObjectState = {
        data: objectData,
        removed: false,
        removing: false,
        visible: false,
        locked: false,
        hintedUntil: 0,
        justRevealed: false
      };
      const entity = new ObjectEntity(objectData);
      this.states.set(objectData.id, runtimeState);
      this.entities.set(objectData.id, entity);
      this.objectLayer.addChild(entity.display);
    }

    this.refreshRuntimeState(0, true);
  }

  update(deltaSeconds: number, timeSeconds: number): void {
    for (const state of this.states.values()) {
      const entity = this.entities.get(state.data.id);
      if (!entity) {
        continue;
      }

      entity.update(deltaSeconds, state, timeSeconds);
      state.justRevealed = false;
    }
  }

  handlePointer(x: number, y: number, timeSeconds: number): BoardActionResult {
    if (!this.stage) {
      return { success: false, reason: 'empty' };
    }

    const target = this.resolveTopTargetAt(x, y);

    if (!target) {
      return { success: false, reason: 'empty' };
    }

    if (target.data.removable === false || target.data.type === 'obstacle') {
      return { success: false, reason: 'obstacle', clickId: target.data.id };
    }

    if (target.locked) {
      return { success: false, reason: 'locked', clickId: target.data.id };
    }

    let removals = [target];

    if (target.data.linkedGroup) {
      const groupMembers = [...this.states.values()]
        .filter(
          (state) =>
            state.data.linkedGroup === target.data.linkedGroup && !state.removed && !state.removing
        )
        .sort((left, right) => left.data.layer - right.data.layer);

      const allLinkedReady = groupMembers.every((state) => this.isClickable(state));
      if (!allLinkedReady) {
        return { success: false, reason: 'linked-blocked', clickId: target.data.id };
      }

      removals = groupMembers;
    }

    const removedIds: string[] = [];
    const removedCollectibleIds: string[] = [];
    let rewardCoins = 0;

    for (const state of removals) {
      this.removeState(state);
      removedIds.push(state.data.id);
      if (state.data.type === 'collectible') {
        removedCollectibleIds.push(state.data.id);
      }
      rewardCoins += 2 + (state.data.rewardCoins ?? 0);
    }

    this.refreshRuntimeState(timeSeconds, false);
    this.log(`Removed ${removedIds.join(', ')}`);

    return {
      success: true,
      removedIds,
      removedCollectibleIds,
      rewardCoins,
      chainSize: removals.length,
      clickId: target.data.id
    };
  }

  peekHintTargetId(): string | undefined {
    return this.pickHintTarget()?.data.id;
  }

  applyHint(timeSeconds: number): string | undefined {
    const hintTarget = this.pickHintTarget();

    if (!hintTarget) {
      return undefined;
    }

    hintTarget.hintedUntil = timeSeconds + 2.2;
    return hintTarget.data.id;
  }

  areGoalsComplete(): boolean {
    if (!this.stage) {
      return false;
    }

    return this.stage.goalIds.every((goalId) => this.states.get(goalId)?.removed);
  }

  getRemainingGoalCount(): number {
    if (!this.stage) {
      return 0;
    }

    return this.stage.goalIds.filter((goalId) => !this.states.get(goalId)?.removed).length;
  }

  getTotalGoalCount(): number {
    return this.stage?.goalIds.length ?? 0;
  }

  getVisibleSnapshots(): VisibleObjectSnapshot[] {
    return [...this.states.values()]
      .filter((state) => state.visible && !state.removed)
      .sort((left, right) => left.data.layer - right.data.layer)
      .map((state) => ({
        id: state.data.id,
        type: state.data.type,
        x: state.data.x,
        y: state.data.y,
        layer: state.data.layer,
        locked: state.locked,
        goal: Boolean(state.data.goal)
      }));
  }

  getClickableIds(): string[] {
    return [...this.states.values()]
      .filter((state) => this.isClickable(state))
      .sort((left, right) => right.data.layer - left.data.layer)
      .map((state) => state.data.id);
  }

  private pickHintTarget(): RuntimeObjectState | undefined {
    const clickableGoals = [...this.states.values()]
      .filter((state) => Boolean(state.data.goal) && this.isClickable(state))
      .sort((left, right) => right.data.layer - left.data.layer);

    if (clickableGoals[0]) {
      return clickableGoals[0];
    }

    const lockedGoal = [...this.states.values()]
      .filter((state) => Boolean(state.data.goal) && state.visible && !state.removed && state.locked)
      .sort((left, right) => right.data.layer - left.data.layer)[0];

    if (lockedGoal?.data.lockedBy) {
      for (const dependencyId of lockedGoal.data.lockedBy) {
        const dependency = this.states.get(dependencyId);
        if (dependency && this.isClickable(dependency)) {
          return dependency;
        }
      }
    }

    return [...this.states.values()].find((state) => this.isClickable(state));
  }

  private resolveTopTargetAt(x: number, y: number): RuntimeObjectState | undefined {
    const sorted = [...this.states.values()]
      .filter((state) => state.visible && !state.removed)
      .sort((left, right) => right.data.layer - left.data.layer);

    for (const state of sorted) {
      const entity = this.entities.get(state.data.id);
      if (entity?.containsPoint(x, y)) {
        return state;
      }
    }

    return undefined;
  }

  private removeState(state: RuntimeObjectState): void {
    state.removed = true;
    state.removing = true;
    state.hintedUntil = 0;

    const entity = this.entities.get(state.data.id);
    if (!entity) {
      return;
    }

    const palette = paletteMap[state.data.palette] ?? paletteMap.cream;
    this.effects.burst(state.data.x, state.data.y, palette.accent, state.data.linkedGroup ? 10 : 8);

    entity.display.visible = true;
    entity.display.alpha = 1;
    entity.display.scale.set(1);
    entity.display.rotation = 0;

    this.animations.add(
      0.22,
      (value) => {
        entity.display.alpha = 1 - value;
        const scale = 1 - 0.18 * value;
        entity.display.scale.set(scale);
        entity.display.rotation = 0.08 * value;
      },
      () => {
        state.removing = false;
        entity.display.visible = false;
        entity.display.alpha = 1;
        entity.display.scale.set(1);
        entity.display.rotation = 0;
      }
    );
  }

  private refreshRuntimeState(timeSeconds: number, initial: boolean): void {
    for (const state of this.states.values()) {
      const wasVisible = state.visible;
      state.visible = this.isVisible(state);
      state.locked = this.isLocked(state);

      const entity = this.entities.get(state.data.id);
      if (!entity) {
        continue;
      }

      if (!initial && !wasVisible && state.visible && !state.removed) {
        entity.reset();
        entity.display.alpha = 0;
        entity.display.scale.set(0.86);
        entity.triggerReveal();
        state.justRevealed = true;
        this.animations.add(
          0.18,
          (value) => {
            entity.display.alpha = value;
            const scale = 0.86 + 0.14 * value;
            entity.display.scale.set(scale);
          },
          () => {
            entity.display.alpha = 1;
            entity.display.scale.set(1);
          }
        );
      } else if (initial && state.visible) {
        entity.reset();
      }

      if (!state.visible && !state.removing && !state.removed) {
        entity.display.visible = false;
      }

      if (state.hintedUntil < timeSeconds) {
        state.hintedUntil = 0;
      }
    }
  }

  private isVisible(state: RuntimeObjectState): boolean {
    const hiddenBy = state.data.hiddenBy ?? [];
    return hiddenBy.every((dependencyId) => this.states.get(dependencyId)?.removed);
  }

  private isLocked(state: RuntimeObjectState): boolean {
    const lockedBy = state.data.lockedBy ?? [];
    return lockedBy.some((dependencyId) => !this.states.get(dependencyId)?.removed);
  }

  private isClickable(state: RuntimeObjectState): boolean {
    return (
      state.visible &&
      !state.removed &&
      !state.removing &&
      !state.locked &&
      state.data.removable !== false &&
      state.data.type !== 'obstacle'
    );
  }

  private drawBoard(width: number, height: number): void {
    this.boardPanel.clear();
    this.boardPanel.beginFill(0xf8f3e7, 0.92);
    this.boardPanel.drawRoundedRect(0, 0, width, height, 42);
    this.boardPanel.endFill();

    this.boardFrame.clear();
    this.boardFrame.lineStyle(8, 0xe4d9c6, 0.9);
    this.boardFrame.drawRoundedRect(0, 0, width, height, 42);

    this.boardFrame.lineStyle(3, 0xffffff, 0.65);
    this.boardFrame.drawRoundedRect(12, 12, width - 24, height - 24, 32);
  }
}
