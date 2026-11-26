import { css, type Argb } from '../util/color';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  active: boolean;
}

export class ParticleSystem {
  private readonly particles: Particle[] = Array.from({ length: 100 }, () => ({
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    life: 0,
    maxLife: 0,
    size: 0,
    color: '#fff',
    active: false,
  }));

  emit(x: number, y: number, count: number, color: Argb): void {
    let emitted = 0;
    const c = css(color);
    for (const p of this.particles) {
      if (emitted >= count) break;
      if (p.active) continue;
      p.active = true;
      p.x = x;
      p.y = y;
      p.vx = (Math.random() - 0.5) * 400;
      p.vy = -Math.random() * 300;
      p.life = 0;
      p.maxLife = 0.3 + Math.random() * 0.4;
      p.size = 4 + Math.random() * 8;
      p.color = c;
      emitted++;
    }
  }

  clear(): void {
    for (const p of this.particles) p.active = false;
  }

  update(dt: number): void {
    for (const p of this.particles) {
      if (!p.active) continue;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 800 * dt;
      p.life += dt;
      if (p.life >= p.maxLife) p.active = false;
    }
  }

  render(ctx: CanvasRenderingContext2D, camX: number, camY: number): void {
    for (const p of this.particles) {
      if (!p.active) continue;
      ctx.globalAlpha = Math.max(0, Math.min(1, 1 - p.life / p.maxLife));
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x - camX, p.y - camY, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}
