/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ElementType, Voxel, GravityDirection, TerrariumPreset } from '../types';
import { ELEMENTS, getVoxelColor } from './elements';

// Creation helper
export function createVoxel(type: ElementType, tempOverride?: number): Voxel {
  const baseTemp = ELEMENTS[type]?.type ? ELEMENTS[type].color : '#000000';
  return {
    type,
    color: getVoxelColor(type),
    life: type === 'fire' ? 12 + Math.random() * 12
        : type === 'smoke' ? 20 + Math.random() * 25
        : type === 'seed' ? 50 + Math.floor(Math.random() * 30) // Growth timer
        : 100,
    temp: tempOverride !== undefined ? tempOverride : (type === 'lava' ? 800 : type === 'fire' ? 600 : 20),
  };
}

// 3D Grid Constructor
export function createEmptyGrid(w: number, h: number, d: number): Voxel[][][] {
  const grid: Voxel[][][] = [];
  for (let y = 0; y < h; y++) {
    const layer: Voxel[][] = [];
    for (let z = 0; z < d; z++) {
      const row: Voxel[] = [];
      for (let x = 0; x < w; x++) {
        row.push(createVoxel('empty'));
      }
      layer.push(row);
    }
    grid.push(layer);
  }
  return grid;
}

// Check bounds in 3D
export function inRange(x: number, y: number, z: number, w: number, h: number, d: number): boolean {
  return x >= 0 && x < w && y >= 0 && y < h && z >= 0 && z < d;
}

// Swaps two voxels in the 3D grid
function swapVoxels(grid: Voxel[][][], x1: number, y1: number, z1: number, x2: number, y2: number, z2: number) {
  const temp = grid[y1][z1][x1];
  grid[y1][z1][x1] = grid[y2][z2][x2];
  grid[y2][z2][x2] = temp;
}

// Sprout a beautiful 3D plant from seed position
function triggerSproutTree(grid: Voxel[][][], sx: number, sy: number, sz: number, w: number, h: number, d: number) {
  // Grow tree trunk wood straight up!
  const trunkHeight = 6 + Math.floor(Math.random() * 5);
  let currentY = sy;

  // Draw trunk
  for (let i = 0; i < trunkHeight; i++) {
    const nextY = currentY - i;
    if (inRange(sx, nextY, sz, w, h, d)) {
      if (grid[nextY][sz][sx].type === 'empty' || grid[nextY][sz][sx].type === 'seed' || grid[nextY][sz][sx].type === 'dirt') {
        grid[nextY][sz][sx] = createVoxel('wood');
      }
    }
  }

  // Top canopy node
  const leavesRadius = 4;
  const crownY = currentY - trunkHeight + 1;

  for (let dy = -leavesRadius; dy <= leavesRadius; dy++) {
    for (let dz = -leavesRadius; dz <= leavesRadius; dz++) {
      for (let dx = -leavesRadius; dx <= leavesRadius; dx++) {
        const tx = sx + dx;
        const ty = crownY + dy;
        const tz = sz + dz;

        // Spherical foliage structure
        const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (distance <= leavesRadius) {
          if (inRange(tx, ty, tz, w, h, d)) {
            const currentCell = grid[ty][tz][tx];
            if (currentCell.type === 'empty') {
              grid[ty][tz][tx] = createVoxel('leaves');
            }
          }
        }
      }
    }
  }
}

// Physics simulation iteration tick inside 3D grid space
export function run3DSimulationStep(
  grid: Voxel[][][],
  gravity: GravityDirection,
  windSpeed: number, // -2 to +2
  tickCount: number
): Voxel[][][] {
  const h = grid.length;
  if (h === 0) return grid;
  const d = grid[0].length;
  if (d === 0) return grid;
  const w = grid[0][0].length;

  const currentTick = tickCount + 1;

  // Gravity vectors mappings
  let gX = 0, gY = 1, gZ = 0; // Standard Down (y is index height layer, 0 top, h-1 bottom)
  if (gravity === 'up') { gX = 0; gY = -1; gZ = 0; }
  else if (gravity === 'left') { gX = -1; gY = 0; gZ = 0; }
  else if (gravity === 'right') { gX = 1; gY = 0; gZ = 0; }
  else if (gravity === 'none') { gX = 0; gY = 0; gZ = 0; }

  // Scanning sweep directions to prevent directional crawling biases
  const scanLTR = currentTick % 2 === 0;
  const scanFTR = (currentTick >> 1) % 2 === 0;

  // Bottom-up scanning logic corresponding to gravity force
  const yStart = gY >= 0 ? h - 1 : 0;
  const yEnd = gY >= 0 ? -1 : h;
  const yStep = gY >= 0 ? -1 : 1;

  for (let y = yStart; y !== yEnd; y += yStep) {
    for (let zIndex = 0; zIndex < d; zIndex++) {
      const z = scanFTR ? zIndex : d - 1 - zIndex;
      for (let xIndex = 0; xIndex < w; xIndex++) {
        const x = scanLTR ? xIndex : w - 1 - xIndex;

        const cell = grid[y][z][x];

        // Skip processed cells
        if (cell.type === 'empty' || cell.life === -currentTick) {
          continue;
        }

        // Lock to avoid multi-ticking in same frame
        cell.life = -currentTick;

        // Neighbor axes offsets
        const neighbors = [
          { nx: x - 1, ny: y, nz: z },
          { nx: x + 1, ny: y, nz: z },
          { nx: x, ny: y - 1, nz: z },
          { nx: x, ny: y + 1, nz: z },
          { nx: x, ny: y, nz: z - 1 },
          { nx: x, ny: y, nz: z + 1 },
        ];

        // STATE PHYSICS LOGIC

        // 1. DIRT / GRASS LUSH SPREADING
        if (cell.type === 'dirt') {
          // Slowly grows green grass if adjacent to existing moisture or grass
          let nearWater = false;
          let nearGrass = false;

          for (const n of neighbors) {
            if (inRange(n.nx, n.ny, n.nz, w, h, d)) {
              const type = grid[n.ny][n.nz][n.nx].type;
              if (type === 'water') nearWater = true;
              if (type === 'grass') nearGrass = true;
            }
          }

          if (nearWater && Math.random() < 0.1) {
            grid[y][z][x] = createVoxel('grass');
          } else if (nearGrass && Math.random() < 0.008) {
            grid[y][z][x] = createVoxel('grass');
          }
          continue;
        }

        // 2. EXOTIC TREE SEED TRIGGER
        if (cell.type === 'seed') {
          // If watered, trigger amazing canopy branches!
          let sprout = false;
          for (const n of neighbors) {
            if (inRange(n.nx, n.ny, n.nz, w, h, d)) {
              if (grid[n.ny][n.nz][n.nx].type === 'water') {
                sprout = true;
                break;
              }
            }
          }
          if (sprout) {
            triggerSproutTree(grid, x, y, z, w, h, d);
          }
          continue;
        }

        // 3. COMBUSTIBLE ROARING FLAMES
        if (cell.type === 'fire') {
          // Decay flame length
          const randomDecay = Math.random() < 0.15;
          if (randomDecay) {
            if (Math.random() < 0.4) {
              grid[y][z][x] = createVoxel('smoke');
            } else {
              grid[y][z][x] = createVoxel('empty');
            }
            continue;
          }

          // Spread flame fire to combustible materials nearby
          for (const n of neighbors) {
            if (inRange(n.nx, n.ny, n.nz, w, h, d)) {
              const target = grid[n.ny][n.nz][n.nx];
              if (ELEMENTS[target.type]?.flammable) {
                // Ignite wood, leaves, seed, or grass
                grid[n.ny][n.nz][n.nx] = createVoxel('fire');
              } else if (target.type === 'water') {
                // Extinguish fire with pop steam
                grid[y][z][x] = createVoxel('smoke');
                break;
              }
            }
          }

          // Natural rising smoke rising opposite to gravity
          const upY = y - gY;
          const driftX = x + (Math.random() < 0.3 ? (windSpeed > 0 ? 1 : -1) : 0);
          if (inRange(driftX, upY, z, w, h, d)) {
            if (grid[upY][z][driftX].type === 'empty') {
              grid[y][z][x] = createVoxel('empty');
              grid[upY][z][driftX] = createVoxel('fire');
            }
          }
          continue;
        }

        // 4. ATMOSPHERIC STEAM & SMOKE
        if (cell.type === 'smoke') {
          if (Math.random() < 0.12) {
            grid[y][z][x] = createVoxel('empty'); // Evaporate
            continue;
          }

          const upY = y - gY;
          let windX = x;
          if (Math.abs(windSpeed) > 0.05) {
            if (Math.random() < Math.abs(windSpeed) * 0.3) {
              windX += windSpeed > 0 ? 1 : -1;
            }
          } else {
            windX += Math.floor(Math.random() * 3) - 1;
          }
          const driftZ = z + (Math.floor(Math.random() * 3) - 1);

          if (inRange(windX, upY, driftZ, w, h, d)) {
            if (grid[upY][driftZ][windX].type === 'empty') {
              swapVoxels(grid, x, y, z, windX, upY, driftZ);
            }
          }
          continue;
        }

        // 5. POWDER FLUIDS (Sand, Seed) - Sliding diagonal valleys
        if (ELEMENTS[cell.type].state === 'powder') {
          const targetX = x + gX;
          const targetY = y + gY;
          const targetZ = z + gZ;

          if (inRange(targetX, targetY, targetZ, w, h, d)) {
            const nextCell = grid[targetY][targetZ][targetX];

            // Direct fall
            if (nextCell.type === 'empty') {
              swapVoxels(grid, x, y, z, targetX, targetY, targetZ);
              continue;
            }

            // Power slumping diagonally (Check 8 surrounding columns)
            const angles = [
              { dx: 1, dz: 0 }, { dx: -1, dz: 0 }, { dx: 0, dz: 1 }, { dx: 0, dz: -1 },
              { dx: 1, dz: 1 }, { dx: -1, dz: 1 }, { dx: 1, dz: -1 }, { dx: -1, dz: -1 }
            ];

            // Shuffle directions
            angles.sort(() => Math.random() - 0.5);

            let slid = false;
            for (const ang of angles) {
              const sx = targetX + ang.dx;
              const sy = targetY;
              const sz = targetZ + ang.dz;

              if (inRange(sx, sy, sz, w, h, d)) {
                if (grid[sy][sz][sx].type === 'empty') {
                  swapVoxels(grid, x, y, z, sx, sy, sz);
                  slid = true;
                  break;
                }
              }
            }
            if (slid) continue;
          }
        }

        // 6. VOLUMETRIC FLUID FLOW (Water, Lava, Acid)
        if (ELEMENTS[cell.type].state === 'liquid') {
          // Volumetric elements will react chemically on contact with neighboring cells
          let reacted = false;

          for (const n of neighbors) {
            if (inRange(n.nx, n.ny, n.nz, w, h, d)) {
              const other = grid[n.ny][n.nz][n.nx];

              // Water meeting Lava hardens both into Stone!
              if (cell.type === 'water' && other.type === 'lava') {
                grid[y][z][x] = createVoxel('stone');
                grid[n.ny][n.nz][n.nx] = createVoxel('smoke');
                reacted = true;
                break;
              }
              if (cell.type === 'lava' && other.type === 'water') {
                grid[y][z][x] = createVoxel('stone');
                grid[n.ny][n.nz][n.nx] = createVoxel('smoke');
                reacted = true;
                break;
              }

              // Acid corrosion decay
              if (cell.type === 'acid') {
                if (other.type !== 'empty' && other.type !== 'acid' && other.type !== 'stone' && other.type !== 'water') {
                  // Melts vegetation, leaves and dirt!
                  if (Math.random() < 0.2) {
                    grid[n.ny][n.nz][n.nx] = createVoxel('smoke');
                    grid[y][z][x] = createVoxel('empty'); // acid consumer
                    reacted = true;
                    break;
                  }
                }
              }

              // Lava ignites flora
              if (cell.type === 'lava' && ELEMENTS[other.type]?.flammable) {
                grid[n.ny][n.nz][n.nx] = createVoxel('fire');
              }
            }
          }

          if (reacted) continue;

          // Standard flowing steps
          const targetX = x + gX;
          const targetY = y + gY;
          const targetZ = z + gZ;

          // If gravity vector is clear, fall down
          if (inRange(targetX, targetY, targetZ, w, h, d) && grid[targetY][targetZ][targetX].type === 'empty') {
            swapVoxels(grid, x, y, z, targetX, targetY, targetZ);
            continue;
          }

          // Disperse/spread horizontally outwards in 4 direction waves
          const flowDirections = [
            { fx: x + 1, fz: z },
            { fx: x - 1, fz: z },
            { fx: x, fz: z + 1 },
            { fx: x, fz: z - 1 },
          ];

          flowDirections.sort(() => Math.random() - 0.5);

          let flowed = false;
          for (const f of flowDirections) {
            if (inRange(f.fx, y, f.fz, w, h, d)) {
              if (grid[y][f.fz][f.fx].type === 'empty') {
                swapVoxels(grid, x, y, z, f.fx, y, f.fz);
                flowed = true;
                break;
              }
            }
          }
          if (flowed) continue;
        }
      }
    }
  }

  return grid;
}

// -------------------------------------------------------------
// NATURE TERRARIUM 3D PRESETS
// -------------------------------------------------------------
export const TERRARIUM_PRESETS: TerrariumPreset[] = [
  {
    id: 'zen-garden',
    name: 'Mossy Zen Pagoda',
    description: 'A serene mountain cliffside of fertile soil and ancient stones, crowned by a springing river cascade and magical flower seeds.',
    previewColor: '#059669',
    iconName: 'Shrub',
    setup: (w: number, h: number, d: number) => {
      const g = Array(h).fill(null).map(() => Array(d).fill(null).map(() => Array(w).fill('empty')));

      // Draw bottom bedrock base
      for (let y = h - 4; y < h; y++) {
        for (let z = 0; z < d; z++) {
          for (let x = 0; x < w; x++) {
            g[y][z][x] = 'stone';
          }
        }
      }

      // Draw multi-layered terraced mountain slope (nature cliff)
      for (let y = h - 14; y < h - 4; y++) {
        for (let z = 2; z < d - 2; z++) {
          for (let x = 2; x < w - 2; x++) {
            // Mountain steps
            const borderX = Math.abs(x - w / 2);
            const borderZ = Math.abs(z - d / 2);
            if (borderX < 12 - (h - 14 - y) * 0.4 && borderZ < 12 - (h - 14 - y) * 0.4) {
              g[y][z][x] = (y === h - 5) ? 'dirt' : 'stone';
            }
          }
        }
      }

      // Add fertile organic loam pockets and lush grass
      for (let z = 4; z < d - 4; z++) {
        for (let x = 4; x < w - 4; x++) {
          // Top plateau gets grass seeds
          if (g[h - 14][z][x] === 'stone' || g[h - 14][z][x] === 'empty') {
            g[h - 15][z][x] = 'dirt';
            g[h - 16][z][x] = 'grass';
          }
        }
      }

      // Grow beautiful Bonsai/Oak tree trunks
      // Left and right trunk wood columns
      for (let ty = h - 22; ty < h - 16; ty++) {
        g[ty][Math.floor(d * 0.3)][Math.floor(w * 0.35)] = 'wood';
        g[ty][Math.floor(d * 0.7)][Math.floor(w * 0.65)] = 'wood';
      }

      // Add thick canopies of blossom leaves
      const cy1 = h - 22;
      const cx1 = Math.floor(w * 0.35);
      const cz1 = Math.floor(d * 0.3);
      for (let dy = -2; dy <= 2; dy++) {
        for (let dz = -2; dz <= 2; dz++) {
          for (let dx = -2; dx <= 2; dx++) {
            if (Math.sqrt(dx*dx + dy*dy + dz*dz) < 2.5) {
              if (inRange(cx1+dx, cy1+dy, cz1+dz, w, h, d)) {
                g[cy1+dy][cz1+dz][cx1+dx] = 'leaves';
              }
            }
          }
        }
      }

      // Place nature seeds in soil, waiting for water!
      g[h - 17][Math.floor(d * 0.55)][Math.floor(w * 0.55)] = 'seed';
      g[h - 17][Math.floor(d * 0.4)][Math.floor(w * 0.7)] = 'seed';

      // Drop clean waterfalls from above cloud layer
      for (let y = 1; y < 8; y++) {
        for (let x = Math.floor(w * 0.48); x <= Math.floor(w * 0.52); x++) {
          g[y][Math.floor(d * 0.5)][x] = 'water';
        }
      }

      return g;
    }
  },
  {
    id: 'volcanic',
    name: 'Magmatic Terrarium',
    description: 'A deep active volcano reservoir showing boiling molten lava core chambers below a precarious canopy wood bridge.',
    previewColor: '#dc2626',
    iconName: 'Flame',
    setup: (w: number, h: number, d: number) => {
      const g = Array(h).fill(null).map(() => Array(d).fill(null).map(() => Array(w).fill('empty')));

      // Build volcano caldera stone walls
      for (let y = h - 16; y < h; y++) {
        for (let z = 0; z < d; z++) {
          for (let x = 0; x < w; x++) {
            const dx = Math.abs(x - w / 2);
            const dz = Math.abs(z - d / 2);
            const dist = Math.sqrt(dx * dx + dz * dz);

            if (dist > 11) {
              g[y][z][x] = 'stone';
            } else if (y >= h - 10) {
              // Molten boiling red core at bottom
              g[y][z][x] = 'lava';
            }
          }
        }
      }

      // Built high wood bridge walkway over volcanic canyon
      const bridgeY = h - 17;
      for (let x = 3; x < w - 3; x++) {
        g[bridgeY][Math.floor(d * 0.5)][x] = 'wood';
        g[bridgeY][Math.floor(d * 0.5) - 1][x] = 'wood';
      }

      // Mount stone anchors for bridge
      for (let y = h - 22; y <= bridgeY; y++) {
        g[y][Math.floor(d * 0.5)][3] = 'stone';
        g[y][Math.floor(d * 0.5)][w - 4] = 'stone';
      }

      // Sift a sand dune cluster along left boundary
      for (let y = h - 19; y < h - 16; y++) {
        for (let z = 2; z < 7; z++) {
          for (let x = 4; x < 9; x++) {
            g[y][z][x] = 'sand';
          }
        }
      }

      return g;
    }
  },
  {
    id: 'floating-island',
    name: 'Floating Bonsai Island',
    description: 'Magical islands suspended in zero-gravity space carrying moss fields, hanging roots, and waterfall cascades.',
    previewColor: '#38bdf8',
    iconName: 'Compass',
    setup: (w: number, h: number, d: number) => {
      const g = Array(h).fill(null).map(() => Array(d).fill(null).map(() => Array(w).fill('empty')));

      // Create a floating centerpiece stone island in horizontal center (y=16)
      const centerY = Math.floor(h / 2);
      const radius = 9;

      for (let dy = -3; dy <= 2; dy++) {
        for (let dz = -radius; dz <= radius; dz++) {
          for (let dx = -radius; dx <= radius; dx++) {
            const dist = Math.sqrt(dx * dx + dy * dy * 2.8 + dz * dz);
            if (dist <= radius) {
              const tx = Math.floor(w / 2) + dx;
              const ty = centerY + dy;
              const tz = Math.floor(d / 2) + dz;

              if (inRange(tx, ty, tz, w, h, d)) {
                if (dy === 2) {
                  g[ty][tz][tx] = 'dirt'; // moss base
                } else {
                  g[ty][tz][tx] = 'stone';
                }
              }
            }
          }
        }
      }

      // Cap with rich green grass
      for (let z = 0; z < d; z++) {
        for (let x = 0; x < w; x++) {
          const islandY = centerY + 2;
          if (g[islandY][z][x] === 'dirt') {
            g[islandY - 1][z][x] = 'grass';
          }
        }
      }

      // Grow beautiful tall branch tree in the center of island
      const treeX = Math.floor(w / 2);
      const treeZ = Math.floor(d / 2);
      const bottomTreeY = centerY - 9;

      for (let ty = bottomTreeY; ty < centerY - 1; ty++) {
        g[ty][treeZ][treeX] = 'wood';
      }

      // Top canopy
      for (let dy = -2; dy <= 2; dy++) {
        for (let dz = -3; dz <= 3; dz++) {
          for (let dx = -3; dx <= 3; dx++) {
            if (Math.sqrt(dx*dx + dy*dy + dz*dz) < 3.2) {
              const tx = treeX + dx;
              const ty = bottomTreeY + dy;
              const tz = treeZ + dz;
              if (inRange(tx, ty, tz, w, h, d) && g[ty][tz][tx] === 'empty') {
                g[ty][tz][tx] = 'leaves';
              }
            }
          }
        }
      }

      // Add a couple small side satellite islands
      g[centerY + 3][4][4] = 'stone';
      g[centerY + 4][4][4] = 'dirt';
      g[centerY + 4][3][4] = 'stone';

      g[centerY + 3][d - 5][w - 5] = 'stone';
      g[centerY + 4][d - 5][w - 5] = 'dirt';
      g[centerY + 4][d - 5][w - 4] = 'stone';

      // Spawn wet seedling on side island
      g[centerY + 2][d - 5][w - 5] = 'seed';

      return g;
    }
  },
  {
    id: 'empty-box',
    name: 'Empty Sand Basin',
    description: 'An open space surrounded by glass-like stone ready for customized voxel placement and fluid simulations.',
    previewColor: '#475569',
    iconName: 'Grid',
    setup: (w: number, h: number, d: number) => {
      const g = Array(h).fill(null).map(() => Array(d).fill(null).map(() => Array(w).fill('empty')));

      // Draw bottom slab
      for (let z = 0; z < d; z++) {
        for (let x = 0; x < w; x++) {
          g[h - 1][z][x] = 'stone';
          g[h - 2][z][x] = 'stone';
        }
      }

      // Draw thin vertical pillars
      for (let y = 0; y < h; y++) {
        g[y][0][0] = 'stone';
        g[y][0][w - 1] = 'stone';
        g[y][d - 1][0] = 'stone';
        g[y][d - 1][w - 1] = 'stone';
      }

      return g;
    }
  }
];
