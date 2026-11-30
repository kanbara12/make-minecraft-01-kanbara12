// All of the game's sound, made in the browser: short oscillator notes and filtered noise bursts,
// nothing loaded and nothing sampled. The audio context is only opened on the player's first
// click, as browsers ask, and M drops the master gain to zero.

export function createAudio() {
  let context = null;
  let master = null;
  let muted = false;
  const noiseBuffers = new Map();

  /** Open (or wake) the audio context; returns null when the browser has no WebAudio. */
  function ensure() {
    if (context === null) {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtor) return null;
      context = new AudioCtor();
      master = context.createGain();
      master.gain.value = muted ? 0 : 0.55;
      master.connect(context.destination);
    }
    if (context.state === 'suspended') context.resume().catch(() => {});
    return context;
  }

  /** A short note, optionally sliding to `slide` and starting after `delay` seconds. */
  function tone(freq, duration, { type = 'sine', gain = 0.08, slide = 0, delay = 0 } = {}) {
    const c = ensure();
    if (c === null || muted) return;
    const start = c.currentTime + delay;
    const osc = c.createOscillator();
    const envelope = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slide !== 0) osc.frequency.exponentialRampToValueAtTime(Math.max(24, freq + slide), start + duration);
    envelope.gain.setValueAtTime(0.0001, start);
    envelope.gain.exponentialRampToValueAtTime(gain, start + Math.min(0.02, duration * 0.3));
    envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(envelope);
    envelope.connect(master);
    osc.start(start);
    osc.stop(start + duration + 0.03);
  }

  /** A noise buffer per duration, made once and reused: every dig and landing shares the same hiss. */
  function noiseBuffer(c, duration) {
    const key = duration.toFixed(3);
    let buffer = noiseBuffers.get(key);
    if (buffer === undefined) {
      const length = Math.max(1, Math.floor(c.sampleRate * duration));
      buffer = c.createBuffer(1, length, c.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
      noiseBuffers.set(key, buffer);
    }
    return buffer;
  }

  /** A burst of filtered noise, the meat of a dig or a landing. */
  function noise(duration, gain, cutoff, delay = 0) {
    const c = ensure();
    if (c === null || muted) return;
    const start = c.currentTime + delay;
    const source = c.createBufferSource();
    source.buffer = noiseBuffer(c, duration);
    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    const envelope = c.createGain();
    envelope.gain.value = gain;
    source.connect(filter);
    filter.connect(envelope);
    envelope.connect(master);
    source.start(start);
  }

  const sound = {
    mine(block) {
      noise(0.13, 0.22, block === 3 ? 1700 : 900);
      tone(block === 4 ? 520 : 132, 0.11, { type: 'triangle', gain: 0.05, slide: -40 });
    },
    place() {
      noise(0.05, 0.08, 2800);
      tone(320, 0.07, { type: 'square', gain: 0.035, slide: 120 });
    },
    denied() {
      tone(150, 0.09, { type: 'sawtooth', gain: 0.035, slide: -30 });
    },
    shard() {
      [660, 880, 1320].forEach((f, i) => tone(f, 0.35, { gain: 0.07, delay: i * 0.055 }));
    },
    altar() {
      [392, 523, 659].forEach((f, i) => tone(f, 0.7, { type: 'triangle', gain: 0.06, delay: i * 0.05 }));
    },
    beacon() {
      [523, 659, 784, 1046].forEach((f, i) => tone(f, 1.1, { gain: 0.06, delay: i * 0.09 }));
    },
    win() {
      [392, 494, 587, 784, 988].forEach((f, i) => tone(f, 1.4, { type: 'sine', gain: 0.07, delay: i * 0.12 }));
    },
    lose() {
      [330, 262, 196, 147].forEach((f, i) => tone(f, 0.9, { type: 'triangle', gain: 0.06, delay: i * 0.16 }));
    },
    hurt() {
      noise(0.16, 0.2, 600);
      tone(180, 0.22, { type: 'triangle', gain: 0.06, slide: -90 });
    },
    jump() {
      tone(260, 0.08, { type: 'sine', gain: 0.025, slide: 120 });
    },
  };

  return {
    ensure,
    sound,
    isMuted: () => muted,
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.55;
      return muted;
    },
  };
}
