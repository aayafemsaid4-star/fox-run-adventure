import { GAME_CONSTANTS, PlayerState, Rect } from '../types/game';

export interface PlayerEventCallbacks {
  onJump: () => void;
  onLand: (x: number, y: number) => void;
  onSlide: (x: number, y: number) => void;
}

export class PlayerController {
  public state: PlayerState;
  private jumpBufferTimer = 0;
  private coyoteTimer = 0;
  private pendingSlide = false;
  private slideParticleTimer = 0;

  constructor() {
    this.state = this.createInitialState();
  }

  private createInitialState(): PlayerState {
    return {
      x: GAME_CONSTANTS.PLAYER_X,
      y: GAME_CONSTANTS.GROUND_Y,
      vy: 0,
      width: GAME_CONSTANTS.PLAYER_STAND_WIDTH,
      height: GAME_CONSTANTS.PLAYER_STAND_HEIGHT,
      action: 'run',
      isGrounded: true,
      isSliding: false,
      slideTimer: 0,
      runCycle: 0,
      squashX: 1,
      squashY: 1,
      invincibleFlash: 0,
    };
  }

  public reset(): void {
    this.state = this.createInitialState();
    this.jumpBufferTimer = 0;
    this.coyoteTimer = 0;
    this.pendingSlide = false;
    this.slideParticleTimer = 0;
  }

  public requestJump(): void {
    if (this.state.action === 'hit') return;
    this.jumpBufferTimer = GAME_CONSTANTS.JUMP_BUFFER_TIME;
    this.pendingSlide = false;
  }

  public requestSlide(callbacks?: PlayerEventCallbacks): void {
    if (this.state.action === 'hit') return;

    if (this.state.isGrounded) {
      if (!this.state.isSliding) {
        this.startSlide(callbacks);
      } else {
        // Refresh slide duration slightly if swiped again
        this.state.slideTimer = Math.max(
          this.state.slideTimer,
          GAME_CONSTANTS.SLIDE_DURATION * 0.75
        );
      }
    } else {
      // Fast-fall mid-air and immediately enter slide on landing
      this.state.vy = Math.max(
        this.state.vy,
        GAME_CONSTANTS.FAST_FALL_VELOCITY
      );
      this.pendingSlide = true;
      this.state.squashX = 0.88;
      this.state.squashY = 1.15;
    }
  }

  private startSlide(callbacks?: PlayerEventCallbacks): void {
    this.state.isSliding = true;
    this.state.slideTimer = GAME_CONSTANTS.SLIDE_DURATION;
    this.state.action = 'slide';
    this.state.width = GAME_CONSTANTS.PLAYER_SLIDE_WIDTH;
    this.state.height = GAME_CONSTANTS.PLAYER_SLIDE_HEIGHT;
    this.state.squashX = 1.18;
    this.state.squashY = 0.82;
    this.slideParticleTimer = 0;
    callbacks?.onSlide(this.state.x, this.state.y);
  }

  private executeJump(callbacks?: PlayerEventCallbacks): void {
    this.state.vy = GAME_CONSTANTS.JUMP_VELOCITY;
    this.state.isGrounded = false;
    this.state.isSliding = false;
    this.state.slideTimer = 0;
    this.state.width = GAME_CONSTANTS.PLAYER_STAND_WIDTH;
    this.state.height = GAME_CONSTANTS.PLAYER_STAND_HEIGHT;
    this.state.action = 'jump';
    this.state.squashX = 0.82;
    this.state.squashY = 1.22;
    this.jumpBufferTimer = 0;
    this.coyoteTimer = 0;
    this.pendingSlide = false;
    callbacks?.onJump();
  }

  public setHit(): void {
    this.state.action = 'hit';
    this.state.isSliding = false;
    this.state.vy = -320;
    this.state.isGrounded = false;
    this.state.squashX = 1.2;
    this.state.squashY = 0.8;
    this.state.invincibleFlash = 1;
  }

  public updateMenuPreview(dt: number, speed: number): void {
    this.state.runCycle += dt * (speed / 44);
    this.state.squashX += (1 - this.state.squashX) * Math.min(1, dt * 12);
    this.state.squashY += (1 - this.state.squashY) * Math.min(1, dt * 12);
  }

  public update(
    dt: number,
    speed: number,
    callbacks: PlayerEventCallbacks,
    emitSlideDust?: (x: number, y: number) => void
  ): void {
    const s = this.state;

    // Smooth squash & stretch recovery
    s.squashX += (1 - s.squashX) * Math.min(1, dt * 14);
    s.squashY += (1 - s.squashY) * Math.min(1, dt * 14);

    if (s.action === 'hit') {
      s.vy += GAME_CONSTANTS.GRAVITY * dt;
      s.y += s.vy * dt;
      if (s.y >= GAME_CONSTANTS.GROUND_Y) {
        s.y = GAME_CONSTANTS.GROUND_Y;
        s.vy = 0;
      }
      return;
    }

    // Timers
    if (this.jumpBufferTimer > 0) {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
    }

    if (s.isGrounded) {
      this.coyoteTimer = GAME_CONSTANTS.COYOTE_TIME;
    } else if (this.coyoteTimer > 0) {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }

    // Consume buffered jump when grounded or within coyote window
    if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
      this.executeJump(callbacks);
    }

    // Slide countdown
    if (s.isSliding) {
      s.slideTimer -= dt;
      this.slideParticleTimer -= dt;
      if (this.slideParticleTimer <= 0) {
        this.slideParticleTimer = 0.065;
        emitSlideDust?.(s.x - 16, s.y - 2);
      }
      if (s.slideTimer <= 0) {
        s.isSliding = false;
        s.slideTimer = 0;
        s.width = GAME_CONSTANTS.PLAYER_STAND_WIDTH;
        s.height = GAME_CONSTANTS.PLAYER_STAND_HEIGHT;
        s.action = s.isGrounded ? 'run' : 'fall';
      }
    }

    // Vertical physics
    if (!s.isGrounded) {
      s.vy += GAME_CONSTANTS.GRAVITY * dt;
      s.y += s.vy * dt;

      if (s.y >= GAME_CONSTANTS.GROUND_Y) {
        s.y = GAME_CONSTANTS.GROUND_Y;
        s.vy = 0;
        s.isGrounded = true;

        if (this.jumpBufferTimer > 0) {
          this.executeJump(callbacks);
        } else if (this.pendingSlide) {
          this.pendingSlide = false;
          this.startSlide(callbacks);
          callbacks.onLand(s.x, s.y);
        } else {
          s.squashX = 1.2;
          s.squashY = 0.8;
          s.action = s.isSliding ? 'slide' : 'run';
          callbacks.onLand(s.x, s.y);
        }
      } else {
        s.action = s.vy < 0 ? 'jump' : 'fall';
      }
    } else {
      s.runCycle += dt * (speed / 42);
      if (!s.isSliding) {
        s.action = 'run';
      }
    }
  }

  public getHitbox(): Rect {
    const s = this.state;
    if (s.isSliding) {
      return {
        x: s.x - 22,
        y: s.y - 24,
        width: 44,
        height: 22,
      };
    }
    return {
      x: s.x - 15,
      y: s.y - 48,
      width: 32,
      height: 46,
    };
  }
}
