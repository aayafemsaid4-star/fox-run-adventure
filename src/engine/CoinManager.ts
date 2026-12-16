import { Coin, GAME_CONSTANTS, Obstacle } from '../types/game';

export class CoinManager {
  public coins: Coin[] = [];
  private nextId = 1;
  private stretchCooldown = 140;

  public reset(): void {
    this.coins = [];
    this.nextId = 1;
    this.stretchCooldown = 120;
  }

  public spawnForObstacle(
    obstacle: Obstacle,
    pattern: 'arc' | 'under' | 'none'
  ): void {
    if (pattern === 'none') return;

    const centerX = obstacle.x + obstacle.width * 0.5;
    const groundY = GAME_CONSTANTS.GROUND_Y;

    if (pattern === 'arc') {
      const count = 3;
      const spacing = 36;
      const peakHeight = obstacle.height + 54;
      for (let i = 0; i < count; i++) {
        const offsetIndex = i - 1; // -1, 0, 1
        const norm = offsetIndex; // -1..1
        const yOffset = peakHeight - norm * norm * 24;
        this.addCoin(centerX + offsetIndex * spacing, groundY - yOffset, i * 0.5);
      }
      this.stretchCooldown = 180;
    } else if (pattern === 'under') {
      const count = 3;
      const spacing = 34;
      for (let i = 0; i < count; i++) {
        const offsetIndex = i - 1;
        this.addCoin(centerX + offsetIndex * spacing, groundY - 19, i * 0.45);
      }
      this.stretchCooldown = 160;
    }
  }

  public update(dt: number, speed: number, obstacles: Obstacle[] = []): void {
    const moveDx = speed * dt;
    this.stretchCooldown -= moveDx;

    for (let i = this.coins.length - 1; i >= 0; i--) {
      const coin = this.coins[i];
      coin.x -= moveDx;
      coin.phase += dt * 5.2;

      if (coin.collected) {
        coin.collectAnim += dt * 5;
        if (coin.collectAnim >= 1) {
          this.coins.splice(i, 1);
          continue;
        }
      }

      if (coin.x < -50) {
        this.coins.splice(i, 1);
      }
    }

    // Occasionally spawn a flat or wavy coin line in open spaces
    if (this.stretchCooldown <= 0) {
      this.stretchCooldown = 260 + Math.random() * 220;
      if (Math.random() < 0.55) {
        const startX = GAME_CONSTANTS.WIDTH + 190;
        const count = 3 + Math.floor(Math.random() * 2);
        const endX = startX + (count - 1) * 34;
        const nearObstacle = obstacles.some(
          (obs) => obs.x + obs.width + 60 > startX && obs.x - 60 < endX
        );
        if (nearObstacle) return;

        const elevated = Math.random() < 0.45;
        const baseY = elevated
          ? GAME_CONSTANTS.GROUND_Y - 82
          : GAME_CONSTANTS.GROUND_Y - 26;

        for (let i = 0; i < count; i++) {
          const wave = elevated ? Math.sin(i * 0.9) * 12 : 0;
          this.addCoin(startX + i * 34, baseY - wave, i * 0.4);
        }
      }
    }
  }

  private addCoin(x: number, y: number, phaseOffset: number): void {
    this.coins.push({
      id: this.nextId++,
      x,
      y,
      radius: 13,
      phase: phaseOffset,
      collected: false,
      collectAnim: 0,
    });
  }
}
