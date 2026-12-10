import test from "node:test";
import assert from "node:assert/strict";
import {
  _resetSfxAudioContextForTest,
  isSfxMuted,
  playCompassClick,
  playExamPass,
  playStageClear,
  playVoyageHorn,
  playWarpWhoosh,
  setSfxMuted,
  SFX_MUTED_STORAGE_KEY,
} from "../audio/compaz-sfx.ts";

test("compaz-sfx gracefully no-ops in SSR / Node without window or AudioContext", () => {
  assert.equal(isSfxMuted(), false);
  assert.equal(setSfxMuted(true), true);
  assert.equal(setSfxMuted(false), false);

  assert.doesNotThrow(() => {
    playCompassClick();
    playVoyageHorn();
    playWarpWhoosh();
    playStageClear();
    playExamPass();
  });
});

test("compaz-sfx persists mute state in localStorage and respects mute when synthesizing", () => {
  const store = new Map<string, string>();
  let oscillatorCount = 0;

  class MockAudioContext {
    state = "running";
    currentTime = 0;
    destination = {};
    resume() {
      return Promise.resolve();
    }
    createOscillator() {
      oscillatorCount += 1;
      return {
        type: "sine",
        frequency: {
          setValueAtTime() {},
          exponentialRampToValueAtTime() {},
        },
        connect() {},
        start() {},
        stop() {},
      };
    }
    createGain() {
      return {
        gain: {
          setValueAtTime() {},
          linearRampToValueAtTime() {},
          exponentialRampToValueAtTime() {},
        },
        connect() {},
      };
    }
  }

  const prevWindow = (globalThis as Record<string, unknown>).window;
  (globalThis as Record<string, unknown>).window = {
    localStorage: {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, val: string) => {
        store.set(key, val);
      },
    },
    AudioContext: MockAudioContext,
  };

  try {
    _resetSfxAudioContextForTest();

    // Default unmuted
    assert.equal(isSfxMuted(), false);

    playCompassClick();
    assert.ok(oscillatorCount >= 1, "playCompassClick should schedule oscillators when unmuted");

    const countAfterClick = oscillatorCount;
    playVoyageHorn();
    assert.ok(oscillatorCount > countAfterClick, "playVoyageHorn should schedule oscillators");

    const countAfterHorn = oscillatorCount;
    playWarpWhoosh();
    assert.ok(oscillatorCount > countAfterHorn, "playWarpWhoosh should schedule oscillators");

    const countAfterWhoosh = oscillatorCount;
    playStageClear();
    assert.ok(oscillatorCount > countAfterWhoosh, "playStageClear should schedule oscillators");

    const countAfterClear = oscillatorCount;
    playExamPass();
    assert.ok(oscillatorCount > countAfterClear, "playExamPass should schedule oscillators");

    // Mute -> persists to localStorage and suppresses playback
    assert.equal(setSfxMuted(true), true);
    assert.equal(store.get(SFX_MUTED_STORAGE_KEY), "true");
    assert.equal(isSfxMuted(), true);

    const mutedCount = oscillatorCount;
    playCompassClick();
    playVoyageHorn();
    playWarpWhoosh();
    playStageClear();
    playExamPass();
    assert.equal(oscillatorCount, mutedCount, "muted state must suppress all SFX");

    // Unmute -> resumes playback
    assert.equal(setSfxMuted(false), false);
    assert.equal(store.get(SFX_MUTED_STORAGE_KEY), "false");
    assert.equal(isSfxMuted(), false);

    playCompassClick();
    assert.ok(oscillatorCount > mutedCount, "unmuting should resume SFX synthesis");
  } finally {
    _resetSfxAudioContextForTest();
    if (prevWindow === undefined) {
      delete (globalThis as Record<string, unknown>).window;
    } else {
      (globalThis as Record<string, unknown>).window = prevWindow;
    }
  }
});
