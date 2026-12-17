import { Coins, Play, Trophy } from 'lucide-react';
import React from 'react';
import { SoundButton } from './SoundButton';

interface MainMenuProps {
  bestScore: number;
  totalCoins: number;
  muted: boolean;
  onPlay: () => void;
  onCustomize: () => void;
  onToggleMute: () => void;
}

export const MainMenu: React.FC<MainMenuProps> = ({
  bestScore,
  totalCoins,
  muted,
  onPlay,
  onCustomize,
  onToggleMute,
}) => {
  return (
    <div className="absolute inset-0 z-20 flex flex-col justify-between px-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))] bg-gradient-to-b from-[#0b1f14]/55 via-transparent to-[#0b1f14]/85 pointer-events-auto">
      {/* Top Bar */}
      <div className="flex items-center justify-end">
        <SoundButton muted={muted} onToggle={onToggleMute} />
      </div>

      {/* Title Crest */}
      <div className="flex flex-col items-center text-center mt-2">
        <div className="animate-float-slow flex flex-col items-center">
          <span className="text-xs font-bold tracking-[0.2em] uppercase text-amber-200/90 drop-shadow">
            Endless Forest Runner
          </span>
          <h1 className="mt-1.5 text-4xl sm:text-[42px] font-black leading-[1.05] tracking-tight text-amber-50 drop-shadow-[0_4px_0_rgba(32,18,6,0.9)] text-balance">
            Fox Run
            <span className="block text-amber-400">Adventure</span>
          </h1>
        </div>

        {/* Saved Stats Panel */}
        <div className="mt-6 w-full max-w-[300px] grid grid-cols-2 divide-x divide-amber-200/15 rounded-2xl bg-[#11271a]/82 backdrop-blur-md border border-amber-200/20 py-3.5 px-3 shadow-lg">
          <div className="flex flex-col items-center px-2">
            <div className="flex items-center gap-1.5 text-amber-300 text-xs font-semibold">
              <Trophy className="w-3.5 h-3.5" />
              <span>Best Score</span>
            </div>
            <span className="mt-1 text-xl font-extrabold text-white tabular-nums">
              {bestScore.toLocaleString()}
            </span>
          </div>

          <div className="flex flex-col items-center px-2">
            <div className="flex items-center gap-1.5 text-yellow-300 text-xs font-semibold">
              <Coins className="w-3.5 h-3.5" />
              <span>Total Coins</span>
            </div>
            <span className="mt-1 text-xl font-extrabold text-white tabular-nums">
              {totalCoins.toLocaleString()}
            </span>
          </div>
        </div>
      </div>

      {/* Natural Thumb Zone CTA */}
      <div className="flex flex-col items-center gap-3 pb-4">
        <button
          type="button"
          onClick={onPlay}
          className="w-full max-w-[280px] min-h-[56px] px-8 py-3.5 rounded-2xl bg-gradient-to-b from-amber-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 active:translate-y-0.5 text-[#2d1203] font-black text-xl tracking-wide shadow-[0_5px_0_#9a3412,0_10px_24px_rgba(0,0,0,0.4)] active:shadow-[0_2px_0_#9a3412] transition-all duration-150 inline-flex items-center justify-center gap-2.5 whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-white"
        >
          <Play className="w-6 h-6 fill-current" />
          <span>Play</span>
        </button>

        <button
          type="button"
          onClick={onCustomize}
          className="w-full max-w-[280px] min-h-[48px] px-6 py-2.5 rounded-2xl bg-white/12 border border-white/25 text-white font-bold text-base cursor-pointer active:bg-white/20"
        >
          🦊 Character · Level · Camera
        </button>

        <p className="text-xs font-semibold text-amber-100/85 tracking-wide drop-shadow">
          Tap / Swipe up to Jump · Swipe down to Slide · Swipe sideways to change lane
        </p>
      </div>
    </div>
  );
};
