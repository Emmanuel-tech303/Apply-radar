import { describe, expect, it } from "vitest";
import { pcmToWav, WALKTHROUGH_SCENES } from "@/lib/tts";

describe("Gemini TTS walkthrough helpers", () => {
  it("defines 5 detailed narrated walkthrough scenes", () => {
    expect(WALKTHROUGH_SCENES).toHaveLength(5);
    for (const scene of WALKTHROUGH_SCENES) {
      expect(scene.narration.length).toBeGreaterThan(40);
      expect(scene.subtitle.length).toBeGreaterThan(20);
    }
  });

  it("wraps raw 24kHz 16-bit mono PCM bytes with a valid RIFF/WAVE header", () => {
    const pcm = Buffer.alloc(4800, 1);
    const wav = pcmToWav(pcm, 24000, 1, 16);
    expect(wav.length).toBe(44 + pcm.length);
    expect(wav.subarray(0, 4).toString("ascii")).toBe("RIFF");
    expect(wav.subarray(8, 12).toString("ascii")).toBe("WAVE");
    expect(wav.subarray(12, 16).toString("ascii")).toBe("fmt ");
    expect(wav.readUInt16LE(20)).toBe(1); // PCM
    expect(wav.readUInt16LE(22)).toBe(1); // Mono
    expect(wav.readUInt32LE(24)).toBe(24000); // Sample rate
    expect(wav.readUInt32LE(40)).toBe(pcm.length); // Data chunk size
  });
});
