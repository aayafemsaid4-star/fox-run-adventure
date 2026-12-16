import { Coin, GAME_CONSTANTS, Obstacle, PlayerState } from '../types/game';

/**
 * 2.5D depth layer drawn on top of the existing sprite renderer.
 * Everything here is deterministic (hash based, no per-frame Math.random)
 * so it never flickers, and it is cheap enough for mid-range phones.
 *
 *  - drawGroundDepth : dirt rows that scroll faster the closer they are to the camera
 *  - drawShadows     : contact shadows that shrink/fade with height
 *  - drawForeground  : big grass blades in FRONT of the action (fast parallax)
 *  - drawLighting    : warm sunlight, vignette and speed lines
 *  - cameraZoom      : slight zoom-in while the fox is airborne
 */
const { WIDTH: W, HEIGHT: H, GROUND_Y } = GAME_CONSTANTS;

/** Stable pseudo-random number in [0,1) from an integer-ish seed. */
const hash = (n: number): number => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};
const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));

export class DepthEffects {
  enabled = true;

  /** Zoom factor (>= 1) to apply around the ground line while jumping. */
  cameraZoom(player: PlayerState): number {
    if (!this.enabled) return 1;
    const h = Math.max(0, GROUND_Y - player.y);
    return 1 + clamp(h / 250, 0, 1) * 0.035;
  }

  /** Perspective-like dirt: rows near the bottom are bigger and scroll faster. */
  drawGroundDepth(ctx: CanvasRenderingContext2D, scroll: number): void {
    if (!this.enabled) return;
    const top = GROUND_Y + 20;
    const rows = 5;

    ctx.save();
    // Soft shade under the turf edge + darker towards the camera
    const shade = ctx.createLinearGradient(0, top - 2, 0, H);
    shade.addColorStop(0, 'rgba(0,0,0,0.28)');
    shade.addColorStop(0.18, 'rgba(0,0,0,0)');
    shade.addColorStop(1, 'rgba(0,0,0,0.38)');
    ctx.fillStyle = shade;
    ctx.fillRect(0, top - 2, W, H - top + 2);

    for (let r = 0; r < rows; r++) {
      const t = (r + 0.5) / rows;
      const ease = t * t * 0.6 + t * 0.4;
      const y = top + ease * (H - top) * 0.92;
      const speed = 0.55 + t * 1.1;
      const size = 3 + t * 9;
      const spacing = 70 + t * 90;
      const off = scroll * speed;
      const start = Math.floor(off / spacing) - 1;
      const count = Math.ceil(W / spacing) + 3;

      for (let i = 0; i < count; i++) {
        const idx = start + i;
        const gx = idx * spacing - off + hash(idx * 7 + r * 13) * spacing * 0.6;
        if (hash(idx * 3 + r) > 0.5) {
          ctx.fillStyle = 'rgba(40,22,10,0.38)';
          ctx.beginPath();
          ctx.ellipse(gx, y, size, size * 0.45, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(176,124,80,0.28)';
          ctx.beginPath();
          ctx.ellipse(gx - size * 0.25, y - size * 0.15, size * 0.5, size * 0.2, 0, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = 'rgba(20,10,4,0.28)';
          ctx.fillRect(gx, y, size * 3, Math.max(1, size * 0.25));
        }
      }
    }
    ctx.restore();
  }

  /** Contact shadows: smaller and fainter the higher the object is above the ground. */
  drawShadows(
    ctx: CanvasRenderingContext2D,
    player: PlayerState,
    obstacles: Obstacle[],
    coins: Coin[]
  ): void {
    if (!this.enabled) return;
    const sy = GROUND_Y + 6;
    ctx.save();

    const shadow = (cx: number, rx: number, ry: number, alpha: number, height: number) => {
      const k = 1 - clamp(height / 300, 0, 0.7);
      ctx.fillStyle = `rgba(10,18,6,${(alpha * k).toFixed(3)})`;
      ctx.beginPath();
      // Light comes from the upper left: airborne shadows drift slightly right.
      ctx.ellipse(cx + height * 0.12, sy, rx * k, ry * k, 0, 0, Math.PI * 2);
      ctx.fill();
    };

    shadow(player.x, player.width * 0.55, 8, 0.38, Math.max(0, GROUND_Y - player.y));

    for (const o of obstacles) {
      const bottom = o.y + o.height;
      shadow(o.x + o.width / 2, o.width * 0.55, 8, 0.32, Math.max(0, GROUND_Y - bottom));
    }
    for (const c of coins) {
      if (c.collected) continue;
      shadow(c.x, c.radius * 0.85, 4, 0.2, Math.max(0, GROUND_Y - c.y));
    }
    ctx.restore();
  }

  /** Grass blades passing in FRONT of the fox, much faster than the ground. */
  drawForeground(ctx: CanvasRenderingContext2D, scroll: number, time: number): void {
    if (!this.enabled) return;
    const spacing = 170;
    const off = scroll * 1.7;
    const start = Math.floor(off / spacing) - 1;
    const count = Math.ceil(W / spacing) + 3;

    ctx.save();
    for (let i = 0; i < count; i++) {
      const idx = start + i;
      const gx = idx * spacing - off + hash(idx) * 60;
      const hgt = 38 + hash(idx * 3) * 46;
      for (let b = 0; b < 5; b++) {
        const bx = gx + (b - 2) * 9;
        const lean = (b - 2) * 7 + Math.sin(time * 2 + idx + b) * 4;
        const tipY = H - hgt * (0.8 + hash(idx * 5 + b) * 0.3);
        ctx.fillStyle = b % 2 ? '#2f7a22' : '#1d4d17';
        ctx.beginPath();
        ctx.moveTo(bx - 6, H + 2);
        ctx.quadraticCurveTo(bx, H - hgt * 0.55, bx + lean, tipY);
        ctx.quadraticCurveTo(bx + 4, H - hgt * 0.5, bx + 6, H + 2);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.restore();
  }

  /** Sunlight, vignette and speed lines. Draw last, outside the camera zoom. */
  drawLighting(ctx: CanvasRenderingContext2D, time: number, speedRatio: number): void {
    if (!this.enabled) return;
    ctx.save();

    const sun = ctx.createLinearGradient(0, 0, W * 0.8, H * 0.6);
    sun.addColorStop(0, 'rgba(255,214,140,0.16)');
    sun.addColorStop(1, 'rgba(255,214,140,0)');
    ctx.fillStyle = sun;
    ctx.fillRect(0, 0, W, H);

    const vig = ctx.createRadialGradient(W / 2, H * 0.55, H * 0.35, W / 2, H * 0.55, H * 0.78);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(10,20,8,0.38)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, W, H);

    if (speedRatio > 1.2) {
      const n = Math.min(7, Math.floor((speedRatio - 1.2) * 10) + 2);
      for (let k = 0; k < n; k++) {
        const y = 60 + hash(k * 5) * (GROUND_Y - 120);
        const span = W + 120;
        const x = (((hash(k) * W - time * (900 + hash(k + 9) * 500)) % span) + span) % span - 60;
        ctx.fillStyle = `rgba(255,255,255,${(0.05 + hash(k + 4) * 0.05).toFixed(3)})`;
        ctx.fillRect(x, y, 50 + hash(k + 2) * 70, 1.5);
      }
    }
    ctx.restore();
  }
}
