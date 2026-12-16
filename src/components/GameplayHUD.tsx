import { Coins, Pause } from 'lucide-react';
import React from 'react';
import { GameHUDStats } from '../types/game';
import { SoundButton } from './SoundButton';

interface GameplayHUDProps {
  stats: GameHUDStats;
  muted: boolean;
  showControlsHint: boolean;
  onPause: () => void;
  onToggleMute: () => void;
}

export const GameplayHUD: React.FC<GameplayHUDProps> = ({
  stats,
  muted,
  showControlsHint,
  onPause,
  onToggleMute,
}) => {
  return (
    <div className="absolute inset-0 z-10 flex flex-col justify-between px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] pointer-events-none">
      {/* Compact Top Bar */}
      <div className="flex items-start justify-between gap-3">
        {/* Score & Coin Counters */}
        <div className="flex flex-col gap-1.5 bg-[#102619]/78 backdrop-blur-sm border border-amber-200/20 rounded-2xl px-3.5 py-2 shadow-md">
          <div className="flex items-baseline gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-200/80">
              Score
            </span>
            <span className="text-2xl font-black leading-none text-white tabular-nums">
              {stats.score.toLocaleString()}
            </span>
          </div>

          <div className="flex items-center gap-3 text-xs font-bold text-amber-100">
            <span className="inline-flex items-center gap-1.5 text-yellow-300 tabular-nums">
              <Coins className="w-3.5 h-3.5" />
              {stats.coinsThisRun}
            </span>
            <span aria-hidden="true" className="text-amber-200/35">
              ·
            </span>
            <span className="text-amber-100/80 tabular-nums">
              Best {stats.bestScore.toLocaleString()}
            </span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2 pointer-events-auto">
          <SoundButton muted={muted} onToggle={onToggleMute} />
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onPause();
            }}
            onPointerDown={(e) => e.stopPropagation()}
            aria-label="Pause game"
            title="Pause game"
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl bg-[#102619]/80 hover:bg-[#173624] active:scale-95 text-amber-100 border border-amber-200/20 shadow-md transition-transform duration-150 focus-visible:outline-2 focus-visible:outline-amber-400 cursor-pointer"
          >
            <Pause className="w-5 h-5 fill-current" />
          </button>
        </div>
      </div>

      {/* Brief onboarding hint at the start of a run */}
      <div
        className={`flex justify-center pb-3 transition-opacity duration-500 ${
          showControlsHint ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <div className="rounded-xl bg-[#102619]/75 px-4 py-1.5 text-xs font-bold text-amber-100 border border-amber-200/15 shadow">
          Tap to Jump · Swipe Down to Slide
        </div>
      </div>
    </div>
  );
};
