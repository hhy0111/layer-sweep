import { Container, Graphics, Sprite } from 'pixi.js';
import { RuntimeObjectState, StageObjectData, ObjectShape } from './core/types';
import {
  importedAssetManifest,
  objectAssetById,
  objectAssetTransforms,
  overlayAssetByKey
} from './data/assetManifest';
import { paletteMap } from './data/palette';

export class ObjectEntity {
  readonly display = new Container();

  private readonly shadow = new Graphics();
  private readonly outline = new Graphics();
  private readonly base = new Graphics();
  private readonly accent = new Graphics();
  private readonly badge = new Graphics();
  private readonly assetLayer = new Container();
  private readonly objectAssetName?: string;
  private readonly objectSprite?: Sprite;
  private readonly lockSprite?: Sprite;
  private readonly linkSprite?: Sprite;
  private revealTimer = 0;

  constructor(private readonly data: StageObjectData) {
    this.objectAssetName = objectAssetById[data.id];
    if (this.objectAssetName && importedAssetManifest[this.objectAssetName]?.wired) {
      this.objectSprite = Sprite.from(importedAssetManifest[this.objectAssetName].url);
      this.objectSprite.anchor.set(0.5);
      this.assetLayer.addChild(this.objectSprite);
    }

    const lockAssetName = overlayAssetByKey.lock;
    if (importedAssetManifest[lockAssetName]?.wired) {
      this.lockSprite = Sprite.from(importedAssetManifest[lockAssetName].url);
      this.lockSprite.anchor.set(0.5);
      this.lockSprite.visible = false;
      this.assetLayer.addChild(this.lockSprite);
    }

    const linkAssetName = overlayAssetByKey.link;
    if (importedAssetManifest[linkAssetName]?.wired) {
      this.linkSprite = Sprite.from(importedAssetManifest[linkAssetName].url);
      this.linkSprite.anchor.set(0.5);
      this.linkSprite.visible = false;
      this.assetLayer.addChild(this.linkSprite);
    }

    this.display.addChild(this.shadow, this.outline, this.base, this.accent, this.assetLayer, this.badge);
    this.reset();
  }

  reset(): void {
    this.display.position.set(this.data.x, this.data.y);
    this.display.visible = true;
    this.display.alpha = 1;
    this.display.scale.set(1);
    this.display.rotation = 0;
    this.revealTimer = 0;
  }

  triggerReveal(): void {
    this.revealTimer = 0.35;
  }

  update(deltaSeconds: number, runtime: RuntimeObjectState, timeSeconds: number): void {
    if (!runtime.visible && !runtime.removing && !runtime.removed) {
      this.display.visible = false;
      return;
    }

    if (runtime.removed && !runtime.removing) {
      this.display.visible = false;
      return;
    }

    this.display.visible = true;
    this.display.position.set(this.data.x, this.data.y);
    this.revealTimer = Math.max(0, this.revealTimer - deltaSeconds);
    this.redraw(runtime, runtime.hintedUntil > timeSeconds);
  }

  containsPoint(x: number, y: number): boolean {
    const dx = x - this.data.x;
    const dy = y - this.data.y;
    const halfWidth = this.data.width / 2;
    const halfHeight = this.data.height / 2;

    if (this.data.shape === 'circle') {
      const radius = Math.min(halfWidth, halfHeight);
      return dx * dx + dy * dy <= radius * radius;
    }

    return Math.abs(dx) <= halfWidth && Math.abs(dy) <= halfHeight;
  }

  private redraw(runtime: RuntimeObjectState, hinted: boolean): void {
    const palette = paletteMap[this.data.palette] ?? paletteMap.cream;
    const width = this.data.width;
    const height = this.data.height;
    const revealBoost = this.revealTimer > 0 ? this.revealTimer / 0.35 : 0;
    const isObstacle = this.data.removable === false || this.data.type === 'obstacle';
    const hasSprite = Boolean(this.objectSprite && this.objectAssetName);

    this.shadow.clear();
    if (hasSprite) {
      const shadowWidth = Math.max(36, width * (this.data.shape === 'capsule' ? 0.34 : 0.54));
      const shadowHeight = Math.max(16, height * (this.data.shape === 'capsule' ? 0.16 : 0.18));
      this.shadow.position.set(0, height * 0.22);
      this.shadow.beginFill(palette.shadow, isObstacle ? 0.09 : 0.12);
      this.shadow.drawEllipse(0, 0, shadowWidth / 2, shadowHeight / 2);
      this.shadow.endFill();
    } else {
      this.shadow.position.set(0, 10);
      this.shadow.beginFill(palette.shadow, 0.18);
      this.drawShape(this.shadow, this.data.shape, width + 8, height + 8);
      this.shadow.endFill();
    }

    this.outline.clear();
    if (hinted || revealBoost > 0) {
      const hintColor = hinted ? 0xffe08b : 0xf8f3d9;
      const alpha = hinted ? 0.95 : 0.45 + revealBoost * 0.45;
      this.outline.lineStyle(8, hintColor, alpha);
      this.drawShape(this.outline, this.data.shape, width + 14, height + 14);
    }

    if (hasSprite && this.objectSprite && this.objectAssetName) {
      this.base.clear();
      this.accent.clear();
      this.layoutMainSprite(this.objectSprite, this.objectAssetName, width, height);
      this.objectSprite.visible = true;
      this.objectSprite.alpha = isObstacle ? 0.92 : 1;
    } else {
      this.renderFallbackShape(palette, width, height, isObstacle);
      if (this.objectSprite) {
        this.objectSprite.visible = false;
      }
    }

    this.badge.clear();

    if (runtime.locked) {
      if (this.lockSprite) {
        this.layoutOverlaySprite(this.lockSprite, overlayAssetByKey.lock, 68, 68, width * 0.19, -height * 0.32);
        this.lockSprite.visible = true;
      } else {
        this.badge.beginFill(0x37404a, 0.3);
        this.drawShape(this.badge, this.data.shape, width, height);
        this.badge.endFill();
        this.badge.beginFill(0xf1d78f, 1);
        this.badge.drawRoundedRect(width * 0.18, -height * 0.42, 48, 40, 10);
        this.badge.endFill();
        this.badge.lineStyle(5, 0xf7ecd0, 1);
        this.badge.drawCircle(width * 0.18 + 24, -height * 0.42 + 8, 12);
      }
    } else if (this.lockSprite) {
      this.lockSprite.visible = false;
    }

    if (this.data.linkedGroup) {
      if (this.linkSprite) {
        this.layoutOverlaySprite(this.linkSprite, overlayAssetByKey.link, 88, 26, -width * 0.24, height * 0.29);
        this.linkSprite.visible = true;
      } else {
        this.badge.lineStyle(6, 0xf7f2df, 0.95);
        this.badge.drawCircle(-width * 0.3, height * 0.28, 12);
        this.badge.drawCircle(-width * 0.19, height * 0.28, 12);
        this.badge.moveTo(-width * 0.285, height * 0.28);
        this.badge.lineTo(-width * 0.205, height * 0.28);
      }
    } else if (this.linkSprite) {
      this.linkSprite.visible = false;
    }

    if (this.data.type === 'collectible') {
      this.badge.beginFill(0xfff2b5, 0.95);
      this.badge.drawCircle(width * 0.28, -height * 0.26, 12);
      this.badge.endFill();
    }
  }

  private renderFallbackShape(
    palette: { fill: number; accent: number; shadow: number; outline: number },
    width: number,
    height: number,
    isObstacle: boolean
  ): void {
    this.base.clear();
    this.base.position.set(0, 0);
    this.base.lineStyle(4, palette.outline, 0.95);
    this.base.beginFill(isObstacle ? palette.fill * 0.96 : palette.fill, 1);
    this.drawShape(this.base, this.data.shape, width, height);
    this.base.endFill();

    this.accent.clear();
    this.accent.beginFill(palette.accent, isObstacle ? 0.55 : 0.9);

    if (isObstacle) {
      this.accent.drawRoundedRect(-width * 0.22, -18, width * 0.44, 36, 14);
      this.accent.endFill();
      this.accent.lineStyle(6, palette.shadow, 0.45);
      this.accent.moveTo(-width * 0.33, -height * 0.22);
      this.accent.lineTo(width * 0.33, height * 0.22);
      this.accent.moveTo(-width * 0.33, height * 0.22);
      this.accent.lineTo(width * 0.33, -height * 0.22);
    } else if (this.data.shape === 'circle') {
      this.accent.endFill();
      this.accent.lineStyle(9, palette.accent, 0.95);
      this.accent.drawCircle(0, 0, Math.min(width, height) * 0.28);
    } else if (this.data.shape === 'capsule') {
      this.accent.drawRoundedRect(-width * 0.26, -height * 0.12, width * 0.52, height * 0.24, height * 0.12);
      this.accent.endFill();
    } else if (this.data.shape === 'sheet') {
      this.accent.drawRoundedRect(-width * 0.2, -height * 0.16, width * 0.4, height * 0.3, 14);
      this.accent.endFill();
      this.accent.beginFill(palette.fill, 0.55);
      this.accent.drawPolygon([
        width * 0.16,
        -height * 0.35,
        width * 0.32,
        -height * 0.35,
        width * 0.32,
        -height * 0.2
      ]);
      this.accent.endFill();
    } else {
      this.accent.drawRoundedRect(-width * 0.22, -height * 0.18, width * 0.44, height * 0.36, 18);
      this.accent.endFill();
    }
  }

  private layoutMainSprite(sprite: Sprite, assetName: string, width: number, height: number): void {
    const override = objectAssetTransforms[this.data.id];
    this.layoutSpriteToBox(
      sprite,
      assetName,
      width * (override?.widthFactor ?? 0.94),
      height * (override?.heightFactor ?? 0.94),
      0,
      0,
      override?.rotation ?? 0
    );
  }

  private layoutOverlaySprite(
    sprite: Sprite,
    assetName: string,
    width: number,
    height: number,
    x: number,
    y: number,
    rotation = 0
  ): void {
    this.layoutSpriteToBox(sprite, assetName, width, height, x, y, rotation);
  }

  private layoutSpriteToBox(
    sprite: Sprite,
    assetName: string,
    targetWidth: number,
    targetHeight: number,
    x: number,
    y: number,
    rotation: number
  ): void {
    const meta = importedAssetManifest[assetName];
    const bbox = meta?.bbox ?? [0, 0, 1024, 1024];
    const textureWidth = sprite.texture.width || 1024;
    const textureHeight = sprite.texture.height || 1024;
    const contentWidth = Math.max(1, bbox[2] - bbox[0]);
    const contentHeight = Math.max(1, bbox[3] - bbox[1]);
    const scale = Math.min(targetWidth / contentWidth, targetHeight / contentHeight);
    const centerOffsetX = ((bbox[0] + bbox[2]) / 2 - textureWidth / 2) * scale;
    const centerOffsetY = ((bbox[1] + bbox[3]) / 2 - textureHeight / 2) * scale;
    const cos = Math.cos(rotation);
    const sin = Math.sin(rotation);
    const rotatedOffsetX = centerOffsetX * cos - centerOffsetY * sin;
    const rotatedOffsetY = centerOffsetX * sin + centerOffsetY * cos;

    sprite.visible = true;
    sprite.rotation = rotation;
    sprite.scale.set(scale);
    sprite.position.set(x - rotatedOffsetX, y - rotatedOffsetY);
  }

  private drawShape(graphics: Graphics, shape: ObjectShape, width: number, height: number): void {
    switch (shape) {
      case 'circle':
        graphics.drawCircle(0, 0, Math.min(width, height) / 2);
        break;
      case 'capsule':
        graphics.drawRoundedRect(-width / 2, -height / 2, width, height, Math.min(width, height) / 2);
        break;
      case 'sheet':
        graphics.drawRoundedRect(-width / 2, -height / 2, width, height, 22);
        break;
      case 'rounded':
      default:
        graphics.drawRoundedRect(-width / 2, -height / 2, width, height, 34);
        break;
    }
  }
}

