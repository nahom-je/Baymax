export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { getAssistantConfig, saveAssistantConfig } from "@/lib/config";

export async function GET() {
  try {
    const config = getAssistantConfig();
    return NextResponse.json({ config });
  } catch (error) {
    return NextResponse.json(
      { error: error.message || "Failed to load config" },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const body = await request.json();
    const updated = saveAssistantConfig(body);
    return NextResponse.json({ success: true, config: updated });
  } catch (error) {
    return NextResponse.json(
      { error: error.message || "Failed to save config" },
      { status: 500 }
    );
  }
}
