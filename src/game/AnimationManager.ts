interface Tween {
  duration: number;
  elapsed: number;
  easing: (t: number) => number;
  onUpdate: (value: number) => void;
  onComplete?: () => void;
}

export class AnimationManager {
  private tweens: Tween[] = [];

  add(
    duration: number,
    onUpdate: (value: number) => void,
    onComplete?: () => void,
    easing: (t: number) => number = AnimationManager.easeOutCubic
  ): void {
    this.tweens.push({
      duration: Math.max(duration, 0.0001),
      elapsed: 0,
      easing,
      onUpdate,
      onComplete
    });
    onUpdate(0);
  }

  update(deltaSeconds: number): void {
    const remaining: Tween[] = [];

    for (const tween of this.tweens) {
      tween.elapsed += deltaSeconds;
      const progress = Math.min(1, tween.elapsed / tween.duration);
      tween.onUpdate(tween.easing(progress));

      if (progress >= 1) {
        tween.onComplete?.();
      } else {
        remaining.push(tween);
      }
    }

    this.tweens = remaining;
  }

  static easeOutCubic(t: number): number {
    return 1 - (1 - t) ** 3;
  }
}
