import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const outAudioDir = path.join(__dirname, "out", "audio");
fs.mkdirSync(outAudioDir, { recursive: true });

function readEnvKey() {
  if (process.env.GEMINI_API_KEY) return process.env.GEMINI_API_KEY.trim();
  const envPath = path.join(rootDir, ".env.local");
  if (!fs.existsSync(envPath)) return "";
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const match = line.match(/^\s*GEMINI_API_KEY\s*=\s*(.+?)\s*$/);
    if (match) return match[1].replace(/^["']|["']$/g, "");
  }
  return "";
}

function pcmToWav(pcmBytes, sampleRate = 24000, numChannels = 1, bitsPerSample = 16) {
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const dataSize = pcmBytes.length;
  const header = Buffer.alloc(44);
  header.write("RIFF", 0, "ascii");
  header.writeUInt32LE(36 + dataSize, 4);
  header.write("WAVE", 8, "ascii");
  header.write("fmt ", 12, "ascii");
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write("data", 36, "ascii");
  header.writeUInt32LE(dataSize, 40);
  return Buffer.concat([header, pcmBytes]);
}

async function synthesizePcm(text, apiKey, voiceName = "Charon") {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent?key=${encodeURIComponent(apiKey)}`;
  for (let attempt = 1; attempt <= 4; attempt++) {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text }] }],
        generationConfig: {
          responseModalities: ["AUDIO"],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName },
            },
          },
        },
      }),
    });
    if (res.status === 429 && attempt < 4) {
      const bodyText = await res.text();
      const match = bodyText.match(/retry in\s+([\d.]+)s/i);
      const waitSec = Math.ceil(Number(match?.[1] ?? 25)) + 3;
      console.log(`[TTS] Rate limited (3 RPM free tier). Waiting ${waitSec}s before retry ${attempt + 1}...`);
      await new Promise((r) => setTimeout(r, waitSec * 1000));
      continue;
    }
    if (!res.ok) {
      throw new Error(`Gemini TTS failed (${res.status}): ${await res.text()}`);
    }
    const json = await res.json();
    const inline = json?.candidates?.[0]?.content?.parts?.[0]?.inlineData;
    if (!inline?.data) {
      throw new Error("Gemini TTS response missing inline audio data.");
    }
    const pcm = Buffer.from(inline.data, "base64");
    const rateMatch = inline.mimeType?.match(/rate=(\d+)/i);
    const sampleRate = rateMatch ? Number(rateMatch[1]) : 24000;
    return { pcm, sampleRate };
  }
  throw new Error("Gemini TTS exhausted retries.");
}

async function main() {
  const apiKey = readEnvKey();
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY not found in environment or ../.env.local");
  }

  const scenes = JSON.parse(
    fs.readFileSync(path.join(__dirname, "script.json"), "utf8"),
  );

  const sampleRate = 24000;
  const bytesPerSecond = sampleRate * 2; // 16-bit mono
  const leadInSec = 0.5;
  const gapSec = 0.7;
  const tailSec = 1.0;

  const pcmChunks = [Buffer.alloc(Math.round(leadInSec * bytesPerSecond))];
  let cursorSec = leadInSec;
  const manifestScenes = [];

  for (let i = 0; i < scenes.length; i++) {
    const scene = scenes[i];
    const wavPath = path.join(outAudioDir, `scene-${i + 1}.wav`);
    const pcmPath = path.join(outAudioDir, `scene-${i + 1}.pcm`);

    let pcm;
    if (fs.existsSync(pcmPath) && fs.statSync(pcmPath).size > 1000) {
      console.log(`[TTS] Reusing cached ${scene.step} (${scene.id})`);
      pcm = fs.readFileSync(pcmPath);
    } else {
      console.log(`[TTS] Synthesizing ${scene.step} (${scene.id})...`);
      const result = await synthesizePcm(scene.narration, apiKey, "Charon");
      pcm = result.pcm;
      fs.writeFileSync(pcmPath, pcm);
      fs.writeFileSync(wavPath, pcmToWav(pcm, result.sampleRate));
    }

    const speechDuration = pcm.length / bytesPerSecond;
    const sceneDuration = speechDuration + (i < scenes.length - 1 ? gapSec : tailSec);
    manifestScenes.push({
      ...scene,
      startSec: Number(cursorSec.toFixed(3)),
      speechDurationSec: Number(speechDuration.toFixed(3)),
      durationSec: Number(sceneDuration.toFixed(3)),
      endSec: Number((cursorSec + sceneDuration).toFixed(3)),
    });

    pcmChunks.push(pcm);
    const padSec = i < scenes.length - 1 ? gapSec : tailSec;
    pcmChunks.push(Buffer.alloc(Math.round(padSec * bytesPerSecond)));
    cursorSec += sceneDuration;
  }

  const combinedPcm = Buffer.concat(pcmChunks);
  const fullNarrationPath = path.join(__dirname, "out", "narration.wav");
  fs.writeFileSync(fullNarrationPath, pcmToWav(combinedPcm, sampleRate));

  const manifest = {
    fps: 30,
    width: 1280,
    height: 720,
    totalDurationSec: Number(cursorSec.toFixed(3)),
    scenes: manifestScenes,
  };
  fs.writeFileSync(
    path.join(__dirname, "out", "manifest.json"),
    JSON.stringify(manifest, null, 2),
  );
  console.log(
    `[TTS] Done! Full narration: ${manifest.totalDurationSec}s (${scenes.length} scenes) -> ${fullNarrationPath}`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
