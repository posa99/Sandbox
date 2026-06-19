/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { ElementType } from '../types';
import { ELEMENTS } from '../utils/elements';
import * as Lucide from 'lucide-react';

interface ElementSelectorProps {
  selectedElement: ElementType;
  onSelectElement: (type: ElementType) => void;
}

export const ElementSelector: React.FC<ElementSelectorProps> = ({
  selectedElement,
  onSelectElement,
}) => {
  // Categories mapping for Nature/3D Theme
  const categories = [
    { name: 'Nature Work' as const, label: 'Ecology & Gardening', color: 'text-[#10a37f]', icon: <Lucide.Leaf className="w-4 h-4" /> },
    { name: 'Active Fluids' as const, label: 'Living Liquids', color: 'text-sky-400', icon: <Lucide.Droplet className="w-4 h-4 text-sky-400" /> },
    { name: 'Elemental' as const, label: 'Active Elements', color: 'text-amber-400', icon: <Lucide.Flame className="w-4 h-4" /> },
    { name: 'Tools' as const, label: 'Drawing Utilities', color: 'text-slate-400', icon: <Lucide.PenTool className="w-4 h-4" /> },
  ];

  const getElementBadgeColor = (type: ElementType) => {
    switch (type) {
      case 'empty': return 'border-slate-700 bg-slate-900/45 text-slate-400';
      case 'stone': return 'border-slate-500 bg-slate-800 text-slate-300';
      case 'dirt': return 'border-amber-900 bg-amber-950/30 text-amber-600';
      case 'grass': return 'border-emerald-500 bg-emerald-950/30 text-emerald-400';
      case 'wood': return 'border-amber-800 bg-amber-950/40 text-amber-500';
      case 'leaves': return 'border-green-600 bg-green-950/30 text-green-400';
      case 'sand': return 'border-yellow-600 bg-yellow-950/45 text-yellow-500';
      case 'water': return 'border-sky-500 bg-sky-950/40 text-sky-400';
      case 'lava': return 'border-red-600 bg-red-950/45 text-red-500 animate-pulse';
      case 'fire': return 'border-orange-500 bg-orange-950/40 text-orange-500 animate-pulse';
      case 'seed': return 'border-lime-500 bg-lime-950/40 text-lime-400';
      case 'acid': return 'border-fuchsia-500 bg-fuchsia-950/40 text-fuchsia-400';
      case 'smoke': return 'border-gray-500 bg-gray-800 text-gray-300';
    }
  };

  return (
    <div className="flex flex-col gap-4 p-4 rounded-2xl border border-[#2f2f2f] bg-[#171717]/90 backdrop-blur-md shadow-xl" id="element-palette-panel">
      <div className="flex items-center justify-between border-b border-[#2f2f2f] pb-2.5">
        <div className="flex items-center gap-2">
          <Lucide.Sparkles className="w-4 h-4 text-[#10a37f] animate-pulse" />
          <h2 className="text-xs font-bold tracking-wider text-slate-200 uppercase">Nature Palette</h2>
        </div>
        <span className="text-[10px] bg-[#212121] border border-[#2f2f2f] px-2 py-0.5 rounded-full text-slate-400 font-mono">
          {Object.keys(ELEMENTS).length} Spheres
        </span>
      </div>

      <div className="flex flex-col gap-3.5 overflow-y-auto max-h-[360px] pr-1 scrollbar-thin scrollbar-thumb-slate-800 scrollbar-track-transparent">
        {categories.map((cat) => {
          // Filter materials in this category
          const elementsInCat = Object.values(ELEMENTS).filter(
            (el) => el.category === cat.name
          );

          if (elementsInCat.length === 0) return null;

          return (
            <div key={cat.name} className="flex flex-col gap-2">
              <div className={`flex items-center gap-1.5 text-[10px] font-bold ${cat.color} uppercase tracking-wider`}>
                {cat.icon}
                <span>{cat.label}</span>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                {elementsInCat.map((el) => {
                  const isSelected = selectedElement === el.type;
                  const tagStyles = getElementBadgeColor(el.type);

                  return (
                    <button
                      key={el.type}
                      id={`element-btn-${el.type}`}
                      onClick={() => onSelectElement(el.type)}
                      className={`group relative flex items-center gap-2 px-2 py-1.5 rounded-lg border text-left transition-all duration-200 ${
                        isSelected
                          ? `ring-1 ring-[#10a37f] border-[#10a37f]/50 shadow-md ${tagStyles}`
                          : 'border-[#2f2f2f] bg-[#212121]/60 text-slate-300 hover:bg-[#212121] hover:border-slate-700/80'
                      }`}
                    >
                      {/* Color Sphere Preview */}
                      <span
                        className="w-3 h-3 rounded-full shrink-0 border border-black/30 shadow-inner"
                        style={{ backgroundColor: el.color }}
                      />

                      <div className="flex flex-col min-w-0">
                        <span className="text-[11px] font-medium truncate group-hover:text-white transition-colors duration-200">
                          {el.name.replace(/\s*\(.*\)/, '')}
                        </span>
                      </div>

                      {/* Sparkly particles inside active fire/seed elements */}
                      {isSelected && (el.type === 'seed' || el.type === 'fire') && (
                        <span className="absolute right-1 top-1.5 w-1 h-1 rounded-full bg-yellow-300 animate-ping" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Guide display */}
      <div className="mt-1 border-t border-[#2f2f2f] pt-3" id="element-reaction-guide">
        <div className="flex items-center gap-1 text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">
          <Lucide.BookOpen className="w-3.5 h-3.5 text-[#10a37f]" />
          <span>Voxel Instincts</span>
        </div>
        <div className="p-2.5 rounded-xl bg-[#212121]/50 border border-[#2f2f2f] text-xs text-slate-300 space-y-1">
          <div className="flex items-center gap-1.5">
            <span
              className="w-2.5 h-2.5 rounded-full"
              style={{ backgroundColor: ELEMENTS[selectedElement]?.color || '#000' }}
            />
            <span className="font-semibold text-slate-100">{ELEMENTS[selectedElement]?.name}</span>
            <span className="text-[9px] font-mono bg-slate-800/80 px-1.5 py-0.2 rounded text-slate-400 select-none">
              {ELEMENTS[selectedElement]?.state}
            </span>
          </div>
          <p className="text-[11px] text-slate-400 leading-relaxed font-sans">
             {ELEMENTS[selectedElement]?.description}
          </p>

          <div className="border-t border-[#2f2f2f]/40 pt-1.5 mt-2 space-y-0.5 text-[9px] text-[#10a37f] font-mono">
            {selectedElement === 'seed' && (
              <span className="text-lime-400 block font-bold uppercase text-[8px] tracking-wider animate-pulse">
                ★ Sprout: Spray with Water or Place in Wetlands
              </span>
            )}
            {selectedElement === 'dirt' && (
              <span className="text-[#10a37f] block font-bold">
                ★ Growth Element: Can sustain Grass, Moss, and Flowers
              </span>
            )}
            {selectedElement === 'acid' && (
              <span className="text-fuchsia-400 block font-bold">
                ★ Corrosive Slime: Disintegrates trees & moss
              </span>
            )}
            {selectedElement === 'water' && (
              <span className="text-sky-400 block font-bold">
                ★ Spring Stream: Feeds bonsai tree seeds
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
