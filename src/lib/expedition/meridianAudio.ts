"use client";

import type { MeridianActId } from "@/lib/expedition/meridianStory";

/**
 * Decoupled 100-Day D-Centered Harmonic Leitmotif for *The Meridian Weir*.
 * - Act I (1-20):   D Dorian     (D3, A3, F3, E3)
 * - Act II (21-40): E Aeolian    (E3, B3, G3, F#3)
 * - Act III (41-60): A Suspended (A2, E3, B3)
 * - Act IV (61-80): G Deep       (G2, D3, A3)
 * - Act V (81-99):  D Lydian     (D3, A3, E4, G#4)
 * - Day 99 finale:  Solitary E4
 * - Day 100 climax: D Major 9th + 5-partial cast-bronze sluice-bell strike
 */
class MeridianAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private cleanupNodes: Array<{ stop?: () => void; disconnect?: () => void }> = [];
  private volume = 0.45;
  private playing = false;

  setVolume(vol: number) {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume * 0.2, this.ctx.currentTime, 0.12);
    }
  }

  stop() {
    this.playing = false;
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

  start(actId: MeridianActId, day: number, volume = 0.45) {
    this.stop();
    if (typeof window === "undefined") return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    this.volume = Math.max(0, Math.min(1, volume));
    this.playing = true;

    try {
      const ctx = new AudioCtx();
      this.ctx = ctx;

      const master = ctx.createGain();
      master.gain.value = 0.0001;
      master.gain.linearRampToValueAtTime(this.volume * 0.2, ctx.currentTime + 2.0);
      master.connect(ctx.destination);
      this.masterGain = master;

      const modeConfig: Record<
        MeridianActId,
        { filterFreq: number; lfoHz: number; notes: number[]; noiseLevel: number }
      > = {
        1: { filterFreq: 260, lfoHz: 0.09, notes: [146.83, 220.0, 174.61], noiseLevel: 0.5 }, // D Dorian
        2: { filterFreq: 340, lfoHz: 0.11, notes: [164.81, 246.94, 196.0], noiseLevel: 0.45 }, // E Aeolian
        3: { filterFreq: 520, lfoHz: 0.07, notes: [110.0, 164.81, 246.94], noiseLevel: 0.36 }, // A Sus
        4: { filterFreq: 175, lfoHz: 0.06, notes: [98.0, 146.83, 220.0], noiseLevel: 0.42 }, // G Deep
        5: { filterFreq: 620, lfoHz: 0.08, notes: [146.83, 220.0, 329.63, 415.3], noiseLevel: 0.34 }, // D Lydian
      };

      const cfg =
        day === 99
          ? { filterFreq: 280, lfoHz: 0.05, notes: [329.63], noiseLevel: 0.32 } // Day 99 solitary E4
          : day === 100
          ? { filterFreq: 520, lfoHz: 0.07, notes: [146.83, 220.0, 369.99, 329.63, 587.33], noiseLevel: 0.28 } // D Maj 9
          : modeConfig[actId];

      // Filtered breathing noise bed
      const buf = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
      const data = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < data.length; i++) {
        const w = Math.random() * 2 - 1;
        data[i] = (last + 0.02 * w) / 1.02;
        last = data[i];
        data[i] *= 2.4;
      }

      const noise = ctx.createBufferSource();
      noise.buffer = buf;
      noise.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = cfg.filterFreq;
      filter.Q.value = 0.7;

      const lfo = ctx.createOscillator();
      lfo.type = "sine";
      lfo.frequency.value = cfg.lfoHz;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = cfg.filterFreq * 0.24;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);

      const nGain = ctx.createGain();
      nGain.gain.value = cfg.noiseLevel;

      noise.connect(filter);
      filter.connect(nGain);
      nGain.connect(master);
      noise.start();
      lfo.start();
      this.cleanupNodes.push(noise, filter, lfo, lfoGain, nGain);

      // Quiet harmonic chord pad
      for (const freq of cfg.notes) {
        const osc = ctx.createOscillator();
        osc.type = "sine";
        osc.frequency.value = freq;
        const pGain = ctx.createGain();
        pGain.gain.value = 0.09 / cfg.notes.length;
        osc.connect(pGain);
        pGain.connect(master);
        osc.start();
        this.cleanupNodes.push(osc, pGain);
      }
    } catch {
      // Ignore autoplay blocks until user gesture
    }
  }

  /** 5-partial cast-bronze sluice-bell strike for Lock completions & Day 100 Finale. */
  playSluiceBell(volume = this.volume) {
    if (typeof window === "undefined") return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    try {
      const ctx = new AudioCtx();
      const now = ctx.currentTime;
      const partials = [
        { ratio: 1.0, amp: 0.28, decay: 5.2 },
        { ratio: 2.0, amp: 0.16, decay: 4.1 },
        { ratio: 2.756, amp: 0.1, decay: 3.1 },
        { ratio: 4.07, amp: 0.06, decay: 2.2 },
        { ratio: 5.4, amp: 0.03, decay: 1.5 },
      ];
      const fundamental = 146.83; // D3

      for (const p of partials) {
        const osc = ctx.createOscillator();
        osc.type = "sine";
        osc.frequency.value = fundamental * p.ratio;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(p.amp * Math.max(0.1, volume), now + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, now + p.decay);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + p.decay + 0.05);
      }

      setTimeout(() => {
        void ctx.close().catch(() => {});
      }, 6000);
    } catch {}
  }
}

export const meridianAudio = new MeridianAudioEngine();
