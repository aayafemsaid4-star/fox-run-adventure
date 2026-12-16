import { Coins, Home, RotateCcw, Trophy } from 'lucide-react';
import React from 'react';
import { GameHUDStats } from '../types/game';
import { SoundButton } from './SoundButton';

interface GameOverScreenProps {
  stats: GameHUDStats;
  muted: boolean;
  onPlayAgain: () => void;
  onMainMenu: () => void;
  onToggleMute: () => void;
}

export const GameOverScreen: React.FC<GameOverScreenProps> = ({
  stats,
  muted,
  onPlayAgain,
  onMainMenu,
  onToggleMute,
}) => {
  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center p-6 bg-black/60 backdrop-blur-sm pointer-events-auto">
      <div className="w-full max-w-[310px] rounded-3xl bg-[#132b1d] border border-amber-200/25 p-6 shadow-2xl flex flex-col items-center text-center">
        <div className="w-full flex items-center justify-between">
          <div className="text-left">
            <h2 className="text-2xl font-black text-amber-50 leading-tight">
              Game Over
            </h2>
            {stats.isNewBest && (
              <p className="text-xs font-extrabold text-amber-300 mt-0.5">
                New Best Score!
              </p>
            )}
          </div>
          <SoundButton muted={muted} onToggle={onToggleMute} />
        </div>

        {/* Final Score Hero */}
        <div className="w-full mt-4 rounded-2xl bg-[#0e2015] border border-amber-200/15 py-4 px-4">
          <span className="text-xs font-bold uppercase tracking-wider text-amber-200/75">
            Final Score
          </span>
          <div className="mt-1 text-4xl font-black text-white tabular-nums">
            {stats.score.toLocaleString()}
          </div>
        </div>

        {/* Best Score & Coins Collected */}
        <div className="w-full mt-3 grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-[#183625] border border-amber-200/15 p-3 flex flex-col items-center">
            <div className="flex items-center gap-1 text-xs font-bold text-amber-300">
              <Trophy className="w-3.5 h-3.5" />
              <span>Best Score</span>
            </div>
            <span className="mt-1 text-lg font-extrabold text-white tabular-nums">
              {stats.bestScore.toLocaleString()}
            </span>
          </div>

          <div className="rounded-2xl bg-[#183625] border border-amber-200/15 p-3 flex flex-col items-center">
            <div className="flex items-center gap-1 text-xs font-bold text-yellow-300">
              <Coins className="w-3.5 h-3.5" />
              <span>Coins</span>
            </div>
            <span className="mt-1 text-lg font-extrabold text-white tabular-nums">
              +{stats.coinsThisRun}
            </span>
            <span className="text-[11px] font-semibold text-amber-100/65 tabular-nums">
              Total {stats.totalCoins.toLocaleString()}
            </span>
          </div>
        </div>

        {/* Actions */}
        <div className="w-full flex flex-col gap-3 mt-5">
          <button
            type="button"
            onClick={onPlayAgain}
            className="w-full min-h-[52px] px-5 py-3 rounded-2xl bg-gradient-to-b from-amber-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 active:translate-y-0.5 text-[#2d1203] font-black text-lg shadow-[0_4px_0_#9a3412] active:shadow-[0_1px_0_#9a3412] transition-all duration-150 inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <RotateCcw className="w-5 h-5" />
            <span>Play Again</span>
          </button>

          <button
            type="button"
            onClick={onMainMenu}
            className="w-full min-h-[48px] px-5 py-3 rounded-2xl bg-[#102318] hover:bg-[#173322] active:scale-[0.98] text-amber-100 font-bold text-base border border-amber-200/15 transition-all duration-150 inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <Home className="w-4 h-4" />
            <span>Main Menu</span>
          </button>
        </div>
      </div>
    </div>
  );
};
