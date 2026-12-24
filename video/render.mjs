import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright-core";
import ffmpegPath from "ffmpeg-static";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const outDir = path.join(__dirname, "out");
const publicVideoDir = path.join(rootDir, "public", "videos");
fs.mkdirSync(publicVideoDir, { recursive: true });

function findBrowserExecutable() {
  const candidates = [
    process.env.CHROME_PATH,
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
  ].filter(Boolean);
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) return candidate;
  }
  throw new Error("Could not find Chrome or Edge executable on this machine.");
}

async function main() {
  const manifestPath = path.join(outDir, "manifest.json");
  const narrationPath = path.join(outDir, "narration.wav");
  if (!fs.existsSync(manifestPath) || !fs.existsSync(narrationPath)) {
    throw new Error("Run `node generate-tts.mjs` first to generate narration.wav and manifest.json.");
  }

  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  const { fps, width, height, totalDurationSec } = manifest;
  const totalFrames = Math.ceil(totalDurationSec * fps);
  const outputMp4 = path.join(publicVideoDir, "connect-email-guide.mp4");

  console.log(
    `[Render] Capturing ${totalFrames} frames (${totalDurationSec}s @ ${fps}fps, ${width}x${height})...`,
  );

  const executablePath = findBrowserExecutable();
  const browser = await chromium.launch({
    executablePath,
    headless: true,
    args: ["--no-sandbox", "--disable-gpu-sandbox"],
  });

  const page = await browser.newPage({
    viewport: { width, height },
    deviceScaleFactor: 1,
  });

  const sceneUrl = pathToFileURL(path.join(__dirname, "scene.html")).href;
  await page.goto(sceneUrl, { waitUntil: "networkidle" });
  await page.evaluate(async () => {
    await document.fonts.ready;
  });
  await page.evaluate((m) => window.initTimeline(m), manifest);

  // Pipe JPEG frames directly into FFmpeg alongside the Gemini TTS narration WAV
  const ffmpeg = spawn(
    ffmpegPath,
    [
      "-y",
      "-f",
      "image2pipe",
      "-vcodec",
      "mjpeg",
      "-r",
      String(fps),
      "-i",
      "pipe:0",
      "-i",
      narrationPath,
      "-c:v",
      "libx264",
      "-preset",
      "medium",
      "-crf",
      "21",
      "-pix_fmt",
      "yuv420p",
      "-c:a",
      "aac",
      "-b:a",
      "128k",
      "-ar",
      "44100",
      "-movflags",
      "+faststart",
      "-shortest",
      outputMp4,
    ],
    { stdio: ["pipe", "inherit", "pipe"] },
  );

  let ffmpegStderr = "";
  ffmpeg.stderr.on("data", (chunk) => {
    ffmpegStderr += chunk.toString();
  });

  const ffmpegDone = new Promise((resolve, reject) => {
    ffmpeg.on("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`FFmpeg exited with code ${code}:\n${ffmpegStderr.slice(-1000)}`));
    });
  });

  for (let frame = 0; frame < totalFrames; frame++) {
    const t = frame / fps;
    await page.evaluate((sec) => window.seekTo(sec), t);
    const buffer = await page.screenshot({ type: "jpeg", quality: 92 });
    if (!ffmpeg.stdin.write(buffer)) {
      await new Promise((r) => ffmpeg.stdin.once("drain", r));
    }
    if (frame % 150 === 0 || frame === totalFrames - 1) {
      const pct = Math.round(((frame + 1) / totalFrames) * 100);
      console.log(`[Render] Frame ${frame + 1}/${totalFrames} (${pct}%)`);
    }
  }

  ffmpeg.stdin.end();
  await ffmpegDone;
  await browser.close();

  // Save clean public chapter manifest for the modal video player
  const chapters = {
    totalDurationSec,
    scenes: manifest.scenes.map((s) => ({
      id: s.id,
      step: s.step,
      title: s.title,
      caption: s.caption,
      startSec: s.startSec,
      endSec: s.endSec,
    })),
  };
  fs.writeFileSync(
    path.join(publicVideoDir, "connect-email-chapters.json"),
    JSON.stringify(chapters, null, 2),
  );

  const sizeMb = (fs.statSync(outputMp4).size / (1024 * 1024)).toFixed(2);
  console.log(`[Render] Done! Rendered ${outputMp4} (${sizeMb} MB)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
