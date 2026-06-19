/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { ElementType, Voxel, BrushShape, GravityDirection, TerrariumPreset, WeatherType } from './types';
import { createEmptyGrid, run3DSimulationStep, createVoxel, TERRARIUM_PRESETS } from './utils/physics';
import { ELEMENTS } from './utils/elements';
import { ElementSelector } from './components/ElementSelector';
import { Toolbar } from './components/Toolbar';
import { StatsPanel } from './components/StatsPanel';
import { PresetsPanel } from './components/PresetsPanel';
import { natureSynth } from './utils/audio';
import * as Lucide from 'lucide-react';

// Highly optimized 3D volume dimensions
const GRID_WIDTH = 40;
const GRID_HEIGHT = 32;
const GRID_DEPTH = 40;

export default function App() {
  const [selectedElement, setSelectedElement] = useState<ElementType>('sand');
  const [brushSize, setBrushSize] = useState<number>(3);
  const [brushShape, setBrushShape] = useState<BrushShape>('cube');
  const [gravity, setGravity] = useState<GravityDirection>('down');
  const [windSpeed, setWindSpeed] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [thermalMode, setThermalMode] = useState<boolean>(false);
  const [activePreset, setActivePreset] = useState<string>('zen-garden');
  
  // Interactive control modes
  const [interactionMode, setInteractionMode] = useState<'draw' | 'orbit'>('draw');
  const [activeWeather, setActiveWeather] = useState<WeatherType>('calm');
  const [isAudioMuted, setIsAudioMuted] = useState<boolean>(true);
  const [autoRotate, setAutoRotate] = useState<boolean>(false);

  // Diagnostic states
  const [fps, setFps] = useState<number>(60);
  const [totalParticles, setTotalParticles] = useState<number>(0);
  const [elementCounts, setElementCounts] = useState<Record<ElementType, number>>({} as Record<ElementType, number>);
  const [showGuide, setShowGuide] = useState<boolean>(true);

  // Core references
  const containerRef = useRef<HTMLDivElement | null>(null);
  const gridRef = useRef<Voxel[][][]>(createEmptyGrid(GRID_WIDTH, GRID_HEIGHT, GRID_DEPTH));
  const tickCountRef = useRef<number>(0);

  // Refs to bypass closure limits in the animation loop
  const isPlayingRef = useRef<boolean>(isPlaying);
  const gravityRef = useRef<GravityDirection>(gravity);
  const windSpeedRef = useRef<number>(windSpeed);
  const thermalModeRef = useRef<boolean>(thermalMode);
  const activeWeatherRef = useRef<WeatherType>(activeWeather);
  const autoRotateRef = useRef<boolean>(autoRotate);

  // Sync state values with animation loop refs to avoid stale closures
  useEffect(() => { isPlayingRef.current = isPlaying; }, [isPlaying]);
  useEffect(() => { gravityRef.current = gravity; }, [gravity]);
  useEffect(() => { windSpeedRef.current = windSpeed; }, [windSpeed]);
  useEffect(() => { thermalModeRef.current = thermalMode; }, [thermalMode]);
  useEffect(() => { activeWeatherRef.current = activeWeather; }, [activeWeather]);
  useEffect(() => { autoRotateRef.current = autoRotate; }, [autoRotate]);

  // Three.js References
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const instancedMeshRef = useRef<THREE.InstancedMesh | null>(null);
  const glassRef = useRef<THREE.LineSegments | null>(null);
  const weatherParticlesRef = useRef<THREE.Points | null>(null);

  // Drawing event tracking
  const isPaintingRef = useRef<boolean>(false);
  const raycasterRef = useRef<THREE.Raycaster>(new THREE.Raycaster());
  const mouseRef = useRef<THREE.Vector2>(new THREE.Vector2());

  // Performance loops
  const lastFpsTimeRef = useRef<number>(performance.now());
  const elapsedFramesRef = useRef<number>(0);
  const animationFrameIdRef = useRef<number | null>(null);

  // Initial load
  useEffect(() => {
    loadPreset(TERRARIUM_PRESETS[0]); // Mossy Zen Pagoda
    setupThreeJS();

    const handleResize = () => {
      if (!containerRef.current || !cameraRef.current || !rendererRef.current) return;
      const width = containerRef.current.clientWidth;
      const height = containerRef.current.clientHeight;
      cameraRef.current.aspect = width / height;
      cameraRef.current.updateProjectionMatrix();
      rendererRef.current.setSize(width, height);
    };

    window.addEventListener('resize', handleResize);

    // Quick-refresh layout resize timing to prevent initial container dimension lags
    const resizeTimeout = setTimeout(() => {
      handleResize();
    }, 100);

    return () => {
      window.removeEventListener('resize', handleResize);
      clearTimeout(resizeTimeout);
      if (animationFrameIdRef.current) cancelAnimationFrame(animationFrameIdRef.current);
      if (rendererRef.current) {
        rendererRef.current.dispose();
      }
    };
  }, []);

  // Sync rain sound layer when rain activates
  useEffect(() => {
    natureSynth.setRainActive(activeWeather === 'rain');
  }, [activeWeather]);

  // Load Preset
  const loadPreset = (preset: TerrariumPreset) => {
    setActivePreset(preset.id);
    const blueprint = preset.setup(GRID_WIDTH, GRID_HEIGHT, GRID_DEPTH);
    const newGrid = createEmptyGrid(GRID_WIDTH, GRID_HEIGHT, GRID_DEPTH);

    for (let y = 0; y < GRID_HEIGHT; y++) {
      for (let z = 0; z < GRID_DEPTH; z++) {
        for (let x = 0; x < GRID_WIDTH; x++) {
          const type = blueprint[y][z][x];
          newGrid[y][z][x] = createVoxel(type);
        }
      }
    }

    gridRef.current = newGrid;
    recountVoxels();
  };

  // Recount
  const recountVoxels = () => {
    let active = 0;
    const counts = {} as Record<ElementType, number>;

    Object.keys(ELEMENTS).forEach((key) => {
      counts[key as ElementType] = 0;
    });

    for (let y = 0; y < GRID_HEIGHT; y++) {
      for (let z = 0; z < GRID_DEPTH; z++) {
        for (let x = 0; x < GRID_WIDTH; x++) {
          const type = gridRef.current[y][z][x].type;
          if (counts[type] !== undefined) {
            counts[type]++;
          }
          if (type !== 'empty') {
            active++;
          }
        }
      }
    }

    setTotalParticles(active);
    setElementCounts(counts);
  };

  // Thermal vision colors spectrum
  const getThermalColor = (temp: number, elementColor: string): string => {
    if (thermalModeRef.current) {
      if (temp <= 25) {
        return 'rgb(30, 41, 150)'; // Cold dark blue
      } else if (temp < 100) {
        return 'rgb(56, 189, 248)'; // Cyan
      } else if (temp < 400) {
        return 'rgb(249, 115, 22)'; // Flame Orange
      } else {
        return 'rgb(239, 68, 68)'; // Volcanic Red-Hot
      }
    }
    return elementColor;
  };

  // Setup Three.js WebGL Engine
  const setupThreeJS = () => {
    if (!containerRef.current) return;

    const width = containerRef.current.clientWidth;
    const height = containerRef.current.clientHeight;

    // 1. Create Scene
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x020617); // Slate 950
    sceneRef.current = scene;

    // 2. Camera
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    camera.position.set(30, 26, 58);
    cameraRef.current = camera;

    // 3. Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    rendererRef.current = renderer;

    // Clean old renders from box
    containerRef.current.innerHTML = '';
    containerRef.current.appendChild(renderer.domElement);

    // 4. Lights
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.65);
    scene.add(ambientLight);

    const sunLight = new THREE.DirectionalLight(0xfef08a, 0.85); // Warm yellow sun
    sunLight.position.set(20, 40, 30);
    scene.add(sunLight);

    const coldRimLight = new THREE.DirectionalLight(0x38bdf8, 0.55); // Cool sky reflect blue
    coldRimLight.position.set(-20, -10, -20);
    scene.add(coldRimLight);

    // 5. Construct Voxel Mesh using dynamic fast InstancedMesh
    const totalVoxelSlots = GRID_WIDTH * GRID_HEIGHT * GRID_DEPTH;
    const geometry = new THREE.BoxGeometry(1, 1, 1);
    const material = new THREE.MeshStandardMaterial({
      roughness: 0.15,
      metalness: 0.05,
    });
    const instancedMesh = new THREE.InstancedMesh(geometry, material, totalVoxelSlots);
    scene.add(instancedMesh);
    instancedMeshRef.current = instancedMesh;

    // 6. Styled Glass Terrarium Wireframe Border
    const glassGeo = new THREE.BoxGeometry(GRID_WIDTH + 0.2, GRID_HEIGHT + 0.2, GRID_DEPTH + 0.2);
    const edges = new THREE.EdgesGeometry(glassGeo);
    const lineMat = new THREE.LineBasicMaterial({
      color: 0x10b981, // Emerald green outline
      transparent: true,
      opacity: 0.55,
    });
    const glassWire = new THREE.LineSegments(edges, lineMat);
    scene.add(glassWire);
    glassRef.current = glassWire;

    // Grid Floor Support grid Helper
    const feetGrid = new THREE.GridHelper(GRID_WIDTH, 16, 0x10b981, 0x334155);
    feetGrid.position.y = -GRID_HEIGHT / 2 - 0.1;
    scene.add(feetGrid);

    // 7. Interactive OrbitControls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.maxDistance = 110;
    controls.minDistance = 15;
    controls.target.set(0, 0, 0);
    controlsRef.current = controls;

    // 8. Launch Render Loop
    renderLoop();
  };

  // Weather triggers inside voxel physics
  const triggerWeatherDebris = () => {
    if (activeWeatherRef.current === 'calm') return;
    const grid = gridRef.current;

    // Random deposits relative to wind drift
    if (activeWeatherRef.current === 'rain' && Math.random() < 0.65) {
      const dropCount = 1 + Math.floor(Math.random() * 3);
      for (let i = 0; i < dropCount; i++) {
        const rx = Math.floor(Math.random() * GRID_WIDTH);
        const rz = Math.floor(Math.random() * GRID_DEPTH);
        if (grid[0][rz][rx].type === 'empty') {
          grid[0][rz][rx] = createVoxel('water');
          natureSynth.triggerBlopSound();
        }
      }
    } else if (activeWeatherRef.current === 'autumn-leaves' && Math.random() < 0.15) {
      const rx = Math.floor(Math.random() * GRID_WIDTH);
      const rz = Math.floor(Math.random() * GRID_DEPTH);
      if (grid[0][rz][rx].type === 'empty') {
        grid[0][rz][rx] = createVoxel('leaves');
      }
    } else if (activeWeatherRef.current === 'volcanic-spark' && Math.random() < 0.35) {
      // Small fire embers fall down
      const rx = Math.floor(Math.random() * GRID_WIDTH);
      const rz = Math.floor(Math.random() * GRID_DEPTH);
      if (grid[0][rz][rx].type === 'empty') {
        grid[0][rz][rx] = createVoxel('fire');
      }
    }
  };

  // Raycast interaction logic on grid bounds
  const getVoxelCoordsFromRaycast = (e: MouseEvent | TouchEvent): THREE.Vector3 | null => {
    if (!rendererRef.current || !cameraRef.current) return null;

    let clientX = 0;
    let clientY = 0;

    if (window.TouchEvent && e instanceof TouchEvent) {
      if (e.touches.length === 0) return null;
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else if (e instanceof MouseEvent) {
      clientX = e.clientX;
      clientY = e.clientY;
    }

    const rect = rendererRef.current.domElement.getBoundingClientRect();
    mouseRef.current.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    mouseRef.current.y = -((clientY - rect.top) / rect.height) * 2 + 1;

    raycasterRef.current.setFromCamera(mouseRef.current, cameraRef.current);

    let hitPoint: THREE.Vector3 | null = null;

    // 1. Raycast against existing voxels first
    if (instancedMeshRef.current) {
      const hits = raycasterRef.current.intersectObject(instancedMeshRef.current);
      if (hits.length > 0) {
        const hit = hits[0];
        // Offset slightly along normal to place voxels adjacent to/on the clicked face, or look inside if erasing
        if (selectedElement === 'empty') {
          hitPoint = hit.point.clone().addScaledVector(hit.face!.normal, -0.4);
        } else {
          hitPoint = hit.point.clone().addScaledVector(hit.face!.normal, 0.4);
        }
      }
    }

    // 2. Fallback: Raycast against the glass box outer boundaries
    if (!hitPoint) {
      const box = new THREE.Box3(
        new THREE.Vector3(-GRID_WIDTH / 2, -GRID_HEIGHT / 2, -GRID_DEPTH / 2),
        new THREE.Vector3(GRID_WIDTH / 2, GRID_HEIGHT / 2, GRID_DEPTH / 2)
      );
      const intersectPoint = new THREE.Vector3();
      if (raycasterRef.current.ray.intersectBox(box, intersectPoint)) {
        hitPoint = intersectPoint;
      }
    }

    if (hitPoint) {
      // Map hit point coordinates back to grid indexes
      const gx = Math.floor(hitPoint.x + GRID_WIDTH / 2);
      const gy = Math.floor(GRID_HEIGHT / 2 - hitPoint.y);
      const gz = Math.floor(hitPoint.z + GRID_DEPTH / 2);

      if (gx >= 0 && gx < GRID_WIDTH && gy >= 0 && gy < GRID_HEIGHT && gz >= 0 && gz < GRID_DEPTH) {
        return new THREE.Vector3(gx, gy, gz);
      }
    }

    return null;
  };

  // Perform brush application in 3D (Z-axis is padded by size depth)
  const applyBrush3D = (gx: number, gy: number, gz: number, type: ElementType) => {
    const r = Math.max(1, brushSize);
    const half = Math.floor(r / 2);
    const grid = gridRef.current;

    for (let dy = -half; dy <= half; dy++) {
      for (let dz = -half; dz <= half; dz++) {
         for (let dx = -half; dx <= half; dx++) {
          const px = gx + dx;
          const py = gy + dy;
          const pz = gz + dz;

          if (brushShape === 'sphere') {
            const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);
            if (distance > r / 2) continue;
          }

          if (px >= 0 && px < GRID_WIDTH && py >= 0 && py < GRID_HEIGHT && pz >= 0 && pz < GRID_DEPTH) {
            grid[py][pz][px] = createVoxel(type);
          }
        }
      }
    }
  };

  // Core Render & Physics loop
  const renderLoop = () => {
    // 1. Simulation step
    if (isPlayingRef.current) {
      gridRef.current = run3DSimulationStep(
        gridRef.current,
        gravityRef.current,
        windSpeedRef.current,
        tickCountRef.current
      );
      triggerWeatherDebris();
      tickCountRef.current++;
    }

    // 2. Clear & Update InstancedMesh positions
    const dummyObj = new THREE.Object3D();
    const threeColor = new THREE.Color();
    let meshPointer = 0;

    const grid = gridRef.current;
    for (let y = 0; y < GRID_HEIGHT; y++) {
      for (let z = 0; z < GRID_DEPTH; z++) {
        for (let x = 0; x < GRID_WIDTH; x++) {
          const voxel = grid[y][z][x];

          if (voxel.type !== 'empty') {
            // Position blocks around 3D space center (0,0,0)
            const rx = x - GRID_WIDTH / 2 + 0.5;
            const ry = GRID_HEIGHT / 2 - y - 0.5;
            const rz = z - GRID_DEPTH / 2 + 0.5;

            dummyObj.position.set(rx, ry, rz);
            dummyObj.updateMatrix();

            instancedMeshRef.current?.setMatrixAt(meshPointer, dummyObj.matrix);

            // Apply dynamic coloring
            const targetColorHex = getThermalColor(voxel.temp, voxel.color);
            threeColor.set(targetColorHex);
            instancedMeshRef.current?.setColorAt(meshPointer, threeColor);

            meshPointer++;
          }
        }
      }
    }

    // Tell WebGL instance matrices are updated
    if (instancedMeshRef.current) {
      instancedMeshRef.current.count = meshPointer;
      instancedMeshRef.current.instanceMatrix.needsUpdate = true;
      if (instancedMeshRef.current.instanceColor) {
        instancedMeshRef.current.instanceColor.needsUpdate = true;
      }
    }

    // Orbit speed rotation if user turns on auto-rotation (Voxel museum model showcase!)
    if (autoRotateRef.current && controlsRef.current) {
      controlsRef.current.autoRotate = true;
      controlsRef.current.autoRotateSpeed = 2.4;
    } else if (controlsRef.current) {
      controlsRef.current.autoRotate = false;
    }

    // 3. Render frame
    if (controlsRef.current) controlsRef.current.update();
    if (rendererRef.current && sceneRef.current && cameraRef.current) {
      rendererRef.current.render(sceneRef.current, cameraRef.current);
    }

    // 4. Benchmark FPS Diagnostics (Limited React trigger rate to prevent canvas hiccups)
    elapsedFramesRef.current++;
    const now = performance.now();
    if (now - lastFpsTimeRef.current >= 450) {
      const frames = elapsedFramesRef.current;
      const computedFps = Math.round((frames * 1000) / (now - lastFpsTimeRef.current));
      setFps(Math.min(60, computedFps));

      elapsedFramesRef.current = 0;
      lastFpsTimeRef.current = now;

      // React recount
      recountVoxels();
    }

    animationFrameIdRef.current = requestAnimationFrame(renderLoop);
  };

  // Mute audio Toggle
  const toggleNatureAudio = () => {
    const isMuted = natureSynth.toggleMute();
    setIsAudioMuted(isMuted);
  };

  // Canvas Drawing triggers
  const handleInteractionStart = (e: React.MouseEvent | React.TouchEvent) => {
    if (interactionMode === 'orbit') return;
    isPaintingRef.current = true;

    const coords = getVoxelCoordsFromRaycast(e.nativeEvent);
    if (coords) {
      applyBrush3D(coords.x, coords.y, coords.z, selectedElement);
    }

    if (controlsRef.current) {
      controlsRef.current.enabled = false; // Disable orbit rotate when drawing
    }
  };

  const handleInteractionMove = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isPaintingRef.current || interactionMode === 'orbit') return;

    const coords = getVoxelCoordsFromRaycast(e.nativeEvent);
    if (coords) {
      applyBrush3D(coords.x, coords.y, coords.z, selectedElement);
    }
  };

  const handleInteractionEnd = () => {
    isPaintingRef.current = false;
    if (controlsRef.current) {
      controlsRef.current.enabled = true; // Re-enable camera rotation
    }
  };

  return (
    <div className="min-h-screen bg-[#0d0d0d] text-slate-100 flex flex-col antialiased">
      {/* Subtle modern radial mesh backdrop background */}
      <div className="fixed inset-0 bg-[#0d0d0d] pointer-events-none" />
      <div className="fixed top-0 left-1/3 w-[500px] h-[500px] bg-[#10a37f]/5 rounded-full blur-[120px] pointer-events-none animate-pulse duration-10000" />

      {/* Modern ChatGPT-style Header */}
      <header className="relative z-10 border-b border-[#212121] bg-[#171717]/95 backdrop-blur-md px-6 py-3.5 flex items-center justify-between" id="app-header">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-[#10a37f] shadow-md text-white transition-transform hover:scale-105">
            <Lucide.Leaf className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-sm font-semibold tracking-tight text-slate-100">
                Terrarium 3D
              </h1>
              <span className="text-[9px] uppercase font-bold text-[#10a37f] bg-[#10a37f]/10 border border-[#10a37f]/30 px-2 py-0.5 rounded">
                OpenAI Theme
              </span>
            </div>
            <p className="text-[10px] uppercase font-bold text-slate-500 tracking-wider font-mono">
              3D Voxel cellular automata physics engine
            </p>
          </div>
        </div>

        {/* Sensory Sound Bell Controller */}
        <div className="flex items-center gap-2">
          <button
            onClick={toggleNatureAudio}
            id="btn-resonance-audio"
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-bold transition-all ${
              !isAudioMuted
                ? 'bg-[#10a37f]/10 border-[#10a37f]/30 text-[#10a37f] ring-2 ring-[#10a37f]/10'
                : 'bg-[#212121] border-[#2f2f2f] text-slate-400 hover:text-slate-200'
            }`}
          >
            {isAudioMuted ? (
              <>
                <Lucide.VolumeX className="w-4 h-4" />
                <span className="hidden sm:inline">Nature Sounds</span>
              </>
            ) : (
              <>
                <Lucide.Volume2 className="w-4 h-4 animate-bounce" />
                <span className="hidden sm:inline">Soundscapes Active</span>
                <span className="w-1.5 h-1.5 rounded-full bg-[#10a37f] animate-ping" />
              </>
            )}
          </button>

          <button
            onClick={() => setShowGuide((prev) => !prev)}
            id="btn-toggle-guide"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#2f2f2f] bg-[#212121] text-slate-400 hover:text-white transition"
          >
            <Lucide.HelpCircle className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Atmospheric Tutorial banner */}
      {showGuide && (
        <div className="relative z-10 bg-[#10a37f]/5 border-b border-[#10a37f]/20 p-3 shrink-0 transition-all duration-300">
          <div className="max-w-6xl mx-auto flex items-start gap-4 justify-between">
            <div className="flex gap-2.5">
              <Lucide.Compass className="w-4 h-4 text-[#10a37f] shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <h3 className="text-[10px] font-black text-[#10a37f] uppercase tracking-widest">Interactive controls</h3>
                <p className="text-xs text-slate-300 leading-relaxed max-w-4xl">
                  Toggle <span className="text-[#10a37f] font-semibold">Spray Mode</span> to place elements directly into the 3D grid, then toggle <span className="text-slate-300 font-semibold">CAMERA MODE</span> to rotate, pan, and inspect your miniature bento-box. Unmute the forest bell sounds to complete the serene mood!
                </p>
              </div>
            </div>
            <button
              onClick={() => setShowGuide(false)}
              className="p-1 rounded-md text-slate-500 hover:bg-[#10a37f]/10 hover:text-white transition"
            >
              <Lucide.X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Main Glass Workspace layout */}
      <main className="flex-1 max-w-7xl mx-auto w-full p-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-5 overflow-visible relative z-10" id="sandbox-main-viewport">
        {/* Left column controls (Toolbar) */}
        <div className="order-3 md:order-2 lg:order-1 md:col-span-1 lg:col-span-3 flex flex-col gap-4">
          {/* Main toolbar */}
          <Toolbar
            isPlaying={isPlaying}
            onTogglePlay={() => setIsPlaying((p) => !p)}
            onStepFrame={() => {
              gridRef.current = run3DSimulationStep(
                gridRef.current,
                gravity,
                windSpeed,
                tickCountRef.current
              );
              tickCountRef.current++;
              recountVoxels();
            }}
            onClear={() => {
              const matched = TERRARIUM_PRESETS.find((p) => p.id === activePreset) || TERRARIUM_PRESETS[0];
              loadPreset(matched);
            }}
            brushSize={brushSize}
            onBrushSizeChange={setBrushSize}
            brushShape={brushShape}
            onBrushShapeChange={setBrushShape}
            gravity={gravity}
            onGravityChange={setGravity}
            windSpeed={windSpeed}
            onWindSpeedChange={setWindSpeed}
            thermalMode={thermalMode}
            onToggleThermalMode={() => setThermalMode((t) => !t)}
          />

          {/* Preset panels */}
          <PresetsPanel
            onSelectPreset={loadPreset}
            activePresetId={activePreset}
          />
        </div>

        {/* Center column core 3D Canvas element */}
        <div className="order-1 md:order-1 lg:order-2 md:col-span-2 lg:col-span-6 flex flex-col gap-4">
          {/* The high-comfort diorama canvas panel wrapper */}
          <div className="w-full relative flex flex-col bg-[#171717] border border-[#2f2f2f] rounded-3xl overflow-hidden shadow-2xl aspect-square md:aspect-[1.3] select-none">
            
            {/* Direct WebGL Render container with events */}
            <div
              ref={containerRef}
              onMouseDown={handleInteractionStart}
              onMouseMove={handleInteractionMove}
              onMouseUp={handleInteractionEnd}
              onMouseLeave={handleInteractionEnd}
              onTouchStart={handleInteractionStart}
              onTouchMove={handleInteractionMove}
              onTouchEnd={handleInteractionEnd}
              className="w-full flex-1 block bg-[#0d0d0d] overflow-hidden relative cursor-crosshair"
            />

            {/* Quick action controls overlay positioned on top/front of glass cage */}
            <div className="absolute inset-x-4 top-4 flex justify-between items-center pointer-events-none select-none">
              
              {/* Camera view toggles */}
              <div className="flex items-center gap-1.5 p-1 rounded-xl bg-[#0d0d0d]/90 backdrop-blur-md border border-[#2f2f2f] pointer-events-auto">
                <button
                   onClick={() => setInteractionMode('draw')}
                  id="btn-mode-draw"
                  title="Spray nature elements"
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                     interactionMode === 'draw'
                      ? 'bg-[#10a37f] text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Lucide.Paintbrush className="w-3.5 h-3.5" />
                  <span>Spray Mode</span>
                </button>
                <button
                  onClick={() => setInteractionMode('orbit')}
                  id="btn-mode-orbit"
                  title="Rotate view inspector camera"
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                     interactionMode === 'orbit'
                      ? 'bg-[#212121] text-white border border-[#2f2f2f]'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Lucide.RefreshCw className="w-3.5 h-3.5" />
                  <span>Camera Orbit</span>
                </button>
              </div>

              {/* Weather selector */}
              <div className="flex items-center gap-1.5 p-1 rounded-xl bg-[#0d0d0d]/90 backdrop-blur-md border border-[#2f2f2f] pointer-events-auto">
                <span className="text-[9px] font-bold text-slate-500 uppercase px-1.5 font-mono">Weather:</span>
                <select
                  value={activeWeather}
                  onChange={(e) => setActiveWeather(e.target.value as WeatherType)}
                  id="weather-dropdown"
                  className="bg-transparent text-xs font-bold text-[#10a37f] outline-none border-none py-1 px-2 rounded cursor-pointer"
                >
                  <option value="calm">☼ Sunny Calm</option>
                  <option value="rain">☂ Spring Rain</option>
                  <option value="autumn-leaves">🍂 Falling Leaves</option>
                  <option value="volcanic-spark">🌋 Ash Spark</option>
                </select>
              </div>
            </div>

            {/* Bottom floating settings */}
            <div className="absolute inset-x-4 bottom-4 flex justify-between items-center pointer-events-none select-none">
              <div className="flex gap-1 bg-[#0d0d0d]/90 border border-[#2f2f2f] p-1 rounded-xl pointer-events-auto">
                <button
                  onClick={() => setAutoRotate(!autoRotate)}
                  id="btn-auto-rotate"
                  className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-[10px] font-bold ${
                    autoRotate ? 'bg-[#10a37f]/20 border border-[#10a37f]/40 text-[#10a37f]' : 'text-slate-400'
                  }`}
                >
                  <Lucide.RotateCw className={`w-3 h-3 ${autoRotate ? 'animate-spin' : ''}`} />
                  <span>Auto-Spin</span>
                </button>
              </div>

              {/* Angle guide tag */}
              <div className="px-2.5 py-1 text-[9px] font-bold bg-[#0d0d0d]/95 border border-[#2f2f2f] rounded-xl text-slate-400 font-mono tracking-wider flex items-center gap-1">
                <span className="w-1.5 h-1.5 bg-[#10a37f] rounded-full animate-ping" />
                <span>GLASS BIOSHERE V1.5</span>
              </div>
            </div>
          </div>

          {/* Quick tips */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-2.5 rounded-xl bg-[#171717]/80 border border-[#2f2f2f] flex gap-2 items-center text-[11px] text-slate-400">
              <div className="p-1 rounded-lg bg-[#10a37f]/10 text-[#10a37f] shrink-0">
                <Lucide.Sparkles className="w-3.5 h-3.5" />
              </div>
              <p className="leading-snug">
                Sprinkle <span className="font-bold text-lime-400">Seeds</span> into soil and spray with water to watch magnificent 3D branching oak bonsai trees sprout!
              </p>
            </div>
            <div className="p-2.5 rounded-xl bg-[#171717]/80 border border-[#2f2f2f] flex gap-2 items-center text-[11px] text-slate-400">
              <div className="p-1 rounded-lg bg-orange-950/50 text-orange-400 shrink-0">
                <Lucide.Flame className="w-3.5 h-3.5" />
              </div>
              <p className="leading-snug">
                Pour hot <span className="font-bold text-red-500">Lava</span> on wood structures or grass foliage fields to trigger instant roaring wildfires.
              </p>
            </div>
            <div className="p-2.5 rounded-xl bg-[#171717]/80 border border-[#2f2f2f] flex gap-2 items-center text-[11px] text-slate-400">
              <div className="p-1 rounded-lg bg-fuchsia-950/50 text-fuchsia-400 shrink-0">
                <Lucide.ShieldAlert className="w-3.5 h-3.5" />
              </div>
              <p className="leading-snug">
                Inject <span className="font-bold text-fuchsia-400">Acid</span> slime to dissolve organic leaves, trees, and earth soils into smoky voids.
              </p>
            </div>
          </div>
        </div>

        {/* Right column (Material Palettes and Sensors) */}
        <div className="order-2 md:order-3 lg:order-3 md:col-span-1 lg:col-span-3 flex flex-col gap-4">
          <ElementSelector
            selectedElement={selectedElement}
            onSelectElement={setSelectedElement}
          />

          <StatsPanel
            fps={fps}
            totalParticles={totalParticles}
            elementCounts={elementCounts}
            gridWidth={GRID_WIDTH}
            gridHeight={GRID_HEIGHT}
            gridDepth={GRID_DEPTH}
          />
        </div>
      </main>

      {/* Footer */}
      <footer className="mt-auto border-t border-[#212121] bg-[#171717]/50 py-3.5 px-6 text-center text-[10px] text-slate-500 font-mono">
        Nature Terrarium Simulator • ChatGPT Dark Aesthetic • Beautiful 3D cellular automata bento-boxes simulated locally with Three.js.
      </footer>
    </div>
  );
}
