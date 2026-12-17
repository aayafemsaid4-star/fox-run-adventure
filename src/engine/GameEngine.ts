import { DepthEffects } from '../graphics/DepthEffects';
import type { GamePrefs } from '../game3d/data';
import { audioManager } from '../audio/AudioManager';
import { ProceduralCartoonRenderer } from '../graphics/SpriteAdapter';
import { gameStorage } from '../storage/gameStorage';
import {
  GAME_CONSTANTS,
  GameHUDStats,
  GameScreen,
  SpriteRendererAdapter,
} from '../types/game';
import { CoinManager } from './CoinManager';
import { CollisionSystem } from './CollisionSystem';
import { ObstacleManager } from './ObstacleManager';
import { ParticleSystem } from './ParticleSystem';
import { PlayerController } from './PlayerController';

export interface GameEngineCallbacks {
  onHUDUpdate: (stats: GameHUDStats) => void;
  onGameOver: (finalStats: GameHUDStats) => void;
}

export class GameEngine {
  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private rafId: number | null = null;
  private lastTimestamp = 0;

  private readonly player = new PlayerController();
  private readonly obstacles = new ObstacleManager();
  private readonly coins = new CoinManager();
  private readonly particles = new ParticleSystem();
  private readonly renderer: SpriteRendererAdapter;
  private readonly depth = new DepthEffects();
  private readonly callbacks: GameEngineCallbacks;

  private screen: GameScreen = 'MENU';
  private time = 0;
  private runElapsedTime = 0;
  private scrollDistance = 0;
  private speed: number = GAME_CONSTANTS.BASE_SPEED;
  private distanceScore = 0;
  private coinBonusScore = 0;
  private coinsThisRun = 0;
  private bestScore = 0;
  private totalCoins = 0;
  private isNewBest = false;

  private hitRecoveryTimer = 0;
  private isDying = false;
  private shakeTimer = 0;
  private shakeIntensity = 0;
  private lastHUDPushTime = 0;

  constructor(
    callbacks: GameEngineCallbacks,
    renderer: SpriteRendererAdapter = new ProceduralCartoonRenderer()
  ) {
    this.callbacks = callbacks;
    this.renderer = renderer;

    const saved = gameStorage.load();
    this.bestScore = saved.bestScore;
    this.totalCoins = saved.totalCoins;
  }

  public attachCanvas(canvas: HTMLCanvasElement): void {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.resizeCanvas();
    this.startLoop();
  }

  public detachCanvas(): void {
    this.stopLoop();
    this.canvas = null;
    this.ctx = null;
  }

  public resizeCanvas(): void {
    if (!this.canvas || !this.ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = GAME_CONSTANTS.WIDTH * dpr;
    this.canvas.height = GAME_CONSTANTS.HEIGHT * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  public setScreen(nextScreen: GameScreen): void {
    this.screen = nextScreen;
    if (nextScreen === 'MENU') {
      this.resetEntitiesForMenu();
      audioManager.stopMusic();
    } else if (nextScreen === 'PAUSED') {
      audioManager.stopMusic();
    } else if (nextScreen === 'PLAYING') {
      this.lastTimestamp = performance.now();
      audioManager.startMusic();
    }
    this.pushHUD(true);
  }

  public startNewRun(): void {
    this.player.reset();
    this.obstacles.reset();
    this.coins.reset();
    this.particles.reset();

    this.runElapsedTime = 0;
    this.scrollDistance = 0;
    this.speed = GAME_CONSTANTS.BASE_SPEED;
    this.distanceScore = 0;
    this.coinBonusScore = 0;
    this.coinsThisRun = 0;
    this.isNewBest = false;
    this.isDying = false;
    this.hitRecoveryTimer = 0;
    this.shakeTimer = 0;
    this.shakeIntensity = 0;

    const saved = gameStorage.load();
    this.bestScore = saved.bestScore;
    this.totalCoins = saved.totalCoins;

    this.screen = 'PLAYING';
    this.lastTimestamp = performance.now();
    audioManager.unlock();
    audioManager.startMusic();
    this.pushHUD(true);
  }

  private resetEntitiesForMenu(): void {
    this.player.reset();
    this.obstacles.reset();
    this.coins.reset();
    this.particles.reset();
    this.speed = GAME_CONSTANTS.BASE_SPEED * 0.72;
    this.isDying = false;
    this.shakeTimer = 0;
    const saved = gameStorage.load();
    this.bestScore = saved.bestScore;
    this.totalCoins = saved.totalCoins;
  }

  public handleJumpInput(): void {
    if (this.screen !== 'PLAYING' || this.isDying) return;
    this.player.requestJump();
  }

  public handleSlideInput(): void {
    if (this.screen !== 'PLAYING' || this.isDying) return;
    this.player.requestSlide({
      onJump: () => audioManager.playJump(),
      onLand: (x, y) => this.particles.emitDust(x, y, 5),
      onSlide: (x, y) => {
        audioManager.playSlide();
        this.particles.emitDust(x - 10, y, 6);
      },
    });
  }

  /** Classic 2D has a single lane and fixed art: these exist only to satisfy RunnerEngine. */
  public handleMoveInput(_dir: -1 | 1): void {}
  public setPrefs(_prefs: GamePrefs): void {}

  public getStats(): GameHUDStats {
    const score = Math.floor(this.distanceScore + this.coinBonusScore);
    return {
      score,
      bestScore: Math.max(this.bestScore, score),
      coinsThisRun: this.coinsThisRun,
      totalCoins: this.totalCoins,
      speedMultiplier: Number((this.speed / GAME_CONSTANTS.BASE_SPEED).toFixed(1)),
      isNewBest: this.isNewBest,
    };
  }

  private pushHUD(force = false): void {
    const now = performance.now();
    if (!force && now - this.lastHUDPushTime < 70) return;
    this.lastHUDPushTime = now;
    this.callbacks.onHUDUpdate(this.getStats());
  }

  private startLoop(): void {
    if (this.rafId !== null) return;
    this.lastTimestamp = performance.now();

    const tick = (timestamp: number) => {
      const rawDt = (timestamp - this.lastTimestamp) / 1000;
      this.lastTimestamp = timestamp;
      const dt = Math.min(0.05, Math.max(0, rawDt));

      this.update(dt);
      this.render();

      this.rafId = window.requestAnimationFrame(tick);
    };

    this.rafId = window.requestAnimationFrame(tick);
  }

  private stopLoop(): void {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  private update(dt: number): void {
    if (this.screen === 'PAUSED') {
      return;
    }

    this.time += dt;

    if (this.screen === 'MENU') {
      const previewSpeed = GAME_CONSTANTS.BASE_SPEED * 0.72;
      this.scrollDistance += previewSpeed * dt;
      this.player.updateMenuPreview(dt, previewSpeed);
      return;
    }

    if (this.screen === 'GAME_OVER') {
      this.particles.update(dt);
      return;
    }

    // Active PLAYING state
    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    }

    if (this.isDying) {
      this.hitRecoveryTimer -= dt;
      this.player.update(
        dt,
        0,
        {
          onJump: () => {},
          onLand: () => {},
          onSlide: () => {},
        }
      );
      this.particles.update(dt);

      if (this.hitRecoveryTimer <= 0) {
        this.finalizeGameOver();
      }
      return;
    }

    this.runElapsedTime += dt;

    // Gradually ramp speed up to MAX_SPEED
    this.speed = Math.min(
      GAME_CONSTANTS.MAX_SPEED,
      GAME_CONSTANTS.BASE_SPEED + this.runElapsedTime * GAME_CONSTANTS.SPEED_ACCEL
    );

    const dx = this.speed * dt;
    this.scrollDistance += dx;
    this.distanceScore += dx * GAME_CONSTANTS.DISTANCE_SCORE_RATE;

    // Update Player
    this.player.update(
      dt,
      this.speed,
      {
        onJump: () => {
          audioManager.playJump();
          this.particles.emitDust(this.player.state.x, GAME_CONSTANTS.GROUND_Y, 4);
        },
        onLand: (x, y) => {
          this.particles.emitDust(x, y, 5);
        },
        onSlide: (x, y) => {
          audioManager.playSlide();
          this.particles.emitDust(x - 10, y, 6);
        },
      },
      (x, y) => this.particles.emitDust(x, y, 2)
    );

    // Update Obstacles & spawn accompanying Coins
    this.obstacles.update(dt, this.speed, this.runElapsedTime, (spawned) => {
      this.coins.spawnForObstacle(spawned.obstacle, spawned.recommendedCoinPattern);
    });

    // Update Coins
    this.coins.update(dt, this.speed, this.obstacles.obstacles);

    // Update Particles
    this.particles.update(dt);

    // Collision Checks
    const playerHitbox = this.player.getHitbox();

    for (const coin of this.coins.coins) {
      if (CollisionSystem.checkCoinPickup(playerHitbox, coin)) {
        coin.collected = true;
        this.coinsThisRun += 1;
        this.coinBonusScore += GAME_CONSTANTS.COIN_SCORE_BONUS;
        audioManager.playCoin();
        this.particles.emitCoinBurst(coin.x, coin.y);
      }
    }

    for (const obs of this.obstacles.obstacles) {
      if (CollisionSystem.rectsOverlap(playerHitbox, obs.hitbox)) {
        this.triggerCollision();
        break;
      }
    }

    const currentScore = Math.floor(this.distanceScore + this.coinBonusScore);
    if (currentScore > this.bestScore && this.bestScore > 0) {
      this.isNewBest = true;
    }

    this.pushHUD(false);
  }

  private triggerCollision(): void {
    this.isDying = true;
    this.hitRecoveryTimer = 0.45;
    this.shakeTimer = 0.32;
    this.shakeIntensity = 9;

    this.player.setHit();
    this.particles.emitHitBurst(this.player.state.x + 8, this.player.state.y - 26);
    audioManager.stopMusic();
    audioManager.playHit();
  }

  private finalizeGameOver(): void {
    this.isDying = false;
    this.screen = 'GAME_OVER';

    const finalScore = Math.floor(this.distanceScore + this.coinBonusScore);
    const scoreResult = gameStorage.updateBestScore(finalScore);
    const updatedTotalCoins = gameStorage.addCoins(this.coinsThisRun);

    this.bestScore = scoreResult.bestScore;
    this.isNewBest = scoreResult.isNewBest && finalScore > 0;
    this.totalCoins = updatedTotalCoins;

    const finalStats: GameHUDStats = {
      score: finalScore,
      bestScore: this.bestScore,
      coinsThisRun: this.coinsThisRun,
      totalCoins: this.totalCoins,
      speedMultiplier: Number((this.speed / GAME_CONSTANTS.BASE_SPEED).toFixed(1)),
      isNewBest: this.isNewBest,
    };

    this.callbacks.onHUDUpdate(finalStats);
    this.callbacks.onGameOver(finalStats);
  }

  private render(): void {
    if (!this.ctx) return;
    const ctx = this.ctx;

    ctx.save();

    // Screen shake on collision
    if (this.shakeTimer > 0) {
      const mag = (this.shakeTimer / 0.32) * this.shakeIntensity;
      const sx = (Math.random() - 0.5) * 2 * mag;
      const sy = (Math.random() - 0.5) * 2 * mag;
      ctx.translate(sx, sy);
    }

    // 2.5D camera: gentle zoom while the fox is airborne (ground line stays fixed)
    const zoom = this.depth.cameraZoom(this.player.state);
    ctx.translate(GAME_CONSTANTS.WIDTH / 2, GAME_CONSTANTS.GROUND_Y);
    ctx.scale(zoom, zoom);
    ctx.translate(-GAME_CONSTANTS.WIDTH / 2, -GAME_CONSTANTS.GROUND_Y);

    // 1. Parallax Forest Background & Ground (+ perspective dirt and shadows)
    this.renderer.drawBackground(ctx, this.scrollDistance, this.time, this.speed);
    this.depth.drawGroundDepth(ctx, this.scrollDistance);
    this.depth.drawShadows(ctx, this.player.state, this.obstacles.obstacles, this.coins.coins);

    // 2. Coins
    for (const coin of this.coins.coins) {
      this.renderer.drawCoin(ctx, coin, this.time);
    }

    // 3. Obstacles
    for (const obs of this.obstacles.obstacles) {
      this.renderer.drawObstacle(ctx, obs, this.time);
    }

    // 4. Fox Player
    this.renderer.drawPlayer(ctx, this.player.state, this.time);

    // 5. Particles & Floating Score Popups
    this.particles.draw(ctx);

    // 6. Foreground grass passing in front of the action
    this.depth.drawForeground(ctx, this.scrollDistance, this.time);

    ctx.restore();

    // 7. Sunlight, vignette and speed lines (not affected by zoom or shake)
    this.depth.drawLighting(ctx, this.time, this.speed / GAME_CONSTANTS.BASE_SPEED);
  }
}
