/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { TerrariumPreset } from '../types';
import { TERRARIUM_PRESETS } from '../utils/physics';
import * as Lucide from 'lucide-react';

interface PresetsPanelProps {
  onSelectPreset: (preset: TerrariumPreset) => void;
  activePresetId: string;
}

export const PresetsPanel: React.FC<PresetsPanelProps> = ({
  onSelectPreset,
  activePresetId,
}) => {
  const getPresetIcon = (iconName: string) => {
    switch (iconName) {
      case 'Shrub':
        return <Lucide.TreePine className="w-4 h-4 text-white" />;
      case 'Flame':
        return <Lucide.Flame className="w-4 h-4 text-white animate-pulse" />;
      case 'Compass':
        return <Lucide.Compass className="w-4 h-4 text-white" />;
      case 'Grid':
      default:
        return <Lucide.Grid className="w-4 h-4 text-white" />;
    }
  };

  return (
    <div className="flex flex-col gap-4 p-4 rounded-2xl border border-[#2f2f2f] bg-[#171717]/90 backdrop-blur-md shadow-xl" id="physics-presets-panel">
      <div className="flex items-center gap-2 border-b border-[#2f2f2f] pb-2.5">
        <Lucide.Sparkles className="w-4 h-4 text-[#10a37f]" />
        <h2 className="text-xs font-bold tracking-wider text-slate-200 uppercase">Garden Landscapes</h2>
      </div>
 
      <div className="flex flex-col gap-2 max-h-[195px] overflow-y-auto pr-1 scrollbar-thin scrollbar-thumb-slate-800 scrollbar-track-transparent">
        {TERRARIUM_PRESETS.map((preset) => {
          const isActive = activePresetId === preset.id;
          return (
            <button
              key={preset.id}
              onClick={() => onSelectPreset(preset)}
              id={`preset-btn-${preset.id}`}
              className={`flex items-start gap-3 p-2.5 rounded-xl border text-left transition-all duration-200 ${
                isActive
                  ? 'border-[#10a37f] bg-[#10a37f]/10 ring-1 ring-[#10a37f]/20'
                  : 'border-[#2f2f2f] bg-[#212121]/60 text-slate-300 hover:bg-[#212121] hover:border-slate-700/80'
              }`}
            >
              {/* Preset Icon Bullet */}
              <span
                className="w-8 h-8 rounded-lg shrink-0 flex items-center justify-center border border-black/30 shadow-md text-xs font-bold"
                style={{ backgroundColor: preset.previewColor }}
              >
                {getPresetIcon(preset.iconName)}
              </span>
 
              <div className="flex-1 min-w-0">
                <span className={`block text-xs font-bold ${isActive ? 'text-[#10a37f]' : 'text-slate-200'}`}>
                  {preset.name}
                </span>
                <span className="block text-[10px] text-slate-400 leading-relaxed line-clamp-2 mt-0.5 font-sans">
                  {preset.description}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
