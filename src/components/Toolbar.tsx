/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { BrushShape, GravityDirection } from '../types';
import * as Lucide from 'lucide-react';

interface ToolbarProps {
  isPlaying: boolean;
  onTogglePlay: () => void;
  onStepFrame: () => void;
  onClear: () => void;
  brushSize: number;
  onBrushSizeChange: (size: number) => void;
  brushShape: BrushShape;
  onBrushShapeChange: (shape: BrushShape) => void;
  gravity: GravityDirection;
  onGravityChange: (dir: GravityDirection) => void;
  windSpeed: number;
  onWindSpeedChange: (speed: number) => void;
  thermalMode: boolean;
  onToggleThermalMode: () => void;
}

export const Toolbar: React.FC<ToolbarProps> = ({
  isPlaying,
  onTogglePlay,
  onStepFrame,
  onClear,
  brushSize,
  onBrushSizeChange,
  brushShape,
  onBrushShapeChange,
  gravity,
  onGravityChange,
  windSpeed,
  onWindSpeedChange,
  thermalMode,
  onToggleThermalMode,
}) => {
  const gravityOptions: { value: GravityDirection; label: string; icon: React.ReactNode }[] = [
    { value: 'down', label: 'Standard Down', icon: <Lucide.ArrowDown className="w-4 h-4" /> },
    { value: 'up', label: 'Anti-Gravity Up', icon: <Lucide.ArrowUp className="w-4 h-4" /> },
    { value: 'left', label: 'Pull Left', icon: <Lucide.ArrowLeft className="w-4 h-4" /> },
    { value: 'right', label: 'Pull Right', icon: <Lucide.ArrowRight className="w-4 h-4" /> },
    { value: 'none', label: 'Zero-G Float', icon: <Lucide.Orbit className="w-4 h-4" /> },
  ];

  return (
    <div className="flex flex-col gap-4 p-4 rounded-2xl border border-[#2f2f2f] bg-[#171717]/90 backdrop-blur-md shadow-xl" id="sandbox-toolbar">
      {/* Simulation Stepper & Play Control */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#2f2f2f] pb-3">
        <div className="flex items-center gap-2">
          <button
            onClick={onTogglePlay}
            id="btn-toggle-play"
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all duration-200 shadow-md ${
              isPlaying
                ? 'bg-amber-500 hover:bg-amber-600 text-slate-950 ring-2 ring-amber-400/40'
                : 'bg-[#10a37f] hover:bg-[#13b188] text-white hover:shadow-[#10a37f]/20'
            }`}
          >
            {isPlaying ? (
              <>
                <Lucide.Pause className="w-4 h-4 fill-current" />
                <span>Pause Sim</span>
              </>
            ) : (
              <>
                <Lucide.Play className="w-4 h-4 fill-current" />
                <span>Start Sim</span>
              </>
            )}
          </button>

          <button
            onClick={onStepFrame}
            id="btn-step-frame"
            disabled={isPlaying}
            title="Step exactly one physics frame"
            className="flex items-center justify-center p-2 rounded-xl border border-[#2f2f2f] bg-[#212121] text-slate-300 hover:bg-slate-800 hover:text-white disabled:opacity-40 disabled:cursor-not-allowed transition-all"
          >
            <Lucide.SquarePlay className="w-5 h-5" />
          </button>
        </div>

        <button
          onClick={onClear}
          id="btn-clear-canvas"
          className="flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold border border-rose-500/30 bg-rose-950/30 text-rose-400 hover:bg-rose-500 hover:text-white transition-all duration-200"
        >
          <Lucide.Trash2 className="w-4 h-4" />
          <span>Clear Board</span>
        </button>
      </div>

      <div className="space-y-4">
        {/* Brush Controller Details */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-widest flex items-center gap-1.5 font-mono">
              <Lucide.Paintbrush className="w-3.5 h-3.5 text-[#10a37f]" />
              Draw Properties
            </span>
            <span className="text-[10px] font-mono text-slate-300 bg-[#212121] px-2 py-0.5 rounded border border-[#2f2f2f]">
              Radius: {brushSize}vxl
            </span>
          </div>
 
          <div className="flex items-center gap-3">
            {/* Slider */}
            <input
              type="range"
              id="brush-size-slider"
              min="1"
              max="8"
              step="1"
              value={brushSize}
              onChange={(e) => onBrushSizeChange(parseInt(e.target.value))}
              className="flex-1 accent-[#10a37f] bg-[#212121] rounded-lg appearance-none h-1.5 cursor-pointer"
            />
 
            {/* Shape toggler */}
            <div className="flex bg-[#212121] border border-[#2f2f2f] p-0.5 rounded-lg shrink-0">
              <button
                onClick={() => onBrushShapeChange('sphere')}
                className={`p-1.5 rounded-md transition-all ${
                  brushShape === 'sphere'
                    ? 'bg-[#10a37f] text-white font-bold'
                    : 'text-slate-404 hover:text-white'
                }`}
                title="Spherical 3D water brush"
              >
                <Lucide.Circle className="w-3.5 h-3.5 fill-current" />
              </button>
              <button
                onClick={() => onBrushShapeChange('cube')}
                className={`p-1.5 rounded-md transition-all ${
                  brushShape === 'cube'
                    ? 'bg-[#10a37f] text-white font-bold'
                    : 'text-slate-404 hover:text-white'
                }`}
                title="Cubic 3D block stamp brush"
              >
                <Lucide.Square className="w-3.5 h-3.5 fill-current" />
              </button>
            </div>
          </div>
        </div>

        {/* Vision/Layer settings */}
        <div className="space-y-3 border-t border-[#2f2f2f] pt-3">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-widest flex items-center gap-1.5 font-mono">
            <Lucide.Eye className="w-3.5 h-3.5 text-[#10a37f]" />
            Simulation Vision
          </span>
          <div className="flex items-center justify-between gap-4">
            <span className="text-xs text-slate-300">
              Show Thermal Energy Map
            </span>
            <button
               onClick={onToggleThermalMode}
              id="btn-thermal-vision-toggle"
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                thermalMode ? 'bg-[#10a37f]' : 'bg-[#212121] border border-[#2f2f2f]'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                  thermalMode ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </div>

        {/* Gravity controller */}
        <div className="space-y-3 border-t border-[#2f2f2f] pt-3">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-widest flex items-center gap-1.5 font-mono">
            <Lucide.Compass className="w-3.5 h-3.5 text-[#10a37f]" />
            Gravity Vectors
          </span>
          <div className="flex flex-wrap gap-1">
            {gravityOptions.map((opt) => {
              const active = gravity === opt.value;
              return (
                <button
                  key={opt.value}
                  onClick={() => onGravityChange(opt.value)}
                  id={`btn-gravity-${opt.value}`}
                  title={opt.label}
                  className={`flex items-center justify-center p-2 rounded-xl border transition-all ${
                    active
                      ? 'bg-[#10a37f]/10 border-[#10a37f]/30 text-[#10a37f] ring-1 ring-[#10a37f]/20'
                      : 'border-[#2f2f2f] bg-[#212121] text-slate-400 hover:border-slate-700 hover:text-slate-200'
                  }`}
                >
                  {opt.icon}
                </button>
              );
            })}
          </div>
        </div>

        {/* Lateral forces / Wind speed */}
        <div className="space-y-3 border-t border-[#2f2f2f] pt-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-widest flex items-center gap-1.5 font-mono">
              <Lucide.Wind className="w-3.5 h-3.5 text-[#10a37f]" />
              Atmospheric Wind
            </span>
            <span className="text-xs font-mono text-slate-300 bg-[#212121] px-1.5 py-0.5 rounded border border-[#2f2f2f]">
              {windSpeed === 0 ? 'Calm' : windSpeed > 0 ? `${windSpeed} →` : `← ${Math.abs(windSpeed)}`}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <Lucide.ChevronLeft className="w-4 h-4 text-slate-500" />
            <input
              type="range"
              id="wind-slider"
              min="-3"
              max="3"
              step="1"
              value={windSpeed}
              onChange={(e) => onWindSpeedChange(parseInt(e.target.value))}
              className="flex-1 accent-[#10a37f] bg-[#212121] rounded-lg appearance-none h-1.5 cursor-pointer"
            />
            <Lucide.ChevronRight className="w-4 h-4 text-slate-500" />
          </div>
        </div>
      </div>
    </div>
  );
};
