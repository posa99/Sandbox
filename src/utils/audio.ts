/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

class NatureSynthesizer {
  private ctx: AudioContext | null = null;
  private windNode: AudioWorkletNode | ScriptProcessorNode | null = null;
  private rainNode: AudioWorkletNode | ScriptProcessorNode | null = null;
  private isMuted = true;
  private bellTimer: number | null = null;

  // Audio Node gains
  private windGain: GainNode | null = null;
  private rainGain: GainNode | null = null;
  private sparkGain: GainNode | null = null;
  private masterGain: GainNode | null = null;

  constructor() {
    // Initializer deferred until interaction to avoid browser permissions warnings
  }

  public init() {
    if (this.ctx) return;

    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      this.ctx = new AudioCtx();

      // Master setup
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(0, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);

      // Create distinct channels for nature sounds
      this.windGain = this.ctx.createGain();
      this.windGain.gain.setValueAtTime(0.08, this.ctx.currentTime);
      this.windGain.connect(this.masterGain);

      this.rainGain = this.ctx.createGain();
      this.rainGain.gain.setValueAtTime(0, this.ctx.currentTime);
      this.rainGain.connect(this.masterGain);

      this.sparkGain = this.ctx.createGain();
      this.sparkGain.gain.setValueAtTime(0.05, this.ctx.currentTime);
      this.sparkGain.connect(this.masterGain);

      // Start Synthesizing Pink Noise for nature breeze/rain wind
      this.createNoiseGenerators();

      // Start organic zen bells loop (gentle bell hum)
      this.startBellScholars();
    } catch (e) {
      console.warn('Web Audio API not supported on this platform.', e);
    }
  }

  // Generate pink-noise synthetically
  private createNoiseGenerators() {
    if (!this.ctx || !this.windGain || !this.rainGain) return;

    // Use ScriptProcessorNode as simple/universal backup fallback
    const bufferSize = 4096;
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;

    const noiseProcessor = this.ctx.createScriptProcessor(bufferSize, 0, 1);
    noiseProcessor.onaudioprocess = (e) => {
      const output = e.outputBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        // Pink noise filtering approximation coefficients
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        const pink = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362;
        b6 = white * 0.115926;
        output[i] = pink * 0.11; // Normalize
      }
    };

    // Filter wind (Lowpass moving band filter for swaying branches breeze)
    const windFilter = this.ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.Q.setValueAtTime(2.0, this.ctx.currentTime);
    windFilter.frequency.setValueAtTime(320, this.ctx.currentTime);

    noiseProcessor.connect(windFilter);
    windFilter.connect(this.windGain);

    // Dynamic automation: wind sweeps frequency periodically
    const swayLoop = () => {
      if (!this.ctx || this.isMuted) return;
      const t = this.ctx.currentTime;
      const targetFrequency = 240 + Math.random() * 380;
      const speed = 2 + Math.random() * 3;
      windFilter.frequency.exponentialRampToValueAtTime(targetFrequency, t + speed);
      setTimeout(swayLoop, speed * 1000);
    };
    swayLoop();

    // Rain sound filters
    const rainFilter = this.ctx.createBiquadFilter();
    rainFilter.type = 'highpass';
    rainFilter.frequency.setValueAtTime(1400, this.ctx.currentTime);

    const rainProcessor = this.ctx.createScriptProcessor(bufferSize, 0, 1);
    rainProcessor.onaudioprocess = (e) => {
      const output = e.outputBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        // High crisp static sparks for rain drop collisions
        const raw = Math.random() * 2 - 1;
        output[i] = Math.pow(Math.abs(raw), 15) * Math.sign(raw) * 0.85;
      }
    };

    rainProcessor.connect(rainFilter);
    rainFilter.connect(this.rainGain);
  }

  // Periodic meditative zen bells singing bowls
  private startBellScholars() {
    const playBell = () => {
      if (!this.ctx || this.isMuted || !this.masterGain) {
        this.bellTimer = window.setTimeout(playBell, 9000 + Math.random() * 8000);
        return;
      }

      const octaves = [220, 261.63, 329.63, 392.00, 440, 523.25]; // Pentatonic zen frequencies
      const freq = octaves[Math.floor(Math.random() * octaves.length)];

      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const oscGain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);

      // Bell chime attack-decay curves
      oscGain.gain.setValueAtTime(0, t);
      oscGain.gain.linearRampToValueAtTime(0.065, t + 0.12);
      oscGain.gain.exponentialRampToValueAtTime(0.00001, t + 6.0);

      osc.connect(oscGain);
      oscGain.connect(this.masterGain);

      osc.start(t);
      osc.stop(t + 6.1);

      this.bellTimer = window.setTimeout(playBell, 10000 + Math.random() * 10000);
    };

    playBell();
  }

  // Toggle master volume audio state
  public toggleMute(): boolean {
    this.init();
    if (!this.ctx || !this.masterGain) return true;

    if (this.isMuted) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
      // Fade in nature sounds smoothly
      this.masterGain.gain.linearRampToValueAtTime(0.65, this.ctx.currentTime + 1.2);
      this.isMuted = false;
    } else {
      // Fade out nature sounds smoothly
      this.masterGain.gain.linearRampToValueAtTime(0, this.ctx.currentTime + 0.4);
      this.isMuted = true;
    }

    return this.isMuted;
  }

  // Adjust rain sound layer volume based on whether weather rain is active
  public setRainActive(active: boolean) {
    if (!this.ctx || !this.rainGain) return;
    const t = this.ctx.currentTime;
    const targetGain = active ? 0.32 : 0;
    this.rainGain.gain.linearRampToValueAtTime(targetGain, t + 1.5);
  }

  // High explosive detonation sound FX
  public triggerDetonationSound() {
    if (!this.ctx || this.isMuted || !this.masterGain) return;

    const t = this.ctx.currentTime;

    // Deep heavy explosion rumble noise
    const osc = this.ctx.createOscillator();
    const oscGain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(110, t);
    osc.frequency.exponentialRampToValueAtTime(20, t + 0.8);

    // Filter rumble
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(140, t);

    oscGain.gain.setValueAtTime(0.5, t);
    oscGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);

    osc.connect(filter);
    filter.connect(oscGain);
    oscGain.connect(this.masterGain);

    osc.start(t);
    osc.stop(t + 1.0);
  }

  // Small droplet sparkling sound FX
  public triggerBlopSound() {
    if (!this.ctx || this.isMuted || !this.masterGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(900 + Math.random() * 400, t);
    osc.frequency.exponentialRampToValueAtTime(300, t + 0.08);

    gain.gain.setValueAtTime(0.05, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.1);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.11);
  }
}

export const natureSynth = new NatureSynthesizer();
