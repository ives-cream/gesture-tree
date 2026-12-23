/**
 * 輕量級 Web Audio API 聖誕音樂盒音效合成器（零外部音檔依賴，預設靜音）
 */

const MELODY_NOTES = [
  // Jingle Bells 簡短輕快片段（頻率 Hz, 時長 秒）
  [659.25, 0.24], [659.25, 0.24], [659.25, 0.48],
  [659.25, 0.24], [659.25, 0.24], [659.25, 0.48],
  [659.25, 0.24], [783.99, 0.24], [523.25, 0.36], [587.33, 0.14], [659.25, 0.72],
  [698.46, 0.24], [698.46, 0.24], [698.46, 0.34], [698.46, 0.14],
  [698.46, 0.24], [659.25, 0.24], [659.25, 0.24], [659.25, 0.14],
  [659.25, 0.24], [587.33, 0.24], [587.33, 0.24], [659.25, 0.24], [587.33, 0.44], [783.99, 0.52],
];

export function createMusicBoxAudio() {
  let ctx = null;
  let enabled = false;
  let melodyTimer = null;
  let noteIndex = 0;

  function ensureContext() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function playTone(freq, duration = 0.28, volume = 0.08, type = 'sine', delay = 0) {
    if (!enabled) return;
    const audioCtx = ensureContext();
    if (!audioCtx) return;

    const now = audioCtx.currentTime + delay;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.03);
  }

  function scheduleNextMelodyNote() {
    if (!enabled) return;
    const [freq, dur] = MELODY_NOTES[noteIndex];
    playTone(freq, Math.max(0.28, dur * 1.15), 0.032, 'triangle', 0);
    // 輕微八度泛音營造水晶音樂盒感
    playTone(freq * 2, Math.max(0.18, dur * 0.7), 0.01, 'sine', 0.01);

    noteIndex = (noteIndex + 1) % MELODY_NOTES.length;
    melodyTimer = window.setTimeout(scheduleNextMelodyNote, dur * 1000);
  }

  function stopMelody() {
    if (melodyTimer !== null) {
      window.clearTimeout(melodyTimer);
      melodyTimer = null;
    }
  }

  return {
    isEnabled() {
      return enabled;
    },

    toggle() {
      enabled = !enabled;
      if (enabled) {
        ensureContext();
        noteIndex = 0;
        playTone(783.99, 0.2, 0.06, 'sine', 0);
        playTone(1046.5, 0.3, 0.06, 'sine', 0.09);
        melodyTimer = window.setTimeout(scheduleNextMelodyNote, 520);
      } else {
        stopMelody();
      }
      return enabled;
    },

    playOrnamentPop() {
      playTone(587.33, 0.18, 0.065, 'sine', 0);
      playTone(880.0, 0.24, 0.055, 'triangle', 0.06);
    },

    playLightToggle(isBright = true) {
      if (isBright) {
        playTone(698.46, 0.18, 0.055, 'sine', 0);
        playTone(1046.5, 0.26, 0.05, 'triangle', 0.05);
      } else {
        playTone(659.25, 0.2, 0.045, 'sine', 0);
        playTone(493.88, 0.26, 0.04, 'sine', 0.06);
      }
    },

    playGiftOpen() {
      playTone(523.25, 0.22, 0.075, 'triangle', 0);
      playTone(659.25, 0.24, 0.07, 'triangle', 0.08);
      playTone(783.99, 0.28, 0.07, 'sine', 0.16);
      playTone(1046.5, 0.45, 0.08, 'sine', 0.24);
    },

    playWishStar() {
      playTone(1174.66, 0.32, 0.06, 'sine', 0);
      playTone(1396.91, 0.35, 0.05, 'sine', 0.08);
      playTone(1567.98, 0.42, 0.05, 'sine', 0.16);
      playTone(2093.0, 0.6, 0.045, 'sine', 0.25);
    },

    dispose() {
      enabled = false;
      stopMelody();
      if (ctx) {
        ctx.close().catch(() => {});
        ctx = null;
      }
    },
  };
}
