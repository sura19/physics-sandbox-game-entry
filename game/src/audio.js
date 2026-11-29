// TumbleWorks audio: every sound is synthesised with WebAudio — no audio files, no network.
// One file, one job: making noise.
export function createAudio() {
  let ctx = null;
  let lastThud = 0;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function tone(freq, dur, type, gain, slideTo) {
    const ac = ensure();
    if (!ac) return;
    try {
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ac.currentTime);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
      g.gain.setValueAtTime(gain, ac.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
      osc.connect(g);
      g.connect(ac.destination);
      osc.start();
      osc.stop(ac.currentTime + dur);
    } catch {
      // Audio is decoration: never let it break the game.
    }
  }

  function noise(dur, gain, lowpass) {
    const ac = ensure();
    if (!ac) return;
    try {
      const len = Math.floor(ac.sampleRate * dur);
      const buffer = ac.createBuffer(1, len, ac.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ac.createBufferSource();
      src.buffer = buffer;
      const filter = ac.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = lowpass;
      const g = ac.createGain();
      g.gain.value = gain;
      src.connect(filter);
      filter.connect(g);
      g.connect(ac.destination);
      src.start();
    } catch {
      // Audio is decoration: never let it break the game.
    }
  }

  return {
    /** A soft knock when something heavy lands; rate-limited so chaos stays quiet. */
    thud(strength) {
      const now = performance.now();
      if (now - lastThud < 90) return;
      lastThud = now;
      tone(90 + strength * 40, 0.12, 'sine', 0.12 + strength * 0.1, 50);
      noise(0.08, 0.05 + strength * 0.05, 400);
    },
    /** A wooden crack when a beam snaps. */
    snap() {
      noise(0.09, 0.16, 1800);
      tone(320, 0.07, 'triangle', 0.08, 140);
    },
    /** A deep boom with a noise burst. */
    boom() {
      tone(70, 0.5, 'sine', 0.3, 30);
      noise(0.4, 0.25, 900);
    },
    /** A bright pop when a balloon is tied or a bomb is planted. */
    pop() {
      tone(520, 0.09, 'sine', 0.1, 880);
    },
    /** A two-note chime when a challenge is completed. */
    chime() {
      tone(660, 0.18, 'sine', 0.12);
      setTimeout(() => tone(990, 0.3, 'sine', 0.12), 140);
    },
    /** A UI click for toolbar buttons. */
    click() {
      tone(700, 0.05, 'square', 0.04);
    },
  };
}
