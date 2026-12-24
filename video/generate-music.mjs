import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.join(__dirname, "out");

function writeStereoWav(left, right, sampleRate, outPath) {
  const numSamples = left.length;
  const dataSize = numSamples * 4; // 2 channels * 2 bytes (16-bit)
  const buf = Buffer.alloc(44 + dataSize);

  buf.write("RIFF", 0, "ascii");
  buf.writeUInt32LE(36 + dataSize, 4);
  buf.write("WAVE", 8, "ascii");
  buf.write("fmt ", 12, "ascii");
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20); // PCM
  buf.writeUInt16LE(2, 22); // Stereo
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(sampleRate * 4, 28);
  buf.writeUInt16LE(4, 32);
  buf.writeUInt16LE(16, 34);
  buf.write("data", 36, "ascii");
  buf.writeUInt32LE(dataSize, 40);

  let offset = 44;
  for (let i = 0; i < numSamples; i++) {
    const l = Math.max(-1, Math.min(1, left[i]));
    const r = Math.max(-1, Math.min(1, right[i]));
    buf.writeInt16LE(Math.round(l * 32767), offset);
    buf.writeInt16LE(Math.round(r * 32767), offset + 2);
    offset += 4;
  }

  fs.writeFileSync(outPath, buf);
}

// Warm felt-piano / soft Rhodes note synthesis into stereo buffers
function addFeltNote(left, right, sampleRate, startSec, durSec, freq, amp, pan = 0) {
  const startIdx = Math.floor(startSec * sampleRate);
  const len = Math.floor(durSec * sampleRate);
  const attack = 0.045;
  const panL = Math.cos(((pan + 1) * Math.PI) / 4);
  const panR = Math.sin(((pan + 1) * Math.PI) / 4);

  for (let i = 0; i < len; i++) {
    const idx = startIdx + i;
    if (idx >= left.length) break;
    const t = i / sampleRate;

    // Gentle felt-piano envelope: soft attack, warm natural decay, smooth tail release
    const atk = t < attack ? t / attack : 1;
    const decay = Math.exp(-t * 0.72);
    const tailFade = t > durSec - 0.5 ? Math.max(0, (durSec - t) / 0.5) : 1;
    const env = atk * decay * tailFade;

    // Soft fundamental + warm 2nd harmonic + delicate 3rd harmonic (decays faster)
    const f1 = Math.sin(2 * Math.PI * freq * t);
    const f2 = 0.22 * Math.sin(2 * Math.PI * freq * 2 * t) * Math.exp(-t * 1.4);
    const f3 = 0.06 * Math.sin(2 * Math.PI * freq * 3 * t) * Math.exp(-t * 2.6);
    const shimmer = 0.08 * Math.sin(2 * Math.PI * (freq * 1.0018) * t);

    const sample = (f1 + f2 + f3 + shimmer) * env * amp;
    left[idx] += sample * panL;
    right[idx] += sample * panR;
  }
}

// Very soft warm stereo pad underneath chords
function addWarmPad(left, right, sampleRate, startSec, durSec, freqs, amp) {
  const startIdx = Math.floor(startSec * sampleRate);
  const len = Math.floor(durSec * sampleRate);
  for (let i = 0; i < len; i++) {
    const idx = startIdx + i;
    if (idx >= left.length) break;
    const t = i / sampleRate;
    const fadeIn = Math.min(1, t / 1.4);
    const fadeOut = Math.min(1, Math.max(0, (durSec - t) / 1.6));
    const env = fadeIn * fadeOut * amp;

    let sl = 0;
    let sr = 0;
    for (let n = 0; n < freqs.length; n++) {
      const f = freqs[n];
      sl += Math.sin(2 * Math.PI * f * t);
      sr += Math.sin(2 * Math.PI * (f * 1.0022) * t + n * 0.7);
    }
    const norm = env / freqs.length;
    left[idx] += sl * norm;
    right[idx] += sr * norm;
  }
}

function main() {
  const manifestPath = path.join(outDir, "manifest.json");
  if (!fs.existsSync(manifestPath)) {
    throw new Error("manifest.json not found. Run generate-tts.mjs first.");
  }
  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  const totalSec = manifest.totalDurationSec + 0.5;
  const sampleRate = 44100;
  const totalSamples = Math.ceil(totalSec * sampleRate);

  const left = new Float32Array(totalSamples);
  const right = new Float32Array(totalSamples);

  // Calm editorial progression: Fmaj9 -> Cmaj9 -> Dm9 -> Bbmaj7 (warm, hopeful, unhurried)
  const progression = [
    {
      pad: [174.61, 220.0, 261.63, 329.63], // F3 A3 C4 E4
      arp: [261.63, 329.63, 392.0, 440.0], // C4 E4 G4 A4
    },
    {
      pad: [130.81, 196.0, 246.94, 293.66], // C3 G3 B3 D4
      arp: [246.94, 293.66, 329.63, 392.0], // B3 D4 E4 G4
    },
    {
      pad: [146.83, 220.0, 261.63, 329.63], // D3 A3 C4 E4
      arp: [261.63, 329.63, 349.23, 440.0], // C4 E4 F4 A4
    },
    {
      pad: [116.54, 174.61, 220.0, 293.66], // Bb2 F3 A3 D4
      arp: [220.0, 261.63, 293.66, 349.23], // A3 C4 D4 F4
    },
  ];

  const barSec = 4.4;
  let barIdx = 0;
  for (let t = 0; t < totalSec; t += barSec) {
    const chord = progression[barIdx % progression.length];
    const barDur = Math.min(barSec + 0.6, totalSec - t);

    // Warm low-mid pad bed
    addWarmPad(left, right, sampleRate, t, barDur, chord.pad, 0.16);

    // Gentle felt-piano root + staggered arpeggio notes
    addFeltNote(left, right, sampleRate, t, 3.8, chord.pad[0], 0.24, -0.2);
    chord.arp.forEach((freq, idx) => {
      const noteStart = t + 0.35 + idx * 0.95;
      if (noteStart < totalSec - 0.5) {
        const pan = idx % 2 === 0 ? -0.35 : 0.35;
        addFeltNote(left, right, sampleRate, noteStart, 2.9, freq, 0.16, pan);
      }
    });

    barIdx += 1;
  }

  // Smooth global fade-in (1.4s) & fade-out (2.6s) + gentle soft-clip saturation
  const fadeInSamples = Math.floor(1.4 * sampleRate);
  const fadeOutSamples = Math.floor(2.6 * sampleRate);
  for (let i = 0; i < totalSamples; i++) {
    let g = 1;
    if (i < fadeInSamples) g *= i / fadeInSamples;
    if (i > totalSamples - fadeOutSamples) {
      g *= Math.max(0, (totalSamples - i) / fadeOutSamples);
    }
    left[i] = Math.tanh(left[i] * g * 1.15) * 0.85;
    right[i] = Math.tanh(right[i] * g * 1.15) * 0.85;
  }

  const outPath = path.join(outDir, "music.wav");
  writeStereoWav(left, right, sampleRate, outPath);
  console.log(`[Music] Generated warm ambient piano (${totalSec.toFixed(1)}s) -> ${outPath}`);
}

main();
