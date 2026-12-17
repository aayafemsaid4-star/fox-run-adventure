export type GameScreen = 'MENU' | 'PLAYING' | 'PAUSED' | 'GAME_OVER';

export type PlayerAction = 'run' | 'jump' | 'fall' | 'slide' | 'hit';

export type ObstacleKind = 'crate' | 'rock' | 'trunk_ground' | 'trunk_low';

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface PlayerState {
  x: number;
  y: number; // Bottom-center Y coordinate (GROUND_Y when standing)
  vy: number;
  width: number;
  height: number;
  action: PlayerAction;
  isGrounded: boolean;
  isSliding: boolean;
  slideTimer: number;
  runCycle: number;
  squashX: number;
  squashY: number;
  invincibleFlash: number;
}

export interface Obstacle {
  id: number;
  kind: ObstacleKind;
  x: number;
  y: number; // Top-left Y of visual bounds
  width: number;
  height: number;
  hitbox: Rect;
  passed: boolean;
  variant: number;
}

export interface Coin {
  id: number;
  x: number; // Center X
  y: number; // Center Y
  radius: number;
  phase: number;
  collected: boolean;
  collectAnim: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  gravity: number;
  shape: 'circle' | 'star' | 'leaf' | 'ring';
  rotation: number;
  vr: number;
}

export interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface GameHUDStats {
  score: number;
  bestScore: number;
  coinsThisRun: number;
  totalCoins: number;
  speedMultiplier: number;
  isNewBest: boolean;
}

export interface PersistedGameData {
  bestScore: number;
  totalCoins: number;
  soundMuted: boolean;
  characterId?: string;
  levelId?: string;
  cameraMode?: 'side' | 'behind';
}

/**
 * Abstraction layer for rendering game entities.
 * Currently backed by Canvas procedural art, designed so custom sprite sheets
 * can be dropped in later without changing engine or physics code.
 */
export interface SpriteRendererAdapter {
  drawBackground(
    ctx: CanvasRenderingContext2D,
    scrollDistance: number,
    time: number,
    speed: number
  ): void;
  drawPlayer(
    ctx: CanvasRenderingContext2D,
    player: PlayerState,
    time: number
  ): void;
  drawObstacle(
    ctx: CanvasRenderingContext2D,
    obstacle: Obstacle,
    time: number
  ): void;
  drawCoin(
    ctx: CanvasRenderingContext2D,
    coin: Coin,
    time: number
  ): void;
}

export const GAME_CONSTANTS = {
  WIDTH: 450,
  HEIGHT: 800,
  GROUND_Y: 650,
  PLAYER_X: 98,
  PLAYER_STAND_WIDTH: 60,
  PLAYER_STAND_HEIGHT: 62,
  PLAYER_SLIDE_WIDTH: 72,
  PLAYER_SLIDE_HEIGHT: 32,
  GRAVITY: 2200,
  JUMP_VELOCITY: -750,
  FAST_FALL_VELOCITY: 640,
  SLIDE_DURATION: 0.68,
  COYOTE_TIME: 0.085,
  JUMP_BUFFER_TIME: 0.12,
  BASE_SPEED: 300,
  MAX_SPEED: 580,
  SPEED_ACCEL: 3.4, // px/s gained per second of survival
  DISTANCE_SCORE_RATE: 0.055, // points per pixel traveled
  COIN_SCORE_BONUS: 15,
} as const;
