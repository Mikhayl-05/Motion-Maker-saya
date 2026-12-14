import fs from 'node:fs';
import path from 'node:path';

/**
 * Deterministic procedural DSP audio synthesizer for OijiStudio_Promo_9x16.
 * Generates a 20.00-second stereo 48kHz 16-bit PCM WAV file synced to the 5 scenes:
 *   0.0s -  4.0s : Scene 01 Atmospheric Intro (sub pulse + deep shimmer pad)
 *   4.0s -  8.0s : Scene 02 Brand Reveal (crystalline FM chime + harmonic swell)
 *   8.0s - 13.0s : Scene 03 Creative Capabilities (rhythmic arpeggio + 3 accents at 8.4s, 9.9s, 11.4s)
 *  13.0s - 17.0s : Scene 04 Brand Statement (cinematic chord resolution + deep sub drop)
 *  17.0s - 20.0s : Scene 05 Final Brand Frame (ethereal sustained purple tail + fade out)
 */

const SAMPLE_RATE = 48000;
const DURATION_SEC = 20;
const TOTAL_SAMPLES = SAMPLE_RATE * DURATION_SEC;
const NUM_CHANNELS = 2;

function createRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

// MIDI note to Hz
function mtof(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// Simple deterministic low-pass state-variable filter per channel
class OnePoleLP {
  private y = 0;
  process(x: number, cutoffHz: number): number {
    const dt = 1 / SAMPLE_RATE;
    const rc = 1 / (2 * Math.PI * Math.max(20, cutoffHz));
    const alpha = dt / (rc + dt);
    this.y = this.y + alpha * (x - this.y);
    return this.y;
  }
}

export function synthesizeStudioAudio(outputPath: string): void {
  const left = new Float32Array(TOTAL_SAMPLES);
  const right = new Float32Array(TOTAL_SAMPLES);
  const rand = createRng(0x011570d1);

  const lpL = new OnePoleLP();
  const lpR = new OnePoleLP();

  // Pre-generate deterministic noise buffer for risers & air texture
  const noiseBuf = new Float32Array(TOTAL_SAMPLES);
  for (let i = 0; i < TOTAL_SAMPLES; i++) {
    noiseBuf[i] = rand() * 2 - 1;
  }

  // Chord progression in F# minor / Dmaj7 / E6 / C#m9 (cinematic nocturnal)
  const chords = [
    {start: 0, end: 4, notes: [42, 49, 54, 57, 61, 64]}, // F#m7
    {start: 4, end: 8, notes: [38, 45, 50, 57, 61, 66]}, // Dmaj9
    {start: 8, end: 13, notes: [40, 47, 52, 59, 64, 68]}, // Eadd9
    {start: 13, end: 17, notes: [37, 44, 49, 56, 59, 63]}, // C#m9
    {start: 17, end: 20, notes: [42, 49, 54, 61, 66, 68]}, // F#m9 resolution
  ];

  // Transition impact timestamps (in seconds)
  const impacts = [0.08, 4.0, 8.0, 13.0, 17.0];

  // FM chime hits synced to typography beats
  const chimes: Array<{t: number; freq: number; dur: number; amp: number; pan: number}> = [
    {t: 0.55, freq: mtof(78), dur: 2.2, amp: 0.14, pan: -0.2}, // Intro phrase
    {t: 4.15, freq: mtof(74), dur: 2.6, amp: 0.2, pan: 0.0}, // Brand reveal
    {t: 4.45, freq: mtof(81), dur: 2.4, amp: 0.15, pan: 0.25},
    {t: 8.35, freq: mtof(76), dur: 1.4, amp: 0.16, pan: -0.35}, // DESIGN.
    {t: 9.95, freq: mtof(80), dur: 1.4, amp: 0.16, pan: 0.0}, // CREATE.
    {t: 11.55, freq: mtof(83), dur: 1.6, amp: 0.18, pan: 0.35}, // INNOVATE.
    {t: 13.15, freq: mtof(73), dur: 2.8, amp: 0.2, pan: -0.15}, // Statement
    {t: 17.15, freq: mtof(78), dur: 2.8, amp: 0.22, pan: 0.0}, // Outro
    {t: 17.45, freq: mtof(85), dur: 2.5, amp: 0.14, pan: 0.2},
  ];

  // Arpeggio pulses during Scene 03 (8s - 13s)
  const arpNotes = [64, 68, 71, 76, 71, 68, 64, 59];

  // Phase accumulators for continuous pad & sub
  const padPhases = new Float64Array(12);

  for (let i = 0; i < TOTAL_SAMPLES; i++) {
    const t = i / SAMPLE_RATE;

    // Master fade-in (0.25s) and fade-out (18.4s -> 20.0s)
    const masterEnv =
      smoothstep(0, 0.25, t) * (1 - smoothstep(18.5, 19.95, t));

    // Find active chord
    let activeChord = chords[0];
    for (const c of chords) {
      if (t >= c.start && t < c.end) {
        activeChord = c;
        break;
      }
    }

    // 1. Warm evolving analog pad
    let padL = 0;
    let padR = 0;
    const localPadT = t - activeChord.start;
    const padAttack = smoothstep(0, 0.45, localPadT);
    const lfo = 0.5 + 0.5 * Math.sin(2 * Math.PI * 0.22 * t);

    for (let n = 0; n < activeChord.notes.length; n++) {
      const f = mtof(activeChord.notes[n]);
      const detune = n % 2 === 0 ? 1.0022 : 0.9978;
      padPhases[n * 2] += (2 * Math.PI * f) / SAMPLE_RATE;
      padPhases[n * 2 + 1] += (2 * Math.PI * f * detune) / SAMPLE_RATE;

      // Soft saw-like harmonic stack (fundamental + 2nd + subtle 3rd)
      const oscA =
        Math.sin(padPhases[n * 2]) * 0.65 +
        Math.sin(padPhases[n * 2] * 2) * 0.22 +
        Math.sin(padPhases[n * 2] * 3) * 0.08;
      const oscB =
        Math.sin(padPhases[n * 2 + 1]) * 0.65 +
        Math.sin(padPhases[n * 2 + 1] * 2) * 0.22 +
        Math.sin(padPhases[n * 2 + 1] * 3) * 0.08;

      const pan = (n / (activeChord.notes.length - 1)) * 2 - 1;
      const gL = Math.cos(((pan + 1) * Math.PI) / 4);
      const gR = Math.sin(((pan + 1) * Math.PI) / 4);
      padL += (oscA * gL + oscB * gR * 0.4) * 0.075;
      padR += (oscB * gR + oscA * gL * 0.4) * 0.075;
    }

    const cutoff = 520 + lfo * 950 + (t >= 8 && t < 17 ? 550 : 0);
    let sampleL = lpL.process(padL * padAttack, cutoff);
    let sampleR = lpR.process(padR * padAttack, cutoff);

    // 2. Deep sub-bass pulse (heartbeat at 120 BPM = 0.5s)
    const subFreq = mtof(activeChord.notes[0] - 12);
    const beatPhase = (t * 2) % 1;
    const subPulse = 0.55 + 0.45 * Math.exp(-beatPhase * 4.5);
    const subWave = Math.sin(2 * Math.PI * subFreq * t) * 0.19 * subPulse;
    sampleL += subWave;
    sampleR += subWave;

    // 3. Scene 03 rhythmic pulse (8.0s - 13.0s)
    if (t >= 8.0 && t < 13.0) {
      const stepSec = 0.25; // 16th/8th feel at 120 BPM
      const localT = t - 8.0;
      const stepIdx = Math.floor(localT / stepSec);
      const stepOffset = localT - stepIdx * stepSec;
      const arpEnv = Math.exp(-stepOffset * 11) * smoothstep(0, 0.008, stepOffset);
      const noteFreq = mtof(arpNotes[stepIdx % arpNotes.length]);
      const arpSig =
        (Math.sin(2 * Math.PI * noteFreq * t) * 0.7 +
          Math.sin(2 * Math.PI * noteFreq * 2 * t) * 0.3) *
        arpEnv *
        0.13;
      const pan = Math.sin(stepIdx * 0.9) * 0.55;
      sampleL += arpSig * (0.5 - pan * 0.4);
      sampleR += arpSig * (0.5 + pan * 0.4);
    }

    // 4. Transition risers & sub-impacts
    for (const impT of impacts) {
      const dtImp = t - impT;
      if (dtImp >= 0 && dtImp < 1.2) {
        const dropFreq = 95 * Math.exp(-dtImp * 4.2) + 36;
        const dropEnv = Math.exp(-dtImp * 3.8) * smoothstep(0, 0.015, dtImp);
        const drop = Math.sin(2 * Math.PI * dropFreq * dtImp) * dropEnv * 0.26;
        sampleL += drop;
        sampleR += drop;
      }
      // Subtle pre-transition air riser (-0.65s -> 0s)
      if (impT > 0.5 && t >= impT - 0.65 && t < impT) {
        const riserProgress = (t - (impT - 0.65)) / 0.65;
        const n = noiseBuf[i];
        const riserSig = n * Math.pow(riserProgress, 2.2) * 0.065;
        sampleL += riserSig;
        sampleR += riserSig * 0.95;
      }
    }

    // 5. Crystalline FM chimes
    for (const ch of chimes) {
      const dtCh = t - ch.t;
      if (dtCh >= 0 && dtCh < ch.dur) {
        const env = Math.exp(-dtCh * 2.3) * smoothstep(0, 0.006, dtCh);
        const modIdx = 2.4 * Math.exp(-dtCh * 4.5);
        const mod = Math.sin(2 * Math.PI * ch.freq * 2.0 * dtCh) * modIdx;
        const carrier = Math.sin(2 * Math.PI * ch.freq * dtCh + mod);
        const sig = carrier * env * ch.amp;
        sampleL += sig * (0.5 - ch.pan * 0.45);
        sampleR += sig * (0.5 + ch.pan * 0.45);
      }
    }

    // Soft-clip saturation + master envelope
    left[i] = Math.tanh(sampleL * masterEnv * 1.15) * 0.92;
    right[i] = Math.tanh(sampleR * masterEnv * 1.15) * 0.92;
  }

  // Write stereo 16-bit PCM WAV
  const dataBytes = TOTAL_SAMPLES * NUM_CHANNELS * 2;
  const buffer = Buffer.alloc(44 + dataBytes);

  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + dataBytes, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16); // PCM chunk size
  buffer.writeUInt16LE(1, 20); // PCM format
  buffer.writeUInt16LE(NUM_CHANNELS, 22);
  buffer.writeUInt32LE(SAMPLE_RATE, 24);
  buffer.writeUInt32LE(SAMPLE_RATE * NUM_CHANNELS * 2, 28);
  buffer.writeUInt16LE(NUM_CHANNELS * 2, 32);
  buffer.writeUInt16LE(16, 34); // bits per sample
  buffer.write('data', 36);
  buffer.writeUInt32LE(dataBytes, 40);

  let offset = 44;
  for (let i = 0; i < TOTAL_SAMPLES; i++) {
    const lInt = clamp(Math.round(left[i] * 32767), -32768, 32767);
    const rInt = clamp(Math.round(right[i] * 32767), -32768, 32767);
    buffer.writeInt16LE(lInt, offset);
    buffer.writeInt16LE(rInt, offset + 2);
    offset += 4;
  }

  fs.mkdirSync(path.dirname(outputPath), {recursive: true});
  fs.writeFileSync(outputPath, buffer);
}

// Run when invoked directly
if (process.argv[1] && process.argv[1].endsWith('generate-audio.ts')) {
  const out = path.resolve(process.cwd(), 'public/audio/oijistudio_soundtrack.wav');
  synthesizeStudioAudio(out);
  console.log(`Generated procedural audio: ${out}`);
}
