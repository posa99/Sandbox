/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { ElementType } from '../types';
import { ELEMENTS } from '../utils/elements';
import * as Lucide from 'lucide-react';

interface StatsPanelProps {
  fps: number;
  totalParticles: number;
  elementCounts: Record<ElementType, number>;
  gridWidth: number;
  gridHeight: number;
  gridDepth: number;
}

export const StatsPanel: React.FC<StatsPanelProps> = ({
  fps,
  totalParticles,
  elementCounts,
  gridWidth,
  gridHeight,
  gridDepth,
}) => {
  const totalGridCells = gridWidth * gridHeight * gridDepth;
  const occupancyPercentage = ((totalParticles / totalGridCells) * 100).toFixed(1);

  // Filter elements that are active (count > 0 and not air / empty)
  const activeEntries = (Object.entries(elementCounts) as Array<[ElementType, number]>)
    .map(([type, count]) => ({
      type,
      count,
      def: ELEMENTS[type],
    }))
    .filter((entry) => entry.type !== 'empty' && entry.count > 0 && entry.def)
    .sort((a, b) => b.count - a.count);

  return (
    <div className="flex flex-col gap-4 p-4 rounded-2xl border border-[#2f2f2f] bg-[#171717]/90 backdrop-blur-md shadow-xl" id="simulation-diagnostics-panel">
      <div className="flex items-center gap-2 border-b border-[#2f2f2f] pb-2.5">
        <Lucide.Activity className="w-4 h-4 text-[#10a37f]" />
        <h2 className="text-xs font-bold tracking-wider text-slate-200 uppercase">Terrarium Sensors</h2>
      </div>

      <div className="grid grid-cols-2 gap-3" id="diagnostics-summary-grid">
        {/* FPS counter */}
        <div className="p-3 bg-[#212121]/60 rounded-xl border border-[#2f2f2f]">
          <span className="block text-[9px] font-bold text-slate-500 uppercase tracking-widest">Render Sync</span>
          <div className="flex items-baseline gap-1" id="fps-value-container">
            <span className="text-lg font-bold font-mono text-[#10a37f]">{fps}</span>
            <span className="text-[10px] font-mono text-slate-500">FPS</span>
          </div>
        </div>

        {/* Total Active Particles */}
        <div className="p-3 bg-[#212121]/60 rounded-xl border border-[#2f2f2f]">
          <span className="block text-[9px] font-bold text-slate-500 uppercase tracking-widest">Active Voxels</span>
          <div className="flex items-baseline gap-1" id="particle-count-container">
            <span className="text-lg font-bold font-mono text-[#10a37f]">
              {totalParticles.toLocaleString()}
            </span>
            <span className="text-[10px] font-mono text-slate-500">({occupancyPercentage}%)</span>
          </div>
        </div>
      </div>

      {/* Occupancy Progress bar */}
      <div className="space-y-1.5 mt-1">
        <div className="flex justify-between text-xs text-slate-400 font-medium">
          <span className="text-[10.5px]">Terrarium Voxel Congestion</span>
          <span className="font-mono text-[10.5px]">{occupancyPercentage}%</span>
        </div>
        <div className="w-full bg-[#212121] rounded-full h-1.5 overflow-hidden border border-[#2f2f2f]">
          <div
            className="bg-[#10a37f] h-full rounded-full transition-all duration-300"
            style={{ width: `${Math.min(100, parseFloat(occupancyPercentage))}%` }}
          />
        </div>
      </div>

      {/* Active Elements list */}
      <div className="space-y-2">
        <span className="text-[9px] font-bold text-slate-500 uppercase tracking-wider block">
          Ecosystem Biosphere Ratio
        </span>
        {activeEntries.length === 0 ? (
          <div className="py-6 text-center text-xs text-slate-500 italic bg-slate-900/40 rounded-xl border border-dashed border-slate-850">
            Empty container. Paint with nature elements!
          </div>
        ) : (
          <div className="space-y-2 max-h-[145px] overflow-y-auto pr-1 scrollbar-thin scrollbar-thumb-slate-800 scrollbar-track-transparent">
            {activeEntries.map(({ type, count, def }) => {
              const pet = ((count / totalParticles) * 100).toFixed(1);
              return (
                <div key={type} className="space-y-1">
                  <div className="flex justify-between text-[11px] font-mono font-medium">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span
                        className="w-2 h-2 rounded-full shrink-0 border border-black/25"
                        style={{ backgroundColor: def.color }}
                      />
                      <span className="text-slate-350 truncate">{def.name.replace(/\s*\(.*\)/, '')}</span>
                    </div>
                    <span className="text-slate-500 shrink-0 text-[10px]">
                      {count.toLocaleString()} ({pet}%)
                    </span>
                  </div>
                  <div className="w-full bg-slate-900/85 h-1 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{
                        backgroundColor: def.color,
                        width: `${pet}%`,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
