import { FloatingText, Particle } from '../types/game';

export class ParticleSystem {
  public particles: Particle[] = [];
  public floatingTexts: FloatingText[] = [];

  public reset(): void {
    this.particles = [];
    this.floatingTexts = [];
  }

  public emitCoinBurst(x: number, y: number): void {
    // Expanding golden ring
    this.particles.push({
      x,
      y,
      vx: 0,
      vy: 0,
      size: 10,
      color: '#fde047',
      alpha: 0.9,
      life: 0,
      maxLife: 0.34,
      gravity: 0,
      shape: 'ring',
      rotation: 0,
      vr: 0,
    });

    const colors = ['#fde047', '#facc15', '#ffffff', '#fb923c'];
    for (let i = 0; i < 10; i++) {
      const angle = (Math.PI * 2 * i) / 10 + (Math.random() - 0.5) * 0.4;
      const speed = 75 + Math.random() * 120;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 40,
        size: 3.5 + Math.random() * 3.5,
        color: colors[i % colors.length],
        alpha: 1,
        life: 0,
        maxLife: 0.36 + Math.random() * 0.22,
        gravity: 340,
        shape: i % 2 === 0 ? 'star' : 'circle',
        rotation: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 8,
      });
    }

    this.floatingTexts.push({
      x,
      y: y - 10,
      vy: -65,
      text: '+15',
      color: '#fef08a',
      life: 0,
      maxLife: 0.65,
    });
  }

  public emitDust(x: number, y: number, count = 6): void {
    const colors = ['#d6c3a5', '#a89f87', '#84cc16'];
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 20,
        y: y - Math.random() * 4,
        vx: -40 - Math.random() * 90,
        vy: -20 - Math.random() * 65,
        size: 3 + Math.random() * 4,
        color: colors[i % colors.length],
        alpha: 0.85,
        life: 0,
        maxLife: 0.3 + Math.random() * 0.2,
        gravity: 160,
        shape: i === 0 ? 'leaf' : 'circle',
        rotation: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 6,
      });
    }
  }

  public emitHitBurst(x: number, y: number): void {
    const colors = ['#fb923c', '#f87171', '#fde047', '#ffffff'];
    for (let i = 0; i < 16; i++) {
      const angle = (Math.PI * 2 * i) / 16 + Math.random() * 0.3;
      const speed = 90 + Math.random() * 170;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 90,
        size: 4 + Math.random() * 5,
        color: colors[i % colors.length],
        alpha: 1,
        life: 0,
        maxLife: 0.45 + Math.random() * 0.25,
        gravity: 520,
        shape: i % 3 === 0 ? 'star' : 'circle',
        rotation: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 10,
      });
    }
  }

  public update(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }

      if (p.shape === 'ring') {
        p.size += dt * 95;
      } else {
        p.vy += p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rotation += p.vr * dt;
      }
      p.alpha = Math.max(0, 1 - p.life / p.maxLife);
    }

    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life += dt;
      if (ft.life >= ft.maxLife) {
        this.floatingTexts.splice(i, 1);
        continue;
      }
      ft.y += ft.vy * dt;
      ft.vy *= 0.96;
    }
  }

  public draw(ctx: CanvasRenderingContext2D): void {
    for (const p of this.particles) {
      ctx.save();
      ctx.globalAlpha = p.alpha;

      if (p.shape === 'ring') {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.stroke();
      } else if (p.shape === 'star') {
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        for (let i = 0; i < 4; i++) {
          const a = (i * Math.PI) / 2;
          ctx.lineTo(Math.cos(a) * p.size * 1.4, Math.sin(a) * p.size * 1.4);
          ctx.lineTo(
            Math.cos(a + Math.PI / 4) * p.size * 0.5,
            Math.sin(a + Math.PI / 4) * p.size * 0.5
          );
        }
        ctx.closePath();
        ctx.fill();
      } else if (p.shape === 'leaf') {
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size * 1.3, p.size * 0.65, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }

    for (const ft of this.floatingTexts) {
      const alpha = Math.max(0, 1 - ft.life / ft.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = '800 16px ui-rounded, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = 'rgba(20, 35, 18, 0.85)';
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }
  }
}
