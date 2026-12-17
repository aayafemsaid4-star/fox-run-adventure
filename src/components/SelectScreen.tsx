import React from 'react';
import { CAMERA_LABELS } from '../game3d/labels';
import { CHARACTERS, GamePrefs, LEVELS } from '../game3d/data';

interface SelectScreenProps {
  prefs: GamePrefs;
  bestScore: number;
  totalCoins: number;
  onChange: (next: GamePrefs) => void;
  onClose: () => void;
}

const card = (active: boolean, locked: boolean): string =>
  `flex flex-col items-center justify-center gap-0.5 rounded-2xl border-2 px-2 py-3 text-center transition-colors ${
    active ? 'border-amber-300 bg-amber-400/25' : 'border-white/15 bg-black/30'
  } ${locked ? 'opacity-45' : 'cursor-pointer active:bg-white/10'}`;

export const SelectScreen: React.FC<SelectScreenProps> = ({ prefs, bestScore, totalCoins, onChange, onClose }) => (
  <div className="absolute inset-0 z-30 flex flex-col gap-4 overflow-y-auto bg-[#0b1f14]/95 px-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))] text-white pointer-events-auto">
    <div className="flex items-center justify-between">
      <h2 className="text-2xl font-black text-amber-200">Choose your run</h2>
      <button type="button" onClick={onClose} className="min-h-[44px] min-w-[44px] rounded-xl bg-white/10 text-xl font-bold" aria-label="Close">✕</button>
    </div>

    <section>
      <h3 className="mb-2 text-sm font-bold tracking-wide text-amber-100/80">CAMERA</h3>
      <div className="grid grid-cols-2 gap-2">
        {(['behind', 'side'] as const).map((m) => (
          <button key={m} type="button" className={card(prefs.cameraMode === m, false)} onClick={() => onChange({ ...prefs, cameraMode: m })}>
            <span className="text-2xl">{CAMERA_LABELS[m].emoji}</span>
            <span className="text-sm font-bold">{CAMERA_LABELS[m].title}</span>
            <span className="text-[11px] text-white/70">{CAMERA_LABELS[m].hint}</span>
          </button>
        ))}
      </div>
    </section>

    <section>
      <h3 className="mb-2 text-sm font-bold tracking-wide text-amber-100/80">CHARACTER</h3>
      <div className="grid grid-cols-2 gap-2">
        {CHARACTERS.map((c) => {
          const locked = totalCoins < c.unlockCoins;
          return (
            <button key={c.id} type="button" disabled={locked} className={card(prefs.characterId === c.id, locked)} onClick={() => onChange({ ...prefs, characterId: c.id })}>
              <span className="text-3xl">{locked ? '🔒' : c.emoji}</span>
              <span className="text-sm font-bold">{c.name}</span>
              <span className="text-[11px] text-white/70">{locked ? `${c.unlockCoins} coins collected` : 'Unlocked'}</span>
            </button>
          );
        })}
      </div>
    </section>

    <section>
      <h3 className="mb-2 text-sm font-bold tracking-wide text-amber-100/80">LEVEL</h3>
      <div className="grid grid-cols-2 gap-2">
        {LEVELS.map((l) => {
          const locked = bestScore < l.unlockScore;
          return (
            <button key={l.id} type="button" disabled={locked} className={card(prefs.levelId === l.id, locked)} onClick={() => onChange({ ...prefs, levelId: l.id })}>
              <span className="text-3xl">{locked ? '🔒' : l.emoji}</span>
              <span className="text-sm font-bold">{l.name}</span>
              <span className="text-[11px] text-white/70">{locked ? `Best score ${l.unlockScore}` : 'Unlocked'}</span>
            </button>
          );
        })}
      </div>
    </section>

    <button type="button" onClick={onClose} className="mt-auto min-h-[52px] rounded-2xl bg-gradient-to-b from-amber-400 to-orange-500 text-lg font-black text-[#2d1203]">Done</button>
  </div>
);
