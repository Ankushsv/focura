/**
 * Web Audio engine for the Focus Timer.
 * Everything is synthesized — no audio assets needed.
 */
class SoundEngine {
  private ctx: AudioContext | null = null;
  private ambient: { osc: OscillatorNode; gain: GainNode } | null = null;
  private masterVolume: number = 0.7;

  setAmbientVolume(vol: number) {
    this.masterVolume = Math.max(0, Math.min(1, vol));
    if (this.ambient && this.ctx) {
      const targetGain = 0.15 * this.masterVolume;
      this.ambient.gain.gain.setTargetAtTime(targetGain, this.ctx.currentTime, 0.1);
    }
  }

  getAmbientVolume(): number {
    return this.masterVolume;
  }

  private ensure(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!this.ctx) {
      const AC =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === "suspended") void this.ctx.resume();
    return this.ctx;
  }

  private note(freq: number, at: number, dur = 0.35, vol = 0.12) {
    const ctx = this.ensure();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = freq;
    const effectiveVol = vol * this.masterVolume;
    gain.gain.setValueAtTime(0, ctx.currentTime + at);
    gain.gain.linearRampToValueAtTime(effectiveVol, ctx.currentTime + at + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + at + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(ctx.currentTime + at);
    osc.stop(ctx.currentTime + at + dur + 0.05);
  }

  /** 3-note chime on phase transitions. */
  chime() {
    [523.25, 659.25, 783.99].forEach((f, i) => this.note(f, i * 0.12));
  }

  /** Ascending fanfare on session completion. */
  fanfare() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.note(f, i * 0.15, 0.5, 0.14));
  }

  /** Gentle 2-note meditation bowl chime for the 50% halfway mark. */
  halfwayChime() {
    this.note(528, 0, 0.6, 0.1);
    this.note(660, 0.18, 0.7, 0.08);
  }

  /** Soft 432Hz ambient pulse for the 5-minute landing horizon. */
  landingHorizonPulse() {
    this.note(432, 0, 0.8, 0.08);
  }

  /** Urgent pulsing alert for 30s remaining in Challenge Mode pause countdown. */
  urgentWarning() {
    this.note(880, 0, 0.1, 0.18);
    this.note(740, 0.12, 0.15, 0.2);
  }

  /** Minor descending collapse sting when Challenge Mode progress is wiped. */
  collapseSting() {
    [440, 415.3, 370, 311.1].forEach((f, i) => this.note(f, i * 0.14, 0.45, 0.22));
  }

  startAmbient(freq: number) {
    const ctx = this.ensure();
    if (!ctx || this.ambient) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.value = freq;
    gain.gain.value = 0;
    const targetGain = 0.15 * this.masterVolume;
    gain.gain.linearRampToValueAtTime(targetGain, ctx.currentTime + 2);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    this.ambient = { osc, gain };
  }

  setAmbient(freq: number) {
    if (!this.ambient || !this.ctx) return;
    this.ambient.osc.frequency.linearRampToValueAtTime(freq, this.ctx.currentTime + 1.5);
  }

  stopAmbient() {
    if (!this.ambient || !this.ctx) return;
    const a = this.ambient;
    a.gain.gain.linearRampToValueAtTime(0, this.ctx.currentTime + 0.6);
    setTimeout(() => {
      try {
        a.osc.stop();
      } catch {
        /* already stopped */
      }
    }, 800);
    this.ambient = null;
  }
}

export const sound = new SoundEngine();
