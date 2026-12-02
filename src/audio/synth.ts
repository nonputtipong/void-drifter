/**
 * Procedural sound effects, rendered to raw mono samples.
 * Pure functions with no Phaser or DOM dependency, so they can be unit-tested.
 */

export const SFX = {
  fire: 'sfx_fire',
  hit: 'sfx_hit',
  death: 'sfx_death',
  pickup: 'sfx_pickup',
  hurt: 'sfx_hurt',
  uiClick: 'sfx_ui_click',
  levelUp: 'sfx_level_up',
  slash: 'sfx_slash',
  zap: 'sfx_zap',
  nova: 'sfx_nova',
  spit: 'sfx_spit',
  charge: 'sfx_charge',
  roar: 'sfx_roar',
  volley: 'sfx_volley',
  victory: 'sfx_victory',
  purchase: 'sfx_purchase',
  deny: 'sfx_deny',
  heal: 'sfx_heal',
} as const;

export type SfxKey = (typeof SFX)[keyof typeof SFX];

const TAU = Math.PI * 2;

/** Seeded noise so every render of a sound is identical. */
function noise(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return (s / 4294967296) * 2 - 1;
  };
}

/** One-pole low-pass filter. */
function lowpass(cutoffHz: number, sr: number) {
  const a = 1 - Math.exp((-TAU * cutoffHz) / sr);
  let y = 0;
  return (x: number) => (y += a * (x - y));
}

/** State-variable band-pass filter; call with the centre frequency each sample to sweep it. */
function bandpass(sr: number, q: number) {
  let low = 0;
  let band = 0;
  return (x: number, centerHz: number) => {
    const f = 2 * Math.sin((Math.PI * Math.min(centerHz, sr / 6)) / sr);
    low += f * band;
    const high = x - low - q * band;
    band += f * high;
    return band;
  };
}

/** Exponential sweep from f0 to f1 over `dur` seconds. */
const sweep = (f0: number, f1: number, t: number, dur: number) => f0 * Math.pow(f1 / f0, Math.min(t / dur, 1));

/**
 * Renders `dur` seconds by calling `sample(t, dt)` per sample, then
 * normalises to `peak` and applies short fades so there are no clicks.
 */
function render(dur: number, sr: number, peak: number, sample: (t: number, dt: number) => number) {
  const n = Math.ceil(dur * sr);
  const out = new Float32Array(n);
  const dt = 1 / sr;
  for (let i = 0; i < n; i++) out[i] = sample(i * dt, dt);

  let max = 0;
  for (let i = 0; i < n; i++) max = Math.max(max, Math.abs(out[i]));
  const gain = max > 0 ? peak / max : 0;
  const fadeIn = Math.max(1, Math.floor(0.002 * sr));
  const fadeOut = Math.max(1, Math.floor(0.006 * sr));
  for (let i = 0; i < n; i++) {
    let g = gain;
    if (i < fadeIn) g *= i / fadeIn;
    if (i >= n - fadeOut) g *= (n - 1 - i) / fadeOut;
    out[i] *= g;
  }
  return out;
}

const RECIPES: Record<SfxKey, (sr: number) => Float32Array> = {
  // Plasma bolt: bright zap falling in pitch, with a puff of noise on the attack.
  [SFX.fire]: (sr) => {
    let ph = 0;
    const rnd = noise(1);
    const lp = lowpass(4000, sr);
    return render(0.12, sr, 0.55, (t, dt) => {
      ph += sweep(1400, 320, t, 0.12) * dt;
      const tone = Math.tanh(3 * Math.sin(TAU * ph)) * Math.exp(-t * 28);
      const puff = lp(rnd()) * Math.exp(-t * 140) * 0.5;
      return tone + puff;
    });
  },

  // Enemy hit: short crunchy tick over a small thump.
  [SFX.hit]: (sr) => {
    let ph = 0;
    const rnd = noise(2);
    const lp = lowpass(2500, sr);
    return render(0.07, sr, 0.5, (t, dt) => {
      ph += sweep(220, 90, t, 0.07) * dt;
      return lp(rnd()) * Math.exp(-t * 70) + Math.sin(TAU * ph) * Math.exp(-t * 45) * 0.8;
    });
  },

  // Enemy death: a falling "bloop" with a soft burst of noise.
  [SFX.death]: (sr) => {
    let ph = 0;
    const rnd = noise(3);
    const lp = lowpass(1800, sr);
    return render(0.26, sr, 0.55, (t, dt) => {
      ph += sweep(620, 60, t, 0.22) * dt;
      const tone = (Math.sin(TAU * ph) + 0.3 * Math.sin(2 * TAU * ph)) * Math.exp(-t * 12);
      return tone + lp(rnd()) * Math.exp(-t * 22) * 0.7;
    });
  },

  // Gem pickup: two quick rising chime notes (B5 then E6).
  [SFX.pickup]: (sr) => {
    let ph = 0;
    return render(0.13, sr, 0.4, (t, dt) => {
      const second = t >= 0.05;
      const local = second ? t - 0.05 : t;
      ph += (second ? 1318.5 : 987.8) * dt;
      const env = Math.min(1, local / 0.003) * Math.exp(-local * (second ? 32 : 60));
      return (Math.sin(TAU * ph) + 0.25 * Math.sin(3 * TAU * ph)) * env;
    });
  },

  // Player hurt: gritty low buzz dropping in pitch.
  [SFX.hurt]: (sr) => {
    let ph = 0;
    const lp = lowpass(1400, sr);
    return render(0.28, sr, 0.6, (t, dt) => {
      ph += sweep(230, 85, t, 0.28) * dt;
      const saw = 2 * (ph % 1) - 1;
      const sub = Math.sin(TAU * ph * 0.5);
      const grit = 0.75 + 0.25 * Math.sin(TAU * 32 * t);
      return lp(Math.tanh(2.5 * (saw + sub))) * grit * Math.exp(-t * 9);
    });
  },

  // Level up: bright rising arpeggio (C6 E6 G6 C7), each note ringing over the last.
  [SFX.levelUp]: (sr) => {
    const notes = [1046.5, 1318.5, 1568, 2093];
    const gap = 0.07;
    return render(0.46, sr, 0.45, (t) => {
      let s = 0;
      notes.forEach((f, i) => {
        const lt = t - i * gap;
        if (lt < 0) return;
        const env = Math.min(1, lt / 0.004) * Math.exp(-lt * 9);
        s += (Math.sin(TAU * f * lt) + 0.2 * Math.sin(TAU * 2 * f * lt)) * env;
      });
      return s;
    });
  },

  // Arc Slash: an airy whoosh, band-passed noise sweeping up then settling.
  [SFX.slash]: (sr) => {
    const rnd = noise(4);
    const bp = bandpass(sr, 0.9);
    return render(0.22, sr, 0.5, (t) => {
      const center = t < 0.07 ? sweep(700, 3200, t, 0.07) : sweep(3200, 1400, t - 0.07, 0.15);
      const env = Math.min(1, t / 0.025) * Math.exp(-Math.max(0, t - 0.03) * 16);
      return bp(rnd(), center) * env;
    });
  },

  // Orbit Drones hit: a short metallic ping (two inharmonic partials) with a tick of noise.
  [SFX.zap]: (sr) => {
    const rnd = noise(5);
    return render(0.09, sr, 0.32, (t) => {
      const ping = (Math.sin(TAU * 2400 * t) + 0.6 * Math.sin(TAU * 3610 * t)) * Math.exp(-t * 55);
      return ping + rnd() * Math.exp(-t * 400) * 0.4;
    });
  },

  // Nova Pulse: a sub thump, a swell of filtered noise and a rising shimmer.
  [SFX.nova]: (sr) => {
    let ph = 0;
    let sh = 0;
    const rnd = noise(6);
    const lp = lowpass(900, sr);
    return render(0.48, sr, 0.6, (t, dt) => {
      ph += sweep(110, 38, t, 0.3) * dt;
      sh += sweep(700, 1500, t, 0.45) * dt;
      const thump = Math.sin(TAU * ph) * Math.exp(-t * 9);
      const air = lp(rnd()) * Math.min(1, t / 0.02) * Math.exp(-t * 7) * 1.6;
      const shimmer = Math.sin(TAU * sh) * (0.5 + 0.5 * Math.sin(TAU * 28 * t)) * Math.exp(-t * 6) * 0.18;
      return thump + air + shimmer;
    });
  },

  // Spitter: a wet plop, a quick downward blip through a little noise.
  [SFX.spit]: (sr) => {
    let ph = 0;
    const rnd = noise(7);
    const lp = lowpass(1600, sr);
    return render(0.16, sr, 0.42, (t, dt) => {
      ph += sweep(620, 180, t, 0.12) * dt;
      return Math.sin(TAU * ph) * Math.exp(-t * 22) + lp(rnd()) * Math.exp(-t * 40) * 0.6;
    });
  },

  // Charge-up warning (Warden wind-up, Void Heart volley, swarm): a rising, pulsing whine.
  [SFX.charge]: (sr) => {
    let ph = 0;
    return render(0.62, sr, 0.42, (t, dt) => {
      ph += sweep(180, 720, t, 0.6) * dt;
      const pulse = 0.6 + 0.4 * Math.sin(TAU * (8 + 14 * t) * t);
      const env = Math.min(1, t / 0.1) * (t > 0.55 ? Math.max(0, 1 - (t - 0.55) / 0.07) : 1);
      return Math.tanh(2 * Math.sin(TAU * ph) + 0.6 * Math.sin(TAU * ph * 1.5)) * pulse * env;
    });
  },

  // Boss roar: a low, growling saw with a rumble of noise, rising then sinking.
  [SFX.roar]: (sr) => {
    let ph = 0;
    const rnd = noise(8);
    const lp = lowpass(700, sr);
    const lp2 = lowpass(380, sr);
    return render(0.95, sr, 0.7, (t, dt) => {
      const f = t < 0.25 ? sweep(55, 85, t, 0.25) : sweep(85, 40, t - 0.25, 0.7);
      ph += f * dt;
      const saw = 2 * (ph % 1) - 1;
      const growl = 0.7 + 0.3 * Math.sin(TAU * 23 * t);
      const env = Math.min(1, t / 0.08) * Math.exp(-Math.max(0, t - 0.3) * 4);
      return (lp(Math.tanh(3 * saw)) * growl + lp2(rnd()) * 0.8) * env;
    });
  },

  // Void Heart volley: a bright burst that spreads out, several detuned blips falling together.
  [SFX.volley]: (sr) => {
    const phases = [0, 0, 0];
    const rnd = noise(9);
    return render(0.32, sr, 0.45, (t, dt) => {
      let s = 0;
      [1.0, 1.26, 1.5].forEach((m, i) => {
        phases[i] += sweep(900 * m, 300 * m, t, 0.3) * dt;
        s += Math.sin(TAU * phases[i]);
      });
      return (s / 3) * Math.exp(-t * 11) + rnd() * Math.exp(-t * 60) * 0.3;
    });
  },

  // Victory: a rising major arpeggio that lands on a held chord (C5 E5 G5 C6).
  [SFX.victory]: (sr) => {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    return render(1.15, sr, 0.5, (t) => {
      let s = 0;
      notes.forEach((f, i) => {
        const lt = t - i * 0.09;
        if (lt < 0) return;
        const env = Math.min(1, lt / 0.01) * Math.exp(-lt * 2.6);
        s += (Math.sin(TAU * f * lt) + 0.3 * Math.sin(TAU * 2 * f * lt) + 0.1 * Math.sin(TAU * 3 * f * lt)) * env;
      });
      return s;
    });
  },

  // Shop purchase: two bright bell-like coin pings, a fifth apart.
  [SFX.purchase]: (sr) => {
    const notes = [1567.98, 2349.32];
    return render(0.36, sr, 0.42, (t) => {
      let s = 0;
      notes.forEach((f, i) => {
        const lt = t - i * 0.06;
        if (lt < 0) return;
        const env = Math.min(1, lt / 0.003) * Math.exp(-lt * 11);
        s += (Math.sin(TAU * f * lt) + 0.35 * Math.sin(TAU * 2.76 * f * lt) * Math.exp(-lt * 30)) * env;
      });
      return s;
    });
  },

  // Can't afford: a short low double buzz.
  [SFX.deny]: (sr) => {
    const lp = lowpass(1400, sr);
    return render(0.2, sr, 0.35, (t) => {
      const gate = t < 0.07 || (t > 0.1 && t < 0.17) ? 1 : 0;
      const sq = Math.sign(Math.sin(TAU * 150 * t)) * 0.6 + Math.sin(TAU * 151 * t);
      return lp(sq * gate);
    });
  },

  // Medkit: a soft, warm rising shimmer (a sine gliding up a fifth with a gentle octave sparkle).
  [SFX.heal]: (sr) => {
    let ph = 0;
    return render(0.34, sr, 0.4, (t, dt) => {
      const f = sweep(523.25, 783.99, t, 0.16);
      ph += f * dt;
      const env = Math.min(1, t / 0.02) * Math.exp(-t * 7);
      const shimmer = 1 + 0.25 * Math.sin(TAU * 11 * t);
      return (Math.sin(TAU * ph) + 0.3 * Math.sin(TAU * 2 * ph) * Math.exp(-t * 12)) * env * shimmer;
    });
  },

  // UI click: tiny high tick.
  [SFX.uiClick]: (sr) => {
    let ph = 0;
    return render(0.045, sr, 0.3, (t, dt) => {
      ph += sweep(2000, 1200, t, 0.045) * dt;
      return Math.sin(TAU * ph) * Math.exp(-t * 110);
    });
  },
};

export function renderSfx(key: SfxKey, sampleRate: number): Float32Array<ArrayBuffer> {
  return RECIPES[key](sampleRate) as Float32Array<ArrayBuffer>;
}
