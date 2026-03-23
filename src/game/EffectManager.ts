import { Container, Graphics } from 'pixi.js';

interface Particle {
  sprite: Graphics;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
}

export class EffectManager {
  private readonly particles: Particle[] = [];

  constructor(private readonly layer: Container) {}

  burst(x: number, y: number, color: number, count = 8): void {
    for (let index = 0; index < count; index += 1) {
      const sprite = new Graphics();
      sprite.beginFill(color, 0.95);
      sprite.drawCircle(0, 0, 6 + Math.random() * 4);
      sprite.endFill();
      sprite.x = x;
      sprite.y = y;
      this.layer.addChild(sprite);

      const angle = (Math.PI * 2 * index) / count + Math.random() * 0.4;
      const speed = 80 + Math.random() * 120;

      this.particles.push({
        sprite,
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 20,
        life: 0,
        maxLife: 0.42 + Math.random() * 0.18
      });
    }
  }

  update(deltaSeconds: number): void {
    const survivors: Particle[] = [];

    for (const particle of this.particles) {
      particle.life += deltaSeconds;

      if (particle.life >= particle.maxLife) {
        this.layer.removeChild(particle.sprite);
        particle.sprite.destroy();
        continue;
      }

      particle.x += particle.vx * deltaSeconds;
      particle.y += particle.vy * deltaSeconds;
      particle.vy += 240 * deltaSeconds;

      const alpha = 1 - particle.life / particle.maxLife;
      particle.sprite.x = particle.x;
      particle.sprite.y = particle.y;
      particle.sprite.alpha = alpha;
      particle.sprite.scale.set(0.7 + alpha * 0.9);
      survivors.push(particle);
    }

    this.particles.length = 0;
    this.particles.push(...survivors);
  }
}
