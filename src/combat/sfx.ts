// Procedural Web Audio SFX - no asset files, fully synthesized.

export type SfxName =
  | "slash"
  | "hit"
  | "crit"
  | "cast"
  | "heal"
  | "dodge"
  | "rattle"
  | "slam"
  | "death"
  | "playerHurt"
  | "ui";

export class Sfx {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private lastPlay = new Map<string, number>();

  /** Create/resume the audio context (call from a user gesture). */
  ensure(): void {
    if (!this.ctx) {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === "suspended") void this.ctx.resume();
  }

  /** Play a sfx with a tiny per-name rate limit (avoids stacking). */
  play(name: SfxName): void {
    this.ensure();
    if (!this.ctx || !this.master) return;
    const now = performance.now();
    const last = this.lastPlay.get(name) ?? -Infinity;
    if (now - last < 40) return;
    this.lastPlay.set(name, now);

    switch (name) {
      case "slash": return this.noiseBurst(0.16, 1800, 0.35, 0.5);
      case "hit": return this.thud(0.14, 150, 0.5);
      case "crit": return this.thud(0.22, 90, 0.65);
      case "cast": return this.risingTone(0.28, 220, 880, 0.28);
      case "heal": return this.healChord();
      case "dodge": return this.noiseBurst(0.22, 700, 0.22, 0.9);
      case "rattle": return this.rattle();
      case "slam": return this.thud(0.4, 55, 0.8);
      case "death": return this.deathSound();
      case "playerHurt": return this.thud(0.18, 120, 0.55);
      case "ui": return this.risingTone(0.07, 660, 990, 0.18);
    }
  }

  private noiseBurst(dur: number, freq: number, gain: number, sweep: number): void {
    const ctx = this.ctx!;
    const master = this.master!;
    const n = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, n, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < n; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = freq;
    filter.Q.value = sweep;
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    src.connect(filter).connect(g).connect(master);
    src.start();
  }

  private thud(dur: number, freq: number, gain: number): void {
    const ctx = this.ctx!;
    const master = this.master!;
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq * 2.2, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(freq, ctx.currentTime + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.connect(g).connect(master);
    osc.start();
    osc.stop(ctx.currentTime + dur + 0.02);
  }

  private risingTone(dur: number, from: number, to: number, gain: number): void {
    const ctx = this.ctx!;
    const master = this.master!;
    const osc = ctx.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(from, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(to, ctx.currentTime + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.connect(g).connect(master);
    osc.start();
    osc.stop(ctx.currentTime + dur + 0.02);
  }

  private healChord(): void {
    const ctx = this.ctx!;
    const master = this.master!;
    [523.25, 659.25, 783.99].forEach((f, i) => {
      const osc = ctx.createOscillator();
      osc.type = "triangle";
      osc.frequency.value = f;
      const g = ctx.createGain();
      const t0 = ctx.currentTime + i * 0.06;
      g.gain.setValueAtTime(0, t0);
      g.gain.linearRampToValueAtTime(0.22, t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.5);
      osc.connect(g).connect(master);
      osc.start(t0);
      osc.stop(t0 + 0.55);
    });
  }

  private rattle(): void {
    const ctx = this.ctx!;
    const master = this.master!;
    for (let i = 0; i < 5; i++) {
      const t0 = ctx.currentTime + i * 0.05 + Math.random() * 0.02;
      const osc = ctx.createOscillator();
      osc.type = "square";
      osc.frequency.value = 1800 + Math.random() * 2200;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.12, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.04);
      osc.connect(g).connect(master);
      osc.start(t0);
      osc.stop(t0 + 0.05);
    }
  }

  private deathSound(): void {
    const ctx = this.ctx!;
    const master = this.master!;
    const osc = ctx.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(320, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(60, ctx.currentTime + 0.7);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.3, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.7);
    osc.connect(g).connect(master);
    osc.start();
    osc.stop(ctx.currentTime + 0.75);
    this.rattle();
  }
}

export const sfx = new Sfx();
