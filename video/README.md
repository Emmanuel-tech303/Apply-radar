# Apply Radar Video Studio

Reproducible pipeline that renders `public/videos/connect-email-guide.mp4` (1280×720, 30fps H.264 + AAC) with real Gemini 2.5 Flash TTS voiceover narration synced to a deterministic GSAP product walkthrough.

## Re-render the explainer video

```bash
cd video
npm install
npm run build
```

- `script.json` — Scene scripts, captions, and Gemini TTS voiceover prompts.
- `generate-tts.mjs` — Calls `gemini-2.5-flash-preview-tts` (using `GEMINI_API_KEY` from `../.env.local`) to synthesize each scene, caches PCM/WAV files in `out/audio/`, and writes exact timings to `out/manifest.json` + `out/narration.wav`.
- `scene.html` — 1280×720 realistic Apply Radar + Gmail browser animation driven by GSAP.
- `render.mjs` — Captures deterministic 30fps frames via `playwright-core` + local Chrome and pipes them with `out/narration.wav` into `ffmpeg-static`, writing `public/videos/connect-email-guide.mp4` and `public/videos/connect-email-chapters.json`.
