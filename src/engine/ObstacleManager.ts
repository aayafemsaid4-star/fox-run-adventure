import { GAME_CONSTANTS, Obstacle, ObstacleKind } from '../types/game';

export interface SpawnedObstacleResult {
  obstacle: Obstacle;
  recommendedCoinPattern: 'arc' | 'under' | 'none';
}

export class ObstacleManager {
  public obstacles: Obstacle[] = [];
  private nextId = 1;
  private distanceUntilNextSpawn = 260;

  public reset(): void {
    this.obstacles = [];
    this.nextId = 1;
    this.distanceUntilNextSpawn = 280;
  }

  public update(
    dt: number,
    speed: number,
    elapsedTime: number,
    onObstacleSpawned?: (result: SpawnedObstacleResult) => void
  ): void {
    const moveDx = speed * dt;

    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const obs = this.obstacles[i];
      obs.x -= moveDx;
      obs.hitbox.x -= moveDx;

      if (obs.x + obs.width < -90) {
        this.obstacles.splice(i, 1);
      }
    }

    this.distanceUntilNextSpawn -= moveDx;
    if (this.distanceUntilNextSpawn <= 0) {
      const spawned = this.spawnObstacle(speed, elapsedTime);
      onObstacleSpawned?.(spawned);
    }
  }

  private pickObstacleKind(elapsedTime: number): ObstacleKind {
    // Gentle onboarding in the first 7 seconds
    if (elapsedTime < 7) {
      const roll = Math.random();
      if (roll < 0.5) return 'crate';
      if (roll < 0.85) return 'rock';
      return 'trunk_ground';
    }

    const roll = Math.random();
    if (roll < 0.28) return 'crate';
    if (roll < 0.54) return 'rock';
    if (roll < 0.74) return 'trunk_ground';
    return 'trunk_low';
  }

  private spawnObstacle(
    speed: number,
    elapsedTime: number
  ): SpawnedObstacleResult {
    const kind = this.pickObstacleKind(elapsedTime);
    const spawnX = GAME_CONSTANTS.WIDTH + 50;
    const groundY = GAME_CONSTANTS.GROUND_Y;
    const variant = Math.floor(Math.random() * 3);

    let width = 50;
    let height = 50;
    let y = groundY - height;
    let hitbox = { x: spawnX, y, width, height };
    let recommendedCoinPattern: 'arc' | 'under' | 'none' = 'arc';

    switch (kind) {
      case 'crate': {
        width = 50;
        height = 50;
        y = groundY - height;
        hitbox = {
          x: spawnX + 6,
          y: y + 5,
          width: width - 12,
          height: height - 5,
        };
        recommendedCoinPattern = Math.random() < 0.68 ? 'arc' : 'none';
        break;
      }
      case 'rock': {
        width = 58;
        height = 44;
        y = groundY - height;
        hitbox = {
          x: spawnX + 9,
          y: y + 8,
          width: width - 18,
          height: height - 8,
        };
        recommendedCoinPattern = Math.random() < 0.65 ? 'arc' : 'none';
        break;
      }
      case 'trunk_ground': {
        width = 66;
        height = 48;
        y = groundY - height;
        hitbox = {
          x: spawnX + 8,
          y: y + 7,
          width: width - 16,
          height: height - 7,
        };
        recommendedCoinPattern = Math.random() < 0.7 ? 'arc' : 'none';
        break;
      }
      case 'trunk_low': {
        // Suspended mossy trunk / low canopy branch: player must slide under!
        // Bottom clearance is 36px above ground (standing fox hitbox top is 48px above ground; sliding is 24px).
        width = 74;
        height = 96;
        const bottomEdge = groundY - 36;
        y = bottomEdge - height;
        hitbox = {
          x: spawnX + 7,
          y: y - 20, // Extends upward into canopy so jumping into it is blocked
          width: width - 14,
          height: height + 20,
        };
        recommendedCoinPattern = Math.random() < 0.8 ? 'under' : 'none';
        break;
      }
    }

    const obstacle: Obstacle = {
      id: this.nextId++,
      kind,
      x: spawnX,
      y,
      width,
      height,
      hitbox,
      passed: false,
      variant,
    };

    this.obstacles.push(obstacle);

    // Compute fair next spawn distance that scales safely with speed
    const difficulty = Math.min(
      1,
      (speed - GAME_CONSTANTS.BASE_SPEED) /
        (GAME_CONSTANTS.MAX_SPEED - GAME_CONSTANTS.BASE_SPEED)
    );
    const minReactionSec = 0.98 - difficulty * 0.28; // 0.98s down to 0.70s
    const extraSpread = 120 + Math.random() * (185 - difficulty * 65);
    this.distanceUntilNextSpawn = width + speed * minReactionSec + extraSpread;

    return { obstacle, recommendedCoinPattern };
  }
}
