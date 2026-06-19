/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ElementType, ElementDefinition } from '../types';

export const ELEMENTS: Record<ElementType, ElementDefinition> = {
  empty: {
    type: 'empty',
    name: 'Clear Breeze (Air)',
    category: 'Tools',
    color: '#0f172a',
    description: 'Empty space allowing sunlight and elements to circulate freely.',
    flammable: false,
    density: 0,
    state: 'solid',
  },
  stone: {
    type: 'stone',
    name: 'Ancient Stone',
    category: 'Nature Work',
    color: '#64748b',
    description: 'Immovable rock formations. Heavy, impervious, and conducts minor heat.',
    flammable: false,
    density: 500,
    state: 'immovable',
  },
  dirt: {
    type: 'dirt',
    name: 'Nutrient Soil',
    category: 'Nature Work',
    color: '#5a3825',
    description: 'Earth foundation. Turns into lush, flowering moss/grass when watered.',
    flammable: false,
    density: 120,
    state: 'solid',
  },
  grass: {
    type: 'grass',
    name: 'Lush Grass & Moss',
    category: 'Nature Work',
    color: '#22c55e',
    description: 'Living green vegetation. Spreads across damp soil, feeds off sunlight, and is combustible.',
    flammable: true,
    density: 100,
    state: 'solid',
  },
  wood: {
    type: 'wood',
    name: 'Forest Timber (Wood)',
    category: 'Nature Work',
    color: '#78350f',
    description: 'Sturdy cellulose tree wood. Acts as structural trunk and burns slowly.',
    flammable: true,
    density: 90,
    state: 'solid',
  },
  leaves: {
    type: 'leaves',
    name: 'Blossom Leaves',
    category: 'Nature Work',
    color: '#15803d',
    description: 'Canopy leaves. Phototrophic, feeds off moisture, and explodes into vibrant colors.',
    flammable: true,
    density: 20,
    state: 'solid',
  },
  sand: {
    type: 'sand',
    name: 'Riverbed Sand',
    category: 'Elemental',
    color: '#d97706',
    description: 'Loose granular sand. Slumps downward in natural mounds and dunes.',
    flammable: false,
    density: 80,
    state: 'powder',
  },
  water: {
    type: 'water',
    name: 'Mountain Spring (Water)',
    category: 'Active Fluids',
    color: '#0284c7',
    description: 'Sparkling fluid. Erases flames, flows into pools, and hydrates wild flora seeds.',
    flammable: false,
    density: 40,
    state: 'liquid',
  },
  lava: {
    type: 'lava',
    name: 'Volcanic Magma/Lava',
    category: 'Active Fluids',
    color: '#ef4444',
    description: 'Extremely hot molten flow. Ignites plants, evaporates spring water, and hardens into stone.',
    flammable: false,
    density: 140,
    state: 'liquid',
  },
  fire: {
    type: 'fire',
    name: 'Roaring Flame',
    category: 'Elemental',
    color: '#f97316',
    description: 'Violent thermal combustion. Spreads rapidly across woods and sways in the wind.',
    flammable: false,
    density: -10,
    state: 'gas',
  },
  seed: {
    type: 'seed',
    name: 'Sprouting Wild Seed',
    category: 'Nature Work',
    color: '#a3e635',
    description: 'Magical forest trigger seed. Grows into beautiful 3D branching oak trees when watered!',
    flammable: true,
    density: 50,
    state: 'powder',
  },
  acid: {
    type: 'acid',
    name: 'Corrosive Acid',
    category: 'Active Fluids',
    color: '#d946ef',
    description: 'Toxic neon purple slime. Disintegrates foliage, trees, and melts soil into dark mists.',
    flammable: false,
    density: 45,
    state: 'liquid',
  },
  smoke: {
    type: 'smoke',
    name: 'Forest Mist & Smoke',
    category: 'Elemental',
    color: '#94a3b8',
    description: 'Atmospheric vapors. Rises from hot flames and dissipates gracefully in the sky.',
    flammable: false,
    density: -5,
    state: 'gas',
  },
};

// Returns a beautiful, rich shade variation of each element for lush voxel details
export function getVoxelColor(type: ElementType): string {
  const base = ELEMENTS[type]?.color || '#000000';
  if (type === 'empty') return base;

  let hex = base.replace('#', '');
  if (hex.length === 3) {
    hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
  }
  const r = parseInt(hex.substring(0, 2), 16);
  const g = parseInt(hex.substring(2, 4), 16);
  const b = parseInt(hex.substring(4, 6), 16);

  let vR = 0, vG = 0, vB = 0;

  switch (type) {
    case 'grass':
      // Vibrant field moss variations: deep dark forest greens to bright young spring mosses
      vG = (Math.random() - 0.4) * 45;
      vR = (Math.random() - 0.55) * 20;
      vB = (Math.random() - 0.6) * 15;
      break;
    case 'leaves':
      // Beautiful Japanese Maple/Sakura tree cherry hues and forest greens
      if (Math.random() < 0.25) {
        // Red maple / cherry blossom leaf variation
        return 'rgb(244, 114, 182)'; // Pink-blossom
      } else if (Math.random() < 0.45) {
        return 'rgb(219, 39, 119)'; // Magenta-rose
      }
      vG = (Math.random() - 0.3) * 35;
      vR = (Math.random() - 0.5) * 15;
      vB = (Math.random() - 0.5) * 15;
      break;
    case 'dirt':
      // Rich humus layers
      vR = (Math.random() - 0.5) * 20;
      vG = (Math.random() - 0.5) * 15;
      vB = (Math.random() - 0.5) * 10;
      break;
    case 'stone':
      // Stratified mineral layers
      const stoneVar = (Math.random() - 0.5) * 35;
      vR = stoneVar;
      vG = stoneVar;
      vB = stoneVar;
      break;
    case 'sand':
      // Sandy sparkles
      vR = (Math.random() - 0.5) * 25;
      vG = (Math.random() - 0.5) * 25;
      vB = (Math.random() - 0.5) * 15;
      break;
    case 'water':
      // Flowing mountain spring colors
      vB = Math.random() * 255 < 120 ? 10 : 35;
      vB = (Math.random() - 0.4) * 35;
      vG = (Math.random() - 0.5) * 20;
      break;
    case 'lava':
      // Molten core flares
      vR = Math.random() * 40;
      vG = -(Math.random() * 50);
      vB = -100;
      break;
    case 'fire':
      // Sparks
      vR = Math.random() * 60;
      vG = Math.random() * 30 - 15;
      vB = -80;
      break;
    case 'wood':
      vR = (Math.random() - 0.5) * 15;
      vG = (Math.random() - 0.5) * 10;
      vB = (Math.random() - 0.5) * 5;
      break;
    case 'smoke':
      const smokeVar = (Math.random() - 0.5) * 20;
      vR = smokeVar;
      vG = smokeVar;
      vB = smokeVar;
      break;
    case 'seed':
      vR = (Math.random() - 0.5) * 10;
      vG = (Math.random() - 0.2) * 20;
      vB = (Math.random() - 0.5) * 10;
      break;
    case 'acid':
      vG = -(Math.random() * 10);
      vR = Math.random() * 40;
      vB = Math.random() * 40;
      break;
  }

  const finalR = Math.min(255, Math.max(0, Math.floor(r + vR)));
  const finalG = Math.min(255, Math.max(0, Math.floor(g + vG)));
  const finalB = Math.min(255, Math.max(0, Math.floor(b + vB)));

  return `rgb(${finalR}, ${finalG}, ${finalB})`;
}
