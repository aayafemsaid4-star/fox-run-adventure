import { GameHUDStats, GameScreen } from './game';
import { GamePrefs } from '../game3d/data';

export interface RunnerCallbacks {
  onHUDUpdate: (stats: GameHUDStats) => void;
  onGameOver: (finalStats: GameHUDStats) => void;
}

/** Everything the UI needs from a game engine (2D classic or 3D). */
export interface RunnerEngine {
  attachCanvas(canvas: HTMLCanvasElement): void;
  detachCanvas(): void;
  resizeCanvas(): void;
  setScreen(screen: GameScreen): void;
  startNewRun(): void;
  handleJumpInput(): void;
  handleSlideInput(): void;
  /** -1 = left lane, +1 = right lane (3-lane camera only). */
  handleMoveInput(dir: -1 | 1): void;
  setPrefs(prefs: GamePrefs): void;
  getStats(): GameHUDStats;
}
