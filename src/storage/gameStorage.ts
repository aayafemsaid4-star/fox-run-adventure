import { PersistedGameData } from '../types/game';

const STORAGE_KEY = 'fox_run_adventure_save_v1';

const DEFAULT_SAVE: PersistedGameData = {
  bestScore: 0,
  totalCoins: 0,
  soundMuted: false,
};

export const gameStorage = {
  load(): PersistedGameData {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return { ...DEFAULT_SAVE };
      }
      const parsed = JSON.parse(raw) as Partial<PersistedGameData>;
      return {
        bestScore:
          typeof parsed.bestScore === 'number' && Number.isFinite(parsed.bestScore)
            ? Math.max(0, Math.floor(parsed.bestScore))
            : 0,
        totalCoins:
          typeof parsed.totalCoins === 'number' && Number.isFinite(parsed.totalCoins)
            ? Math.max(0, Math.floor(parsed.totalCoins))
            : 0,
        soundMuted: Boolean(parsed.soundMuted),
        characterId: typeof parsed.characterId === 'string' ? parsed.characterId : undefined,
        levelId: typeof parsed.levelId === 'string' ? parsed.levelId : undefined,
        cameraMode: parsed.cameraMode === 'side' || parsed.cameraMode === 'behind' ? parsed.cameraMode : undefined,
      };
    } catch {
      return { ...DEFAULT_SAVE };
    }
  },

  setPrefs(prefs: { characterId: string; levelId: string; cameraMode: 'side' | 'behind' }): void {
    this.save({ ...this.load(), ...prefs });
  },

  save(data: PersistedGameData): void {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore storage quota or private mode errors gracefully
    }
  },

  updateBestScore(score: number): { bestScore: number; isNewBest: boolean } {
    const current = this.load();
    const cleanScore = Math.max(0, Math.floor(score));
    if (cleanScore > current.bestScore) {
      this.save({ ...current, bestScore: cleanScore });
      return { bestScore: cleanScore, isNewBest: true };
    }
    return { bestScore: current.bestScore, isNewBest: false };
  },

  addCoins(amount: number): number {
    const current = this.load();
    const cleanAmount = Math.max(0, Math.floor(amount));
    const nextTotal = current.totalCoins + cleanAmount;
    this.save({ ...current, totalCoins: nextTotal });
    return nextTotal;
  },

  setSoundMuted(muted: boolean): void {
    const current = this.load();
    this.save({ ...current, soundMuted: muted });
  },
};
