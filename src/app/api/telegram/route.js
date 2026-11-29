import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";

const VAULT_PATH = process.env.OBSIDIAN_VAULT_PATH || "C:/Users/hp/Documents/Nahom-Vault";
const LOG_FILE = path.join(VAULT_PATH, "13-Brain/Memory/telegram_groups.json");

export async function GET() {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) {
    return NextResponse.json({ error: "No Telegram Bot Token configured." }, { status: 400 });
  }

  try {
    // READ FROM VAULT LOG (Unifies memory and avoids 409 Conflict)
    if (!fs.existsSync(LOG_FILE)) {
      return NextResponse.json({ messages: [] });
    }

    let logs = [];
    try {
      logs = JSON.parse(fs.readFileSync(LOG_FILE, "utf-8"));
    } catch (e) {
      console.error("Log parse error:", e);
      return NextResponse.json({ messages: [] });
    }

    const messages = logs.map(l => ({
      from: l.from || "Unknown",
      chatId: l.chatId,
      date: new Date(l.date).toLocaleString(),
      text: l.text
    })).slice(-10); // Last 10 messages for the UI

    return NextResponse.json({ messages });
  } catch (error) {
    console.error("Telegram log reading error:", error);
    return NextResponse.json({ error: "Failed to read Telegram memory" }, { status: 500 });
  }
}

export async function POST(request) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) {
    return NextResponse.json({ error: "No Telegram Bot Token configured." }, { status: 400 });
  }

  try {
    const { chatId, text } = await request.json();
    if (!chatId || !text) {
      return NextResponse.json({ error: "Missing chatId or text" }, { status: 400 });
    }

    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text: text
      }),
    });
    
    const data = await res.json();
    if (data.ok) {
      return NextResponse.json({ success: true, message: "Sent successfully" });
    } else {
      return NextResponse.json({ error: data.description }, { status: 400 });
    }
  } catch (error) {
    console.error("Telegram sendMessage error:", error);
    return NextResponse.json({ error: "Failed to send Telegram message" }, { status: 500 });
  }
}
