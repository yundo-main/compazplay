/**
 * CompaZ Lightweight Zero-Dependency Web Audio SFX Engine
 *
 * Synthesizes warm antique-brass & maritime audio cues via the browser Web Audio API.
 * - Zero external audio assets (100% offline-safe, zero bundle bloat)
 * - Graceful no-op in SSR / Node / unsupported browsers
 * - Respects localStorage mute preference (`compaz_sfx_muted`, default `false`)
 */

export const SFX_MUTED_STORAGE_KEY = "compaz_sfx_muted";

type AudioContextCtor = typeof AudioContext;

let sharedCtx: AudioContext | null = null;

function getAudioContextConstructor(): AudioContextCtor | null {
  if (typeof window === "undefined") return null;
  const win = window as Window & {
    AudioContext?: AudioContextCtor;
    webkitAudioContext?: AudioContextCtor;
  };
  return win.AudioContext ?? win.webkitAudioContext ?? null;
}

function getAudioContext(): AudioContext | null {
  const Ctor = getAudioContextConstructor();
  if (!Ctor) return null;
  try {
    if (!sharedCtx || sharedCtx.state === "closed") {
      sharedCtx = new Ctor();
    }
    if (sharedCtx.state === "suspended" && typeof sharedCtx.resume === "function") {
      void sharedCtx.resume().catch(() => {});
    }
    return sharedCtx;
  } catch {
    return null;
  }
}

/**
 * Reset cached AudioContext (intended for unit testing).
 */
export function _resetSfxAudioContextForTest(): void {
  sharedCtx = null;
}

/**
 * Returns whether CompaZ SFX is currently muted (`false` by default).
 */
export function isSfxMuted(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(SFX_MUTED_STORAGE_KEY) === "true";
  } catch {
    return false;
  }
}

/**
 * Persists SFX mute preference in `localStorage` and returns the applied value.
 */
export function setSfxMuted(muted: boolean): boolean {
  const normalized = Boolean(muted);
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(SFX_MUTED_STORAGE_KEY, normalized ? "true" : "false");
    } catch {
      // Ignore storage quota or private browsing errors
    }
  }
  return normalized;
}

function scheduleTone(
  ctx: AudioContext,
  opts: {
    type: OscillatorType;
    startFreq: number;
    endFreq?: number;
    startTime: number;
    duration: number;
    peakGain: number;
    attack?: number;
  },
): void {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = opts.type;

  const t0 = opts.startTime;
  const attack = Math.min(opts.attack ?? 0.012, opts.duration * 0.4);
  const tEnd = t0 + opts.duration;

  osc.frequency.setValueAtTime(opts.startFreq, t0);
  if (typeof opts.endFreq === "number" && opts.endFreq !== opts.startFreq) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, opts.endFreq), tEnd);
  }

  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.linearRampToValueAtTime(opts.peakGain, t0 + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, tEnd);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(t0);
  osc.stop(tEnd + 0.01);
}

function withActiveAudio(fn: (ctx: AudioContext, now: number) => void): void {
  if (isSfxMuted()) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    fn(ctx, ctx.currentTime);
  } catch {
    // Graceful no-op if audio playback is blocked by browser autoplay policy
  }
}

/**
 * Crisp antique-brass compass detent click (planet / node selection).
 */
export function playCompassClick(): void {
  withActiveAudio((ctx, now) => {
    scheduleTone(ctx, {
      type: "triangle",
      startFreq: 1280,
      endFreq: 560,
      startTime: now,
      duration: 0.048,
      peakGain: 0.11,
      attack: 0.004,
    });
    scheduleTone(ctx, {
      type: "sine",
      startFreq: 2150,
      endFreq: 1420,
      startTime: now + 0.005,
      duration: 0.032,
      peakGain: 0.045,
      attack: 0.003,
    });
  });
}

/**
 * Warm maritime brass ship horn (Rekcah departure).
 */
export function playVoyageHorn(): void {
  withActiveAudio((ctx, now) => {
    scheduleTone(ctx, {
      type: "sawtooth",
      startFreq: 164.81, // E3
      endFreq: 161.5,
      startTime: now,
      duration: 0.62,
      peakGain: 0.075,
      attack: 0.09,
    });
    scheduleTone(ctx, {
      type: "triangle",
      startFreq: 246.94, // B3 (warm brass fifth)
      endFreq: 244.0,
      startTime: now + 0.02,
      duration: 0.58,
      peakGain: 0.06,
      attack: 0.1,
    });
    scheduleTone(ctx, {
      type: "sine",
      startFreq: 329.63, // E4 overtone
      endFreq: 326.0,
      startTime: now + 0.03,
      duration: 0.52,
      peakGain: 0.035,
      attack: 0.08,
    });
  });
}

/**
 * Resonant ancient stone warp-gate passage swell.
 */
export function playWarpWhoosh(): void {
  withActiveAudio((ctx, now) => {
    scheduleTone(ctx, {
      type: "sine",
      startFreq: 140,
      endFreq: 520,
      startTime: now,
      duration: 0.52,
      peakGain: 0.09,
      attack: 0.16,
    });
    scheduleTone(ctx, {
      type: "triangle",
      startFreq: 280,
      endFreq: 780,
      startTime: now + 0.04,
      duration: 0.48,
      peakGain: 0.055,
      attack: 0.15,
    });
    scheduleTone(ctx, {
      type: "sine",
      startFreq: 520,
      endFreq: 220,
      startTime: now + 0.24,
      duration: 0.34,
      peakGain: 0.045,
      attack: 0.05,
    });
  });
}

/**
 * Warm antique-brass 3-note arpeggio for stage / quest clear.
 */
export function playStageClear(): void {
  withActiveAudio((ctx, now) => {
    const notes = [523.25, 659.25, 783.99]; // C5, E5, G5
    notes.forEach((freq, idx) => {
      scheduleTone(ctx, {
        type: "triangle",
        startFreq: freq,
        startTime: now + idx * 0.09,
        duration: 0.24,
        peakGain: 0.085,
        attack: 0.01,
      });
    });
  });
}

/**
 * Triumphant 4-note brass chime fanfare for Artisan Exam / certification pass.
 */
export function playExamPass(): void {
  withActiveAudio((ctx, now) => {
    const notes = [
      { freq: 523.25, offset: 0, dur: 0.18 }, // C5
      { freq: 659.25, offset: 0.1, dur: 0.18 }, // E5
      { freq: 783.99, offset: 0.2, dur: 0.2 }, // G5
      { freq: 1046.5, offset: 0.31, dur: 0.46 }, // C6
    ];
    for (const note of notes) {
      scheduleTone(ctx, {
        type: "triangle",
        startFreq: note.freq,
        startTime: now + note.offset,
        duration: note.dur,
        peakGain: 0.095,
        attack: 0.012,
      });
      scheduleTone(ctx, {
        type: "sine",
        startFreq: note.freq * 2,
        startTime: now + note.offset,
        duration: note.dur * 0.8,
        peakGain: 0.025,
        attack: 0.01,
      });
    }
  });
}
