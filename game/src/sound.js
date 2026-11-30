// Tiny synthesised sounds (WebAudio, no assets): a blip for gathering, a thud
// for the axe, a low growl when a wolf bites, a chime at dawn. Everything is
// guarded, so the game plays fine with sound off or blocked.

export function createSound() {
  let context = null;

  function ensure() {
    if (context) {
      if (context.state === 'suspended') context.resume().catch(() => {});
      return context;
    }
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
      return context;
    } catch {
      return null;
    }
  }

  function tone(freq, dur, type, vol, slideTo) {
    const ctx = ensure();
    if (!ctx) return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
      gain.gain.setValueAtTime(vol, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
      osc.connect(gain).connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + dur);
    } catch {
      // Sound is garnish: never let it break the game.
    }
  }

  return {
    /** Call from any user gesture so the browser lets audio start. */
    unlock() {
      ensure();
    },
    chop() {
      tone(180, 0.09, 'triangle', 0.12, 90);
    },
    pickup() {
      tone(660, 0.08, 'sine', 0.1, 880);
    },
    swing() {
      tone(320, 0.12, 'sawtooth', 0.05, 140);
    },
    bite() {
      tone(110, 0.25, 'sawtooth', 0.16, 55);
    },
    wolfDie() {
      tone(220, 0.3, 'square', 0.07, 60);
    },
    build() {
      tone(240, 0.12, 'triangle', 0.12, 320);
      setTimeout(() => tone(360, 0.14, 'triangle', 0.1, 480), 90);
    },
    eat() {
      tone(520, 0.1, 'sine', 0.1, 700);
    },
    dawn() {
      tone(523, 0.5, 'sine', 0.1);
      setTimeout(() => tone(659, 0.5, 'sine', 0.1), 140);
      setTimeout(() => tone(784, 0.7, 'sine', 0.1), 280);
    },
    over() {
      tone(196, 0.8, 'sawtooth', 0.08, 98);
    },
  };
}
