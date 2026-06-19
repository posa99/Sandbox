/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type ElementType =
  | 'empty'
  | 'stone'
  | 'dirt'
  | 'grass'
  | 'wood'
  | 'leaves'
  | 'sand'
  | 'water'
  | 'lava'
  | 'fire'
  | 'seed'
  | 'acid'
  | 'smoke';

export type BrushShape = 'cube' | 'sphere';

export type GravityDirection = 'down' | 'up' | 'left' | 'right' | 'none';

export type WeatherType = 'calm' | 'rain' | 'autumn-leaves' | 'fireflies' | 'volcanic-spark';

export interface ElementDefinition {
  type: ElementType;
  name: string;
  category: 'Nature Work' | 'Elemental' | 'Active Fluids' | 'Tools';
  color: string;
  description: string;
  flammable: boolean;
  density: number; // Used for buoyancy of liquids
  state: 'solid' | 'powder' | 'liquid' | 'gas' | 'immovable';
}

export interface Voxel {
  type: ElementType;
  color: string;
  life: number; // Life/duration of fires, plant growth stage
  temp: number; // Thermal dynamics
}

export interface SimulationStats {
  width: number;
  height: number;
  depth: number;
  fps: number;
  totalVoxelCount: number;
  activeElementCounts: Record<ElementType, number>;
}

export interface TerrariumPreset {
  id: string;
  name: string;
  description: string;
  previewColor: string;
  iconName: string;
  setup: (w: number, h: number, d: number) => ElementType[][][];
}
