// Small sound cues made with WebAudio, so the game ships no audio files.
(function (root) {
  'use strict';
  let ctx = null;
  let muted = false;

  function ac() {
    if (!ctx) {
      const AC = root.AudioContext || root.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, gain, when, slide) {
    const c = ac();
    if (!c || muted) return;
    const t = c.currentTime + (when || 0);
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain || 0.15, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(c.destination);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  function noise(dur, gain, filterFreq, when) {
    const c = ac();
    if (!c || muted) return;
    const t = c.currentTime + (when || 0);
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buf;
    const f = c.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = filterFreq;
    const g = c.createGain();
    g.gain.value = gain;
    src.connect(f).connect(g).connect(c.destination);
    src.start(t);
  }

  const sounds = {
    tick() { tone(1800, 0.05, 'square', 0.05); tone(2400, 0.04, 'square', 0.03, 0.07); },
    scale() { tone(620, 0.12, 'triangle', 0.12, 0, 520); noise(0.08, 0.05, 3000); },
    rub() { noise(0.35, 0.12, 1400); },
    acid() { noise(0.25, 0.08, 4200); tone(900, 0.2, 'sine', 0.04, 0.05, 1300); },
    paper() { noise(0.18, 0.14, 2600); },
    coin() { tone(2100, 0.18, 'triangle', 0.12); tone(2800, 0.25, 'triangle', 0.08, 0.06); tone(3150, 0.2, 'sine', 0.05, 0.1); },
    refuse() { tone(220, 0.18, 'sawtooth', 0.05, 0, 160); },
    bell() { tone(1320, 0.6, 'sine', 0.1); tone(1980, 0.5, 'sine', 0.04); },
    shutter() {
      for (let i = 0; i < 9; i++) noise(0.05, 0.12, 700 + i * 40, i * 0.06);
      tone(90, 0.25, 'sine', 0.2, 0.55);
    },
    click() { tone(700, 0.04, 'square', 0.04); },
    upgrade() { tone(520, 0.12, 'triangle', 0.1); tone(780, 0.18, 'triangle', 0.1, 0.1); }
  };


  // Music bed: a tanpura drone (Sa, Pa, upper Sa) under a slow pentatonic line,
  // with a soft market murmur underneath. Scheduled ahead on a timer.
  const SA = 146.83; // D3
  const SCALE = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3, 2, 9 / 4];
  const PHRASE = [0, 2, 3, 4, 3, 2, 1, 0, 4, 5, 4, 3, 2, 1];
  let musicGain = null;
  let musicTimer = null;
  let nextNote = 0;
  let step = 0;

  function pluck(freq, when, gain) {
    const c = ctx;
    const o = c.createOscillator();
    const o2 = c.createOscillator();
    const g = c.createGain();
    o.type = 'triangle';
    o2.type = 'sine';
    o.frequency.value = freq;
    o2.frequency.value = freq * 2.01;
    g.gain.setValueAtTime(0.0001, when);
    g.gain.exponentialRampToValueAtTime(gain, when + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, when + 2.4);
    o.connect(g);
    o2.connect(g);
    g.connect(musicGain);
    o.start(when); o2.start(when);
    o.stop(when + 2.5); o2.stop(when + 2.5);
  }

  function drone() {
    const c = ctx;
    const partials = [[SA / 2, 0.05], [SA * 3 / 4, 0.035], [SA, 0.05], [SA * 2, 0.02]];
    partials.forEach(([f, lvl], i) => {
      const o = c.createOscillator();
      const g = c.createGain();
      const lfo = c.createOscillator();
      const lfoGain = c.createGain();
      o.type = i % 2 ? 'sine' : 'sawtooth';
      o.frequency.value = f;
      o.detune.value = i * 3 - 4;
      const lp = c.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 700;
      g.gain.value = lvl;
      lfo.frequency.value = 0.07 + i * 0.03;
      lfoGain.gain.value = lvl * 0.4;
      lfo.connect(lfoGain).connect(g.gain);
      o.connect(lp).connect(g).connect(musicGain);
      o.start(); lfo.start();
    });
    // market murmur: filtered noise that slowly swells
    const len = c.sampleRate * 4;
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = c.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const bp = c.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 480;
    bp.Q.value = 0.6;
    const g = c.createGain();
    g.gain.value = 0.018;
    const swell = c.createOscillator();
    const swellGain = c.createGain();
    swell.frequency.value = 0.05;
    swellGain.gain.value = 0.008;
    swell.connect(swellGain).connect(g.gain);
    src.connect(bp).connect(g).connect(musicGain);
    src.start(); swell.start();
  }

  function schedule() {
    const c = ctx;
    while (nextNote < c.currentTime + 0.6) {
      const idx = PHRASE[step % PHRASE.length];
      pluck(SA * 2 * SCALE[idx], nextNote, step % 4 === 0 ? 0.07 : 0.05);
      if (step % 7 === 3) pluck(SA * 2 * SCALE[(idx + 2) % SCALE.length], nextNote + 0.05, 0.03);
      nextNote += 1.1;
      step++;
    }
  }

  function startMusic() {
    const c = ac();
    if (!c || musicTimer) return;
    musicGain = c.createGain();
    musicGain.gain.value = muted ? 0 : 0.55;
    musicGain.connect(c.destination);
    drone();
    nextNote = c.currentTime + 0.2;
    schedule();
    musicTimer = setInterval(schedule, 250);
  }

  root.SarafSound = {
    startMusic,
    play(name) { if (sounds[name]) sounds[name](); },
    unlock() { startMusic(); },
    get muted() { return muted; },
    set muted(v) {
      muted = !!v;
      if (musicGain) musicGain.gain.setTargetAtTime(muted ? 0 : 0.55, ctx.currentTime, 0.1);
    }
  };
})(window);
