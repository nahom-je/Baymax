import { NextResponse } from "next/server";
import { getAssistantConfig } from "@/lib/config";

export async function POST(request) {
  try {
    const { text, voiceId: clientVoiceId } = await request.json();
    const config = getAssistantConfig();
    const apiKey = process.env.ELEVENLABS_API_KEY;
    const voiceId =
      clientVoiceId ||
      config.voice?.voiceId ||
      process.env.ELEVENLABS_VOICE_ID ||
      "VR6AewrSTuXS7N6iVf6B";
    const modelId =
      config.voice?.multilingual !== false
        ? "eleven_multilingual_v2"
        : "eleven_monolingual_v1"; 

    if (!apiKey) {
      console.warn("[ElevenLabs] API Key missing, falling back to browser synthesis");
      return NextResponse.json({ error: "No API Key" }, { status: 400 });
    }

    // Strip emojis
    const cleanText = text
      .replace(/([\u2700-\u27BF]|[\uE000-\uF8FF]|\uD83C[\uDC00-\uDFFF]|\uD83D[\uDC00-\uDFFF]|[\u2011-\u26FF]|\uD83E[\uDD10-\uDDFF])/g, "")
      .trim();

    const response = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`,
      {
        method: "POST",
        headers: {
          "xi-api-key": apiKey,
          "Content-Type": "application/json",
          "accept": "audio/mpeg",
        },
        body: JSON.stringify({
          text: cleanText,
          model_id: modelId,
          voice_settings: {
            stability: 0.85, // More stable, smoother delivery
            similarity_boost: 0.8, // Clearer, more natural
            style_exaggeration: 0.0, // Keeping it clean and robotic-leaning as requested
          },
        }),
      }
    );

    if (!response.ok) {
      const err = await response.text();
      console.error("[ElevenLabs] API Error:", err);
      return NextResponse.json({ error: "API Error" }, { status: response.status });
    }

    const audioBuffer = await response.arrayBuffer();
    
    return new Response(audioBuffer, {
      headers: {
        "Content-Type": "audio/mpeg",
      },
    });
  } catch (error) {
    console.error("[ElevenLabs] Fatal Error:", error);
    return NextResponse.json({ error: "Internal Error" }, { status: 500 });
  }
}
