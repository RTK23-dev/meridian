// The sound of a code-drawn style video, synthesised here (no sample, no provider): an original bed per style and one short effect per cue
// the style module names (a tick on a label, a pop on an arrival, a whoosh on a move, a thud on a stack, a chime on the takeaway; for the
// case file, paper slides and slaps, felt marker, highlighter, tape, a rubber stamp, thunder and a low drum). Mono, 48 kHz, float
// samples; the renderer masters it to -14 LUFS.

import { RATE } from "../pixel-explainer/sound.ts";

export type StyleBed = "pulse" | "pad" | "pluck" | "groove" | "noir";
export type StyleCue = {
  at: number;
  kind: "tick" | "pop" | "whoosh" | "thud" | "chime" | "type" | "slide" | "slap" | "marker" | "highlight" | "tape" | "stamp" | "thunder" | "drum" | "pin";
};

let seed = 7;
const noise = () => {
  seed = (seed * 1103515245 + 12345) & 0x7fffffff;
  return (seed / 0x7fffffff) * 2 - 1;
};

function add(buffer: Float32Array, at: number, seconds: number, gain: number, sample: (t: number) => number): void {
  const start = Math.round(at * RATE);
  const length = Math.round(seconds * RATE);
  for (let i = 0; i < length; i++) {
    const j = start + i;
    if (j < 0 || j >= buffer.length) continue;
    buffer[j] = (buffer[j] ?? 0) + sample(i / RATE) * gain;
  }
}

const sine = (f: number, t: number) => Math.sin(2 * Math.PI * f * t);
const env = (t: number, attack: number, decay: number) => (t < attack ? t / attack : Math.exp(-(t - attack) / decay));

/** The chords each bed cycles through, in Hz (root, third, fifth), four bars each. */
const CHORDS: Record<Exclude<StyleBed, "noir">, number[][]> = {
  pulse: [[110, 138.59, 164.81], [98, 123.47, 146.83], [87.31, 110, 130.81], [98, 123.47, 146.83]],
  pad: [[130.81, 164.81, 196], [110, 130.81, 164.81], [87.31, 110, 130.81], [98, 123.47, 146.83]],
  pluck: [[146.83, 185, 220], [123.47, 146.83, 185], [110, 138.59, 164.81], [130.81, 164.81, 196]],
  groove: [[110, 130.81, 164.81], [116.54, 146.83, 174.61], [98, 116.54, 146.83], [110, 130.81, 164.81]],
};

/** A one-pole low-pass over a noise source: `a` near 0 is dark (a rumble), near 1 is bright (a hiss). */
function filtered(a: number): () => number {
  let y = 0;
  return () => {
    y += a * (noise() - y);
    return y;
  };
}

/**
 * The case file's bed: a dark ambient under a story told in facts. A low D drone that breathes, slow minor chords (Dm, B♭, Gm, A), and
 * a sparse low piano note now and then. It does not loop: it fades out over the last two seconds, after the stamp.
 */
function noirBed(seconds: number): Float32Array {
  const buffer = new Float32Array(Math.round(seconds * RATE));
  const chords = [[146.83, 174.61, 220], [116.54, 146.83, 174.61], [98, 116.54, 146.83], [110, 138.59, 164.81]];
  const barS = 4;
  add(buffer, 0, seconds, 0.07, (t) => (0.75 + 0.25 * Math.sin(2 * Math.PI * 0.07 * t)) * (sine(73.42, t) + 0.5 * sine(110, t) + 0.18 * sine(146.83, t)) * Math.min(1, t / 2));
  for (let bar = 0; bar * barS < seconds; bar++) {
    const chord = chords[bar % chords.length]!;
    add(buffer, bar * barS, barS + 1.2, 0.035, (t) => env(t, 1.4, barS) * chord.reduce((sum, f, k) => sum + sine(f, t) * (k === 0 ? 0.6 : 0.4) * (1 + 0.003 * sine(0.3, t)), 0));
    // A low piano note on most bars: a few partials with a hammer's fast decay, from the chord.
    if (bar % 3 !== 2) {
      const f = chord[bar % 2 === 0 ? 0 : 2]! / 2;
      add(buffer, bar * barS + 0.4 + (bar % 2) * 1.6, 3.5, 0.09, (t) => Math.exp(-t * 1.3) * (sine(f, t) + 0.45 * sine(f * 2, t) * Math.exp(-t * 2) + 0.2 * sine(f * 3, t) * Math.exp(-t * 4)) * Math.min(1, t / 0.004));
    }
  }
  const fade = Math.min(buffer.length, Math.round(2 * RATE));
  for (let i = 0; i < fade; i++) {
    const j = buffer.length - fade + i;
    buffer[j] = (buffer[j] ?? 0) * (1 - i / fade);
  }
  return buffer;
}

/** The bed: a whole number of beats long, so it ends where it starts and loops with the picture. */
export function styleBed(kind: StyleBed, seconds: number): Float32Array {
  if (kind === "noir") return noirBed(seconds);
  const buffer = new Float32Array(Math.round(seconds * RATE));
  const bpm = kind === "groove" ? 96 : kind === "pulse" ? 110 : 80;
  const beat = 60 / bpm;
  const chords = CHORDS[kind];
  const barS = beat * 4;
  for (let bar = 0; bar * barS < seconds; bar++) {
    const chord = chords[bar % chords.length]!;
    const at = bar * barS;
    // A soft sustained chord under everything.
    add(buffer, at, barS + 0.4, kind === "pad" ? 0.09 : 0.06, (t) => env(t, 0.6, barS) * chord.reduce((sum, f, k) => sum + sine(f * (k === 0 ? 1 : 2), t) * (k === 0 ? 0.6 : 0.3), 0));
    for (let b = 0; b < 4; b++) {
      const bt = at + b * beat;
      if (kind === "pulse") add(buffer, bt, 0.25, 0.18, (t) => env(t, 0.004, 0.06) * sine(chord[0]! / 2, t));
      if (kind === "pluck") add(buffer, bt + beat / 2, 0.5, 0.07, (t) => env(t, 0.003, 0.18) * sine(chord[(b + bar) % 3]! * 4, t));
      if (kind === "groove") {
        add(buffer, bt, 0.3, b % 2 === 0 ? 0.28 : 0, (t) => env(t, 0.003, 0.09) * sine(55 + 60 * Math.exp(-t * 30), t));
        add(buffer, bt + beat / 2, 0.08, 0.05, () => noise() * env(0.01, 0.001, 0.02));
        add(buffer, bt, 0.4, 0.06, (t) => env(t, 0.01, 0.2) * sine(chord[b % 3]! * 2, t));
      }
      if (kind === "pad" && b === 0) add(buffer, bt, beat * 2, 0.035, (t) => env(t, 0.2, 0.8) * sine(chord[2]! * 4, t));
    }
  }
  // Fade the last 300 ms into the first, so the loop has no click.
  const fade = Math.round(0.3 * RATE);
  for (let i = 0; i < fade; i++) {
    const k = i / fade;
    const j = buffer.length - fade + i;
    buffer[j] = (buffer[j] ?? 0) * (1 - k) + (buffer[i] ?? 0) * k;
  }
  return buffer;
}

export function styleCue(buffer: Float32Array, cue: StyleCue): void {
  switch (cue.kind) {
    case "tick":
      add(buffer, cue.at, 0.08, 0.22, (t) => env(t, 0.001, 0.015) * sine(1900, t));
      break;
    case "type":
      add(buffer, cue.at, 0.04, 0.08, (t) => env(t, 0.001, 0.006) * noise());
      break;
    case "pop":
      add(buffer, cue.at, 0.18, 0.3, (t) => env(t, 0.002, 0.05) * sine(420 + 900 * Math.exp(-t * 40), t));
      break;
    case "whoosh":
      add(buffer, cue.at - 0.25, 0.55, 0.12, (t) => Math.sin(Math.PI * Math.min(1, t / 0.55)) * noise());
      break;
    case "thud":
      add(buffer, cue.at, 0.35, 0.45, (t) => env(t, 0.002, 0.08) * sine(70 + 50 * Math.exp(-t * 25), t));
      break;
    case "chime":
      add(buffer, cue.at, 1.6, 0.16, (t) => env(t, 0.004, 0.5) * (sine(880, t) + 0.5 * sine(1320, t) + 0.25 * sine(1760, t)));
      break;
    case "slide": {
      // A sheet of paper sliding over another: a soft, airy swish.
      const hiss = filtered(0.25);
      add(buffer, cue.at - 0.18, 0.42, 0.16, (t) => Math.sin(Math.PI * Math.min(1, t / 0.42)) ** 2 * hiss());
      break;
    }
    case "slap": {
      // Paper touching down: a short dry crack and a soft low knock.
      const crack = filtered(0.6);
      add(buffer, cue.at, 0.07, 0.1, (t) => env(t, 0.001, 0.012) * crack());
      add(buffer, cue.at, 0.12, 0.08, (t) => env(t, 0.002, 0.03) * sine(140, t));
      break;
    }
    case "marker": {
      // Felt marker on paper: a rough, scratchy rasp with a stroke's rhythm.
      const rasp = filtered(0.45);
      add(buffer, cue.at, 0.42, 0.045, (t) => (0.6 + 0.4 * Math.sin(2 * Math.PI * 22 * t)) * Math.sin(Math.PI * Math.min(1, t / 0.42)) * rasp());
      break;
    }
    case "highlight": {
      const swipe = filtered(0.18);
      add(buffer, cue.at, 0.34, 0.07, (t) => Math.sin(Math.PI * Math.min(1, t / 0.34)) * swipe());
      break;
    }
    case "tape": {
      // A strip of tape torn and pressed: crackle, then a press.
      const tear = filtered(0.7);
      add(buffer, cue.at - 0.08, 0.2, 0.07, (t) => (noise() > 0.2 ? 1 : 0.2) * Math.sin(Math.PI * Math.min(1, t / 0.2)) * tear());
      add(buffer, cue.at + 0.1, 0.05, 0.05, (t) => env(t, 0.001, 0.01) * noise());
      break;
    }
    case "pin":
      add(buffer, cue.at, 0.03, 0.06, (t) => env(t, 0.0005, 0.006) * sine(2600, t));
      break;
    case "stamp": {
      // A rubber stamp slammed on a desk: a heavy wooden thump with a slap on top.
      const body = filtered(0.35);
      add(buffer, cue.at, 0.5, 0.6, (t) => env(t, 0.002, 0.09) * sine(62 + 70 * Math.exp(-t * 30), t));
      add(buffer, cue.at, 0.08, 0.2, (t) => env(t, 0.001, 0.018) * body());
      break;
    }
    case "thunder": {
      // Distant thunder: a dark rumble that rolls in and out.
      const rumble = filtered(0.012);
      add(buffer, cue.at, 3, 2.4, (t) => env(t, 0.08, 0.9) * (0.7 + 0.3 * Math.sin(2 * Math.PI * 3.1 * t) * Math.sin(2 * Math.PI * 0.9 * t)) * rumble());
      break;
    }
    case "drum":
      // The end: one low drum, long.
      add(buffer, cue.at, 2.2, 0.5, (t) => env(t, 0.004, 0.55) * sine(46 + 40 * Math.exp(-t * 12), t));
      break;
  }
}

export function styleTrack(kind: StyleBed, seconds: number, cues: StyleCue[]): Float32Array {
  const buffer = styleBed(kind, seconds);
  for (const cue of cues) styleCue(buffer, cue);
  return buffer;
}
