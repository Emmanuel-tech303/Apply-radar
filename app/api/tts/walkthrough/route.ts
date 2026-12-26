import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { checkRateLimit } from "@/lib/rate-limit";
import { synthesizeSceneWav, WALKTHROUGH_SCENES } from "@/lib/tts";

export async function GET(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const limit = checkRateLimit(`tts:${session.user.id}`, 12, 10 * 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } },
    );
  }
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return NextResponse.json(
      { error: "Gemini TTS is not configured." },
      { status: 503 },
    );
  }

  const rawScene = new URL(request.url).searchParams.get("scene");
  const sceneIndex = Number(rawScene);
  if (
    rawScene === null ||
    !Number.isInteger(sceneIndex) ||
    sceneIndex < 0 ||
    sceneIndex >= WALKTHROUGH_SCENES.length
  ) {
    return NextResponse.json(
      { error: "Invalid scene index." },
      { status: 400 },
    );
  }

  try {
    const wav = await synthesizeSceneWav(sceneIndex, apiKey);
    return new NextResponse(new Uint8Array(wav), {
      status: 200,
      headers: {
        "Content-Type": "audio/wav",
        "Content-Length": String(wav.length),
        "Cache-Control": "public, max-age=86400, s-maxage=86400",
      },
    });
  } catch (error) {
    console.error("Walkthrough TTS synthesis failed", error);
    return NextResponse.json(
      { error: "Unable to generate walkthrough narration right now." },
      { status: 502 },
    );
  }
}
