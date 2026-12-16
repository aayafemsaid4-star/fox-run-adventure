import { Home, Play, RotateCcw } from 'lucide-react';
import React from 'react';
import { SoundButton } from './SoundButton';

interface PauseMenuProps {
  muted: boolean;
  onResume: () => void;
  onRestart: () => void;
  onMainMenu: () => void;
  onToggleMute: () => void;
}

export const PauseMenu: React.FC<PauseMenuProps> = ({
  muted,
  onResume,
  onRestart,
  onMainMenu,
  onToggleMute,
}) => {
  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center p-6 bg-black/55 backdrop-blur-sm pointer-events-auto">
      <div className="w-full max-w-[300px] rounded-3xl bg-[#132b1d] border border-amber-200/25 p-6 shadow-2xl flex flex-col items-center text-center">
        <div className="w-full flex items-center justify-between mb-4">
          <h2 className="text-2xl font-black text-amber-50">Paused</h2>
          <SoundButton muted={muted} onToggle={onToggleMute} />
        </div>

        <div className="w-full flex flex-col gap-3 mt-1">
          <button
            type="button"
            onClick={onResume}
            className="w-full min-h-[50px] px-5 py-3 rounded-2xl bg-gradient-to-b from-amber-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 active:translate-y-0.5 text-[#2d1203] font-black text-base shadow-[0_4px_0_#9a3412] active:shadow-[0_1px_0_#9a3412] transition-all duration-150 inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <Play className="w-5 h-5 fill-current" />
            <span>Resume</span>
          </button>

          <button
            type="button"
            onClick={onRestart}
            className="w-full min-h-[48px] px-5 py-3 rounded-2xl bg-[#1d3f2b] hover:bg-[#254f36] active:scale-[0.98] text-amber-50 font-bold text-base border border-amber-200/20 transition-all duration-150 inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Restart</span>
          </button>

          <button
            type="button"
            onClick={onMainMenu}
            className="w-full min-h-[48px] px-5 py-3 rounded-2xl bg-[#102318] hover:bg-[#173322] active:scale-[0.98] text-amber-100/90 font-bold text-base border border-amber-200/15 transition-all duration-150 inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <Home className="w-4 h-4" />
            <span>Main Menu</span>
          </button>
        </div>
      </div>
    </div>
  );
};
