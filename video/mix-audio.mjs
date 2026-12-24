import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import ffmpegPath from "ffmpeg-static";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const outDir = path.join(__dirname, "out");
const publicVideoDir = path.join(rootDir, "public", "videos");

const videoPath = path.join(publicVideoDir, "connect-email-guide.mp4");
const narrationPath = path.join(outDir, "narration.wav");
const musicPath = path.join(outDir, "music.wav");
const tempOutput = path.join(outDir, "connect-email-guide-mixed.mp4");

if (!fs.existsSync(videoPath)) {
  throw new Error(`Missing rendered video: ${videoPath}`);
}
if (!fs.existsSync(narrationPath) || !fs.existsSync(musicPath)) {
  throw new Error("Missing narration.wav or music.wav in video/out/");
}

// Mix narration + warm ambient piano with real FFmpeg sidechain ducking:
// - Music sits at a gentle -14 dB baseline in pauses, and ducks smoothly another ~12 dB
//   the instant the narrator speaks, with 60ms attack & 450ms natural release!
const filterComplex = [
  "[1:a]aresample=44100,aformat=channel_layouts=stereo,highpass=f=70,volume=1.08,asplit=2[voice][sc]",
  "[2:a]aresample=44100,aformat=channel_layouts=stereo,lowpass=f=4200,volume=0.22[music]",
  "[music][sc]sidechaincompress=threshold=0.015:ratio=8:attack=60:release=480:makeup=1[ducked]",
  "[voice][ducked]amix=inputs=2:duration=first:dropout_transition=2:normalize=0,alimiter=limit=0.95[aout]",
].join(";");

console.log("[Mix] Muxing video with narration + sidechain-ducked ambient piano...");

const res = spawnSync(
  ffmpegPath,
  [
    "-y",
    "-i",
    videoPath,
    "-i",
    narrationPath,
    "-i",
    musicPath,
    "-filter_complex",
    filterComplex,
    "-map",
    "0:v:0",
    "-map",
    "[aout]",
    "-c:v",
    "copy",
    "-c:a",
    "aac",
    "-b:a",
    "160k",
    "-ar",
    "44100",
    "-movflags",
    "+faststart",
    "-shortest",
    tempOutput,
  ],
  { stdio: "inherit" },
);

if (res.status !== 0) {
  throw new Error(`FFmpeg mix exited with code ${res.status}`);
}

fs.copyFileSync(tempOutput, videoPath);
const sizeMb = (fs.statSync(videoPath).size / (1024 * 1024)).toFixed(2);
console.log(`[Mix] Done! Updated ${videoPath} (${sizeMb} MB)`);
