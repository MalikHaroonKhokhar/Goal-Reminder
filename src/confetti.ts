// Lightweight confetti particle system: small colored squares with gravity,
// spawned from the top-center of the scene.

const COLORS = ["#f83800", "#f8b800", "#00e8d8", "#f858f8", "#58f858", "#ff7f2a"];

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  age: number;
  life: number;
  spinPhase: number;
}

export class Confetti {
  private particles: Particle[] = [];

  burst(centerX: number, count = 56): void {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: centerX + (Math.random() - 0.5) * 44,
        y: -4 - Math.random() * 8,
        vx: (Math.random() - 0.5) * 80,
        vy: -20 + Math.random() * 40,
        size: 2 + Math.floor(Math.random() * 2),
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        age: 0,
        life: 1.2 + Math.random() * 0.6,
        spinPhase: Math.random() * Math.PI * 2,
      });
    }
  }

  get active(): boolean {
    return this.particles.length > 0;
  }

  update(dt: number, floorY: number): void {
    for (const p of this.particles) {
      p.age += dt;
      p.vy += 120 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    this.particles = this.particles.filter((p) => p.age < p.life && p.y < floorY);
  }

  draw(ctx: CanvasRenderingContext2D): void {
    for (const p of this.particles) {
      const remaining = p.life - p.age;
      ctx.globalAlpha = remaining < 0.4 ? Math.max(0, remaining / 0.4) : 1;
      ctx.fillStyle = p.color;
      // Fake rotation by flipping the rect between tall and wide.
      const tall = Math.sin(p.age * 10 + p.spinPhase) > 0;
      const w = tall ? p.size : p.size + 1;
      const h = tall ? p.size + 1 : p.size;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), w, h);
    }
    ctx.globalAlpha = 1;
  }
}
