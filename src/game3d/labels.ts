import { CameraMode } from './data';

export const CAMERA_LABELS: Record<CameraMode, { emoji: string; title: string; hint: string }> = {
  behind: { emoji: '🏃', title: 'Behind (3 lanes)', hint: 'Swipe left/right, up, down' },
  side: { emoji: '➡️', title: 'Side view', hint: 'Tap to jump, swipe down' },
};
