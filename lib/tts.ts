export interface WalkthroughScene {
  id: string;
  step: string;
  label: string;
  headlineStart: string;
  headlineEmphasis: string;
  subtitle: string;
  narration: string;
  fallbackDurationMs: number;
}

export const WALKTHROUGH_SCENES: ReadonlyArray<WalkthroughScene> = [
  {
    id: "scene-1",
    step: "01",
    label: "Copy your address",
    headlineStart: "One private address,",
    headlineEmphasis: "made just for you.",
    subtitle:
      "Start in Email & Setup and copy your personal Apply Radar forwarding address.",
    narration:
      "Speak in a calm, warm, reassuring editorial tone: Connecting your inbox takes less than a minute. Start right here in Email Setup and copy your private Apply Radar forwarding address.",
    fallbackDurationMs: 7000,
  },
  {
    id: "scene-2",
    step: "02",
    label: "Add in Gmail",
    headlineStart: "Open Gmail settings,",
    headlineEmphasis: "paste once.",
    subtitle:
      "Go to Gmail → Settings → See all settings → Forwarding and POP/IMAP → Add a forwarding address.",
    narration:
      "Speak in a calm, warm, reassuring editorial tone: Open Gmail in your browser, open See all settings, and go to Forwarding and POP IMAP. Click Add a forwarding address, paste your Apply Radar address, and press Next.",
    fallbackDurationMs: 8500,
  },
  {
    id: "scene-3",
    step: "03",
    label: "Confirm code",
    headlineStart: "Verification arrives",
    headlineEmphasis: "right inside the app.",
    subtitle:
      "Google sends a confirmation email. Apply Radar catches it immediately and reveals your 9-digit code and confirmation link.",
    narration:
      "Speak in a calm, warm, reassuring editorial tone: Google sends a confirmation email to verify that address. Apply Radar catches it automatically and shows both your nine digit code and confirmation link right on this page.",
    fallbackDurationMs: 8500,
  },
  {
    id: "scene-4",
    step: "04",
    label: "Filter job mail",
    headlineStart: "Personal mail stays",
    headlineEmphasis: "completely private.",
    subtitle:
      "Create a quick Gmail filter for job keywords (application, interview, offer) and select Forward it.",
    narration:
      "Speak in a calm, warm, reassuring editorial tone: For complete privacy, create a quick Gmail filter for job keywords like application, interview, or offer, and choose Forward it. Your personal emails never leave your inbox.",
    fallbackDurationMs: 8500,
  },
  {
    id: "scene-5",
    step: "05",
    label: "Auto-tracked",
    headlineStart: "Every reply,",
    headlineEmphasis: "clearly in focus.",
    subtitle:
      "Forwarded confirmations, interviews, and offers update your tracker, schedule 14-day nudges, and prepare your interview brief.",
    narration:
      "Speak in a calm, warm, reassuring editorial tone: From that moment on, every job reply updates your tracker automatically, sets a gentle fourteen day follow-up reminder, and prepares your interview brief. Apply Radar. Clarity, for every step ahead.",
    fallbackDurationMs: 9500,
  },
];

export function pcmToWav(
  pcmBytes: Buffer,
  sampleRate = 24000,
  numChannels = 1,
  bitsPerSample = 16,
): Buffer {
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const dataSize = pcmBytes.length;
  const header = Buffer.alloc(44);

  header.write("RIFF", 0, "ascii");
  header.writeUInt32LE(36 + dataSize, 4);
  header.write("WAVE", 8, "ascii");
  header.write("fmt ", 12, "ascii");
  header.writeUInt32LE(16, 16); // PCM fmt chunk size
  header.writeUInt16LE(1, 20); // AudioFormat = 1 (PCM)
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write("data", 36, "ascii");
  header.writeUInt32LE(dataSize, 40);

  return Buffer.concat([header, pcmBytes]);
}

const audioCache = new Map<number, Buffer>();

export async function synthesizeSceneWav(
  sceneIndex: number,
  apiKey: string,
  voiceName = "Charon",
): Promise<Buffer> {
  const cached = audioCache.get(sceneIndex);
  if (cached) return cached;

  const scene = WALKTHROUGH_SCENES[sceneIndex];
  if (!scene) {
    throw new Error(`Invalid walkthrough scene index: ${sceneIndex}`);
  }

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: scene.narration }] }],
        generationConfig: {
          responseModalities: ["AUDIO"],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName },
            },
          },
        },
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(25_000),
    },
  );

  if (!response.ok) {
    const details = await response.text();
    throw new Error(`Gemini TTS failed (${response.status}): ${details}`);
  }

  const payload = (await response.json()) as {
    candidates?: Array<{
      content?: {
        parts?: Array<{
          inlineData?: { mimeType?: string; data?: string };
        }>;
      };
    }>;
  };

  const inline = payload.candidates?.[0]?.content?.parts?.[0]?.inlineData;
  if (!inline?.data) {
    throw new Error("Gemini TTS response did not include audio data.");
  }

  const rawBytes = Buffer.from(inline.data, "base64");
  const rateMatch = inline.mimeType?.match(/rate=(\d+)/i);
  const sampleRate = rateMatch ? Number(rateMatch[1]) : 24000;
  const wavBuffer = inline.mimeType?.toLowerCase().includes("wav")
    ? rawBytes
    : pcmToWav(rawBytes, sampleRate);

  audioCache.set(sceneIndex, wavBuffer);
  return wavBuffer;
}
