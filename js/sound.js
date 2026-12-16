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

  root.SarafSound = {
    play(name) { if (sounds[name]) sounds[name](); },
    unlock() { ac(); },
    get muted() { return muted; },
    set muted(v) { muted = !!v; }
  };
})(window);
