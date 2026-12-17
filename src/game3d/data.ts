/**
 * Game DATA: add a character or a level by adding one entry here.
 * No engine code needs to change.
 */
export type CameraMode = 'side' | 'behind';

export interface GamePrefs {
  characterId: string;
  levelId: string;
  cameraMode: CameraMode;
}

export const DEFAULT_PREFS: GamePrefs = { characterId: 'fox', levelId: 'forest', cameraMode: 'behind' };

export interface CharacterDef {
  id: string;
  name: string;
  emoji: string;
  body: number;   // main fur color
  belly: number;  // belly + snout
  tip: number;    // tail tip
  dark: number;   // ear insides, legs, mask
  earLen: number;
  tailLen: number;
  scale: number;
  jump: number;   // jump power multiplier
  mask?: boolean; // raccoon-style eye mask
  unlockCoins: number; // total coins collected needed to unlock
}

export const CHARACTERS: CharacterDef[] = [
  { id: 'fox', name: 'Fox', emoji: '🦊', body: 0xf07818, belly: 0xfff1dc, tip: 0xffffff, dark: 0x2a1810, earLen: 0.55, tailLen: 0.7, scale: 1, jump: 1, unlockCoins: 0 },
  { id: 'snowfox', name: 'Snow Fox', emoji: '❄️', body: 0xeef6ff, belly: 0xffffff, tip: 0x7fb4ff, dark: 0x5a7aa0, earLen: 0.5, tailLen: 0.8, scale: 1, jump: 1.05, unlockCoins: 150 },
  { id: 'raccoon', name: 'Raccoon', emoji: '🦝', body: 0x8a8f99, belly: 0xdfe3ea, tip: 0x2b2d33, dark: 0x2b2d33, earLen: 0.38, tailLen: 0.85, scale: 1.05, jump: 0.97, mask: true, unlockCoins: 400 },
  { id: 'blackfox', name: 'Shadow Fox', emoji: '🖤', body: 0x2a2a35, belly: 0x6a6a7a, tip: 0xff4d4d, dark: 0x14141c, earLen: 0.6, tailLen: 0.75, scale: 1, jump: 1.08, unlockCoins: 800 },
];

export interface LevelDef {
  id: string;
  name: string;
  emoji: string;
  sky: number; fog: number; ground: number; path: number; stripe: number;
  decor: 'pine' | 'snowpine' | 'cactus' | 'night';
  decorA: number; decorB: number;
  obsA: number; obsB: number;
  baseSpeed: number; maxSpeed: number; accel: number; // world units per second
  gapMin: number; gapMax: number;                      // distance between obstacle groups
  wallWeight: number;                                  // how often full-height walls appear (3-lane mode)
  unlockScore: number;                                 // best score needed to unlock
}

export const LEVELS: LevelDef[] = [
  { id: 'forest', name: 'Sunny Forest', emoji: '🌲', sky: 0x8fd3f4, fog: 0xbfe6f5, ground: 0x4f9a3a, path: 0x8a5a34, stripe: 0x6f4524, decor: 'pine', decorA: 0x2f7d32, decorB: 0x6b4423, obsA: 0x9b6a3c, obsB: 0xf2c14e, baseSpeed: 13, maxSpeed: 25, accel: 0.22, gapMin: 18, gapMax: 30, wallWeight: 2, unlockScore: 0 },
  { id: 'snow', name: 'Snowy Peaks', emoji: '❄️', sky: 0xbcd7ee, fog: 0xe6f0f8, ground: 0xf4f8fb, path: 0x9fb3c8, stripe: 0x7f96ad, decor: 'snowpine', decorA: 0x2c6b4a, decorB: 0x5a3d2a, obsA: 0x7aa7c7, obsB: 0xffffff, baseSpeed: 14, maxSpeed: 26, accel: 0.24, gapMin: 17, gapMax: 28, wallWeight: 2, unlockScore: 400 },
  { id: 'desert', name: 'Desert Canyon', emoji: '🏜️', sky: 0xf6c88a, fog: 0xf9dcb0, ground: 0xe0b36a, path: 0xb9854a, stripe: 0x96683a, decor: 'cactus', decorA: 0x4d9a3c, decorB: 0x7b5a35, obsA: 0xa8643a, obsB: 0xf2e0a0, baseSpeed: 15, maxSpeed: 28, accel: 0.26, gapMin: 16, gapMax: 26, wallWeight: 3, unlockScore: 1200 },
  { id: 'night', name: 'Moonlit Woods', emoji: '🌙', sky: 0x0e1530, fog: 0x141c3c, ground: 0x1d2a3a, path: 0x2e3a52, stripe: 0x222c42, decor: 'night', decorA: 0x1f4a3a, decorB: 0x3a2a22, obsA: 0x5a4a7a, obsB: 0xffc857, baseSpeed: 15, maxSpeed: 29, accel: 0.28, gapMin: 15, gapMax: 25, wallWeight: 3, unlockScore: 2500 },
];
