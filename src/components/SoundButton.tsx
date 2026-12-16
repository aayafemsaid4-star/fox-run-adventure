import { Volume2, VolumeX } from 'lucide-react';
import React from 'react';

interface SoundButtonProps {
  muted: boolean;
  onToggle: () => void;
  className?: string;
}

export const SoundButton: React.FC<SoundButtonProps> = ({
  muted,
  onToggle,
  className = '',
}) => {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onToggle();
      }}
      onPointerDown={(e) => e.stopPropagation()}
      aria-label={muted ? 'Unmute sound' : 'Mute sound'}
      title={muted ? 'Unmute sound' : 'Mute sound'}
      className={`min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl bg-[#102619]/80 hover:bg-[#173624] active:scale-95 text-amber-100 border border-amber-200/20 shadow-md transition-transform duration-150 focus-visible:outline-2 focus-visible:outline-amber-400 cursor-pointer ${className}`}
    >
      {muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
    </button>
  );
};
