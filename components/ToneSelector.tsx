
import React from 'react';
import { TONE_CONFIGS } from '../constants';
import { MemeTone } from '../types';

interface ToneSelectorProps {
  selectedTone: MemeTone;
  onSelect: (tone: MemeTone) => void;
}

export const ToneSelector: React.FC<ToneSelectorProps> = ({ selectedTone, onSelect }) => {
  return (
    <div className="flex overflow-x-auto gap-3 pb-2 snap-x hide-scrollbar">
      {TONE_CONFIGS.map((config) => (
        <button
          key={config.id}
          onClick={() => onSelect(config.id)}
          className={`flex-shrink-0 snap-center relative w-20 h-24 rounded-2xl transition-all duration-300 flex flex-col items-center justify-center gap-2 border-2 ${
            selectedTone === config.id
              ? `bg-gradient-to-br ${config.color} border-white/40 shadow-lg shadow-black/20`
              : 'bg-slate-800/50 border-white/5'
          }`}
        >
          <span className="text-3xl drop-shadow-md">{config.emoji}</span>
          <span className="text-[9px] font-black tracking-widest uppercase">
            {config.label}
          </span>
          {selectedTone === config.id && (
             <div className="absolute top-1.5 right-1.5 bg-white text-slate-900 rounded-full w-4 h-4 flex items-center justify-center text-[10px] font-black">
               ✓
             </div>
          )}
        </button>
      ))}
      <style>{`
        .hide-scrollbar::-webkit-scrollbar {
          display: none;
        }
        .hide-scrollbar {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>
    </div>
  );
};
