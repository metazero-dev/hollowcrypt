// Looping dungeon BGM with crossfades. Graceful fallback if track fails to load.
export type BgmTrack = "title" | "town1" | "town4" | "floor1" | "floor2" | "floor3" | "floor4" | "boss" | "none";

const TRACK_URLS: Record<Exclude<BgmTrack, "none">, string> = {
  title: "assets/audio/bgm_title.mp3",
  town1: "assets/audio/bgm_town1.mp3",
  town4: "assets/audio/bgm_town4.mp3",
  floor1: "assets/audio/bgm_floor1.mp3",
  floor2: "assets/audio/bgm_floor2.mp3",
  floor3: "assets/audio/bgm_floor3.mp3",
  floor4: "assets/audio/bgm_floor4.mp3",
  boss: "assets/audio/bgm_boss.mp3",
};

export class BgmEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private current: HTMLAudioElement | null = null;
  private desired: BgmTrack = "none";
  private unlocked = false;

  /** Call from a user gesture (click/keydown) to unlock audio. */
  unlock(): void {
    const wasUnlocked = this.unlocked;
    this.unlocked = true;
    // Resume any existing context (some browsers need an explicit resume).
    if (!this.ctx) {
      try {
        this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.55;
        this.master.connect(this.ctx.destination);
      } catch {
        this.ctx = null;
      }
    }
    if (this.ctx && this.ctx.state === "suspended") {
      void this.ctx.resume();
    }
    // Start (or retry) the desired track now that audio is allowed.
    if (this.desired !== "none" && (!wasUnlocked || !this.current || this.current.paused)) {
      this.play(this.desired);
    }
  }

  /** Switch BGM track with a smooth crossfade (no-op if already playing that track). */
  play(track: BgmTrack): void {
    if (track === this.desired && this.current && !this.current.paused) return;
    this.desired = track;
    if (track === "none") {
      this.fadeOutCurrent();
      return;
    }
    const url = TRACK_URLS[track];
    const next = new Audio(url);
    next.loop = true;
    next.preload = "auto";
    next.volume = 0;
    const prev = this.current;
    this.current = next;
    const startFadeIn = () => {
      this.unlocked = true;
      const fadeIn = window.setInterval(() => {
        if (!this.current || this.current !== next) {
          window.clearInterval(fadeIn);
          return;
        }
        const v = next.volume + 0.08;
        if (v >= 0.55) {
          next.volume = 0.55;
          window.clearInterval(fadeIn);
        } else {
          next.volume = v;
        }
      }, 90);
    };
    const p = next.play();
    if (p && typeof p.then === "function") {
      p.then(startFadeIn).catch(() => {
        // Browser autoplay policy blocked playback until first user gesture;
        // clear current so unlock() immediately starts this desired track.
        if (this.current === next) {
          this.current = null;
          this.unlocked = false;
        }
      });
    } else {
      startFadeIn();
    }
    // Fade out previous.
    if (prev) {
      const fadeOut = window.setInterval(() => {
        const v = prev.volume - 0.08;
        if (v <= 0) {
          prev.pause();
          prev.src = "";
          window.clearInterval(fadeOut);
        } else {
          prev.volume = v;
        }
      }, 90);
    }
  }

  private fadeOutCurrent(): void {
    const prev = this.current;
    if (!prev) return;
    this.current = null;
    const fadeOut = window.setInterval(() => {
      const v = prev.volume - 0.08;
      if (v <= 0) {
        prev.pause();
        prev.src = "";
        window.clearInterval(fadeOut);
      } else {
        prev.volume = v;
      }
    }, 90);
  }

  /** Stop everything (e.g. on game over). */
  stop(): void {
    this.desired = "none";
    this.fadeOutCurrent();
  }

  dispose(): void {
    this.stop();
    if (this.ctx) void this.ctx.close().catch(() => {});
    this.ctx = null;
    this.master = null;
  }
}
