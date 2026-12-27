export type AmbientSoundId = 'rain' | 'brown' | 'night';

export interface AmbientSoundOption {
  id: AmbientSoundId;
  label: string;
}

export const AMBIENT_SOUNDS: AmbientSoundOption[] = [
  { id: 'rain', label: 'مطر هادئ' },
  { id: 'brown', label: 'ضوضاء بنية' },
  { id: 'night', label: 'نسيم ليلي' },
];

/**
 * 100% offline Web Audio API ambient noise synthesizer.
 * Zero external audio files required — ideal for Galaxy Tab S8 Ultra offline sessions.
 */
class AmbientAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private activeNodes: AudioNode[] = [];
  private currentSound: AmbientSoundId | null = null;
  private volume = 0.35;
  private muted = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.volume;
      this.masterGain.connect(this.ctx.destination);
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private createNoiseBuffer(ctx: AudioContext, type: 'pink' | 'brown'): AudioBuffer {
    const sampleRate = ctx.sampleRate;
    const length = sampleRate * 3; // 3-second seamless noise loop
    const buffer = ctx.createBuffer(2, length, sampleRate);

    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      if (type === 'pink') {
        let b0 = 0;
        let b1 = 0;
        let b2 = 0;
        let b3 = 0;
        let b4 = 0;
        let b5 = 0;
        let b6 = 0;
        for (let i = 0; i < length; i++) {
          const white = Math.random() * 2 - 1;
          b0 = 0.99886 * b0 + white * 0.0555179;
          b1 = 0.99332 * b1 + white * 0.0750759;
          b2 = 0.96900 * b2 + white * 0.1538520;
          b3 = 0.86650 * b3 + white * 0.3104856;
          b4 = 0.55000 * b4 + white * 0.5329522;
          b5 = -0.7616 * b5 - white * 0.0168980;
          data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.045;
          b6 = white * 0.115926;
        }
      } else {
        let lastOut = 0.0;
        for (let i = 0; i < length; i++) {
          const white = Math.random() * 2 - 1;
          lastOut = (lastOut + 0.02 * white) / 1.02;
          data[i] = lastOut * 2.2;
        }
      }
    }
    return buffer;
  }

  private clearActiveNodes(): void {
    for (const node of this.activeNodes) {
      try {
        if ('stop' in node && typeof (node as AudioScheduledSourceNode).stop === 'function') {
          (node as AudioScheduledSourceNode).stop();
        }
      } catch {
        // node may already be stopped
      }
      try {
        node.disconnect();
      } catch {
        // ignore disconnect errors
      }
    }
    this.activeNodes = [];
  }

  play(sound: AmbientSoundId, volume?: number): void {
    if (typeof volume === 'number') this.volume = Math.max(0, Math.min(1, volume));
    if (this.currentSound === sound && this.activeNodes.length > 0) {
      this.applyGain();
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    this.clearActiveNodes();
    this.currentSound = sound;

    if (sound === 'rain') {
      const source = ctx.createBufferSource();
      source.buffer = this.createNoiseBuffer(ctx, 'pink');
      source.loop = true;

      const lowpass = ctx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.value = 1850;
      lowpass.Q.value = 0.6;

      const highpass = ctx.createBiquadFilter();
      highpass.type = 'highpass';
      highpass.frequency.value = 280;

      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 0.14;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 280;
      lfo.connect(lfoGain);
      lfoGain.connect(lowpass.frequency);

      const rainGain = ctx.createGain();
      rainGain.gain.value = 0.65;

      source.connect(highpass);
      highpass.connect(lowpass);
      lowpass.connect(rainGain);
      rainGain.connect(this.masterGain);

      source.start();
      lfo.start();
      this.activeNodes.push(source, highpass, lowpass, lfo, lfoGain, rainGain);
    } else if (sound === 'brown') {
      const source = ctx.createBufferSource();
      source.buffer = this.createNoiseBuffer(ctx, 'brown');
      source.loop = true;

      const lowpass = ctx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.value = 340;
      lowpass.Q.value = 0.7;

      const brownGain = ctx.createGain();
      brownGain.gain.value = 0.85;

      source.connect(lowpass);
      lowpass.connect(brownGain);
      brownGain.connect(this.masterGain);

      source.start();
      this.activeNodes.push(source, lowpass, brownGain);
    } else {
      // Calm Night Hum — warm low-pass harmonic drone + whisper-soft pink breeze
      const osc1 = ctx.createOscillator();
      osc1.type = 'sine';
      osc1.frequency.value = 110;

      const osc2 = ctx.createOscillator();
      osc2.type = 'triangle';
      osc2.frequency.value = 165;

      const droneFilter = ctx.createBiquadFilter();
      droneFilter.type = 'lowpass';
      droneFilter.frequency.value = 240;

      const droneGain = ctx.createGain();
      droneGain.gain.value = 0.085;

      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 0.09;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 0.025;
      lfo.connect(lfoGain);
      lfoGain.connect(droneGain.gain);

      const breeze = ctx.createBufferSource();
      breeze.buffer = this.createNoiseBuffer(ctx, 'pink');
      breeze.loop = true;
      const breezeFilter = ctx.createBiquadFilter();
      breezeFilter.type = 'lowpass';
      breezeFilter.frequency.value = 420;
      const breezeGain = ctx.createGain();
      breezeGain.gain.value = 0.22;

      osc1.connect(droneFilter);
      osc2.connect(droneFilter);
      droneFilter.connect(droneGain);
      droneGain.connect(this.masterGain);

      breeze.connect(breezeFilter);
      breezeFilter.connect(breezeGain);
      breezeGain.connect(this.masterGain);

      osc1.start();
      osc2.start();
      lfo.start();
      breeze.start();
      this.activeNodes.push(osc1, osc2, droneFilter, droneGain, lfo, lfoGain, breeze, breezeFilter, breezeGain);
    }

    this.applyGain();
  }

  private applyGain(): void {
    if (!this.ctx || !this.masterGain) return;
    const target = this.muted ? 0 : this.volume;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(target, now, 0.08);
  }

  setVolume(volume: number): void {
    this.volume = Math.max(0, Math.min(1, volume));
    this.muted = this.volume === 0;
    this.applyGain();
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    this.applyGain();
  }

  stop(): void {
    this.clearActiveNodes();
    this.currentSound = null;
  }

  dispose(): void {
    this.clearActiveNodes();
    this.currentSound = null;
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
      this.masterGain = null;
    }
  }
}

export const ambientAudio = new AmbientAudioEngine();
