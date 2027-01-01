"use client";

import type { JourneyThemeId } from "@/lib/timer/journeys";

/**
 * Dual-mode Journey audio player:
 * 1. Attempts to play a real looping track at `/audio/<theme>.mp3` if present.
 * 2. Seamlessly falls back to a lightweight procedural Web Audio soundscape
 *    tuned to the selected Journey theme (zero asset size, works 100% offline).
 */
class JourneyAudioPlayer {
  private audioEl: HTMLAudioElement | null = null;
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private cleanupNodes: Array<{ stop?: () => void; disconnect?: () => void }> = [];
  private activeTheme: JourneyThemeId | null = null;
  private volume = 0.5;
  private isPlaying = false;

  setVolume(vol: number) {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.audioEl) {
      this.audioEl.volume = this.volume;
    }
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume * 0.22, this.ctx.currentTime, 0.08);
    }
  }

  stop() {
    this.isPlaying = false;
    this.activeTheme = null;
    if (this.audioEl) {
      try {
        this.audioEl.pause();
        this.audioEl.currentTime = 0;
      } catch {}
      this.audioEl = null;
    }
    for (const node of this.cleanupNodes) {
      try {
        node.stop?.();
      } catch {}
      try {
        node.disconnect?.();
      } catch {}
    }
    this.cleanupNodes = [];
    if (this.ctx) {
      try {
        void this.ctx.close();
      } catch {}
      this.ctx = null;
      this.masterGain = null;
    }
  }

  async play(theme: JourneyThemeId, trackUrl: string, volume = 0.5) {
    this.stop();
    this.activeTheme = theme;
    this.volume = Math.max(0, Math.min(1, volume));
    this.isPlaying = true;

    if (typeof window === "undefined") return;

    // 1. Try real looping .mp3 track if the user dropped one into public/audio/
    try {
      const res = await fetch(trackUrl, { method: "HEAD" });
      if (this.activeTheme !== theme || !this.isPlaying) return;
      if (res.ok) {
        const el = new Audio(trackUrl);
        el.loop = true;
        el.volume = this.volume;
        this.audioEl = el;
        await el.play();
        return;
      }
    } catch {
      // No external mp3 file present — fall through to procedural soundscape
    }

    if (this.activeTheme !== theme || !this.isPlaying) return;

    // 2. Zero-byte procedural Web Audio soundscape tuned per theme
    this.startProcedural(theme);
  }

  private startProcedural(theme: JourneyThemeId) {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    try {
      const ctx = new AudioCtx();
      this.ctx = ctx;

      const master = ctx.createGain();
      master.gain.value = 0.0001;
      master.gain.linearRampToValueAtTime(this.volume * 0.22, ctx.currentTime + 1.2);
      master.connect(ctx.destination);
      this.masterGain = master;

      // Soft filtered noise bed (wind / water / rain / rail hum)
      const bufferSize = ctx.sampleRate * 3;
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        output[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = output[i];
        output[i] *= 2.5;
      }

      const noise = ctx.createBufferSource();
      noise.buffer = noiseBuffer;
      noise.loop = true;

      const filter = ctx.createBiquadFilter();
      const filterConfig: Record<JourneyThemeId, { type: BiquadFilterType; freq: number; q: number; pad: number[] }> = {
        alpine: { type: "bandpass", freq: 340, q: 0.7, pad: [146.83, 220.0] }, // D3 + A3 cool ridge wind
        "highland-valley": { type: "lowpass", freq: 310, q: 0.6, pad: [130.81, 196.0] }, // C3 + G3 serene valley breeze
        "deep-sea": { type: "lowpass", freq: 210, q: 1.2, pad: [98.0, 146.83] }, // G2 + D3 muffled depth
        orbital: { type: "lowpass", freq: 180, q: 0.5, pad: [130.81, 196.0, 246.94] }, // C3 + G3 + B3 celestial
        desert: { type: "bandpass", freq: 420, q: 0.6, pad: [110.0, 164.81] }, // A2 + E3 warm dusk breeze
        "night-train": { type: "lowpass", freq: 290, q: 0.9, pad: [123.47, 185.0] }, // B2 + F#3 soft rail hum
      };

      const cfg = filterConfig[theme];
      filter.type = cfg.type;
      filter.frequency.value = cfg.freq;
      filter.Q.value = cfg.q;

      const noiseGain = ctx.createGain();
      noiseGain.gain.value = 0.55;

      noise.connect(filter);
      filter.connect(noiseGain);
      noiseGain.connect(master);
      noise.start();

      // Gentle breathing LFO so wind/water/atmosphere swells naturally instead of droning flat
      const lfo = ctx.createOscillator();
      lfo.type = "sine";
      lfo.frequency.value = theme === "deep-sea" ? 0.08 : 0.11;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = cfg.freq * 0.28;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);
      lfo.start();

      this.cleanupNodes.push(noise, filter, noiseGain, lfo, lfoGain);

      // Gentle slow harmonic chord pad
      for (const freq of cfg.pad) {
        const osc = ctx.createOscillator();
        osc.type = "sine";
        osc.frequency.value = freq;

        const padGain = ctx.createGain();
        padGain.gain.value = 0.08 / cfg.pad.length;

        osc.connect(padGain);
        padGain.connect(master);
        osc.start();
        this.cleanupNodes.push(osc, padGain);
      }
    } catch {
      // Gracefully ignore autoplay restrictions until next user gesture
    }
  }
}

export const journeyAudio = new JourneyAudioPlayer();
