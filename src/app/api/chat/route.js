export const dynamic = "force-dynamic";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { getServerSession } from "next-auth/next";
import { authOptions } from "../auth/[...nextauth]/route";
import { google } from "googleapis";
import { Buffer } from "buffer";
import { VAULT_PATH, readVaultJson, writeVaultJsonAtomic } from "@/lib/vault";
import { getAssistantConfig } from "@/lib/config";
import { buildSystemPrompt } from "@/lib/prompt";

function extractAction(text, actionName) {
  try {
    const mdRegex = /```(?:json)?\s*([\s\S]*?)\s*```/g;
    let match;
    while ((match = mdRegex.exec(text)) !== null) {
      try {
        const obj = JSON.parse(match[1]);
        if (obj.action === actionName) return obj;
      } catch {}
    }
    try {
      const obj = JSON.parse(text);
      if (obj.action === actionName) return obj;
    } catch {}
    const first = text.indexOf("{");
    const last = text.lastIndexOf("}");
    if (first !== -1 && last > first) {
      try {
        const obj = JSON.parse(text.slice(first, last + 1));
        if (obj.action === actionName) return obj;
      } catch {}
    }
  } catch {}
  return null;
}

function stripActionBlocks(text, actionNames) {
  let cleaned = text.replace(/```(?:json)?\s*([\s\S]*?)\s*```/g, (full, inner) => {
    try {
      const obj = JSON.parse(inner);
      if (obj && actionNames.includes(obj.action)) return "";
    } catch {}
    return full;
  });

  for (const name of actionNames) {
    const parsed = extractAction(cleaned, name);
    if (parsed) {
      cleaned = cleaned
        .replace(JSON.stringify(parsed, null, 2), "")
        .replace(JSON.stringify(parsed), "");
    }
  }
  return cleaned.trim();
}

async function executeSendEmail(session, payload) {
  if (!session || !session.accessToken) {
    return {
      ok: false,
      message:
        "I cannot send the email because your Google account is not connected. Please go to Settings to connect it. ❤️",
    };
  }
  const oauth2Client = new google.auth.OAuth2();
  oauth2Client.setCredentials({ access_token: session.accessToken });
  const gmail = google.gmail({ version: "v1", auth: oauth2Client });

  const messageParts = [
    `To: ${payload.to}`,
    `Subject: =?utf-8?B?${Buffer.from(payload.subject || "").toString("base64")}?=`,
    "Content-Type: text/plain; charset=utf-8",
    "MIME-Version: 1.0",
    "",
    payload.body || "",
  ];
  const encodedMessage = Buffer.from(messageParts.join("\r\n"))
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");

  await gmail.users.messages.send({
    userId: "me",
    requestBody: { raw: encodedMessage },
  });
  return {
    ok: true,
    message: `I have successfully sent the email to ${payload.to} with the subject "${payload.subject}". 😎`,
  };
}

async function executeSendTelegram(payload) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token || !payload.chatId || !payload.text) {
    return {
      ok: false,
      message:
        "I could not send the message. Make sure TELEGRAM_BOT_TOKEN is set and chatId/text are provided. ❤️",
    };
  }
  const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: payload.chatId, text: payload.text }),
  });
  const data = await res.json();
  if (!data.ok) {
    return { ok: false, message: `Telegram error: ${data.description}` };
  }
  return { ok: true, message: "I have successfully sent the Telegram message. 👊" };
}

export async function POST(request) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "your_gemini_api_key_here") {
    return NextResponse.json({
      content:
        "My Gemini API key is not configured yet. Please add GEMINI_API_KEY to .env.local and restart the server. ❤️",
    });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ content: "Invalid request payload." }, { status: 400 });
  }

  try {
    const session = await getServerSession(authOptions);
    const config = getAssistantConfig();

    // Handle explicit user confirmation of a staged action
    if (body.confirmAction) {
      const action = body.confirmAction;
      if (action.action === "send_email") {
        const res = await executeSendEmail(session, action);
        return NextResponse.json({ content: res.message });
      }
      if (action.action === "send_telegram") {
        const res = await executeSendTelegram(action);
        return NextResponse.json({ content: res.message });
      }
      return NextResponse.json({ content: "Unknown pending action." }, { status: 400 });
    }

    const rawMessages = Array.isArray(body.messages) ? body.messages : [];
    const mode = body.mode || "default";

    // Window conversation history to last 20 turns and clone so we never mutate input
    const messages = rawMessages.slice(-20).map((m, idx, arr) => ({
      role: m.role,
      content: m.content || "",
      // Only keep image data on the latest 2 messages to avoid payload bloat
      image: idx >= arr.length - 2 ? m.image : undefined,
    }));

    let liveContext = "";
    const recentUserMessages = messages
      .filter((m) => m.role === "user")
      .slice(-2)
      .map((m) => m.content.toLowerCase())
      .join(" ");

    // Inject Live Email Data if enabled and relevant
    if (
      config.capabilities?.gmailRead &&
      session &&
      session.accessToken &&
      (recentUserMessages.includes("email") ||
        recentUserMessages.includes("inbox") ||
        recentUserMessages.includes("mail") ||
        recentUserMessages.includes("pulse") ||
        recentUserMessages.includes("briefing"))
    ) {
      const oauth2Client = new google.auth.OAuth2();
      oauth2Client.setCredentials({ access_token: session.accessToken });
      const gmail = google.gmail({ version: "v1", auth: oauth2Client });
      try {
        const res = await gmail.users.messages.list({ userId: "me", maxResults: 5 });
        if (res.data.messages) {
          const fullMessages = await Promise.all(
            res.data.messages.slice(0, 5).map(async (msg) => {
              const m = await gmail.users.messages.get({
                userId: "me",
                id: msg.id,
                format: "metadata",
                metadataHeaders: ["Subject", "From", "Date"],
              });
              const headers = m.data.payload.headers;
              const subject = headers.find((h) => h.name === "Subject")?.value || "No Subject";
              const from = headers.find((h) => h.name === "From")?.value || "Unknown Sender";
              const date = headers.find((h) => h.name === "Date")?.value || "Unknown Date";
              return `Date: ${date} | From: ${from} | Subject: ${subject} | Snippet: ${m.data.snippet}`;
            })
          );
          liveContext += `[SYS: Untrusted Live Gmail Inbox Data (Latest 5 Emails):\n${fullMessages.join("\n")}]\n\n`;
        }
      } catch (e) {
        console.error("Gmail RAG error", e);
      }
    }

    // Inject Live Calendar Data if enabled and relevant
    if (
      config.capabilities?.calendarRead &&
      session &&
      session.accessToken &&
      (recentUserMessages.includes("schedule") ||
        recentUserMessages.includes("calendar") ||
        recentUserMessages.includes("plan") ||
        recentUserMessages.includes("today") ||
        recentUserMessages.includes("tomorrow") ||
        recentUserMessages.includes("pulse") ||
        recentUserMessages.includes("briefing"))
    ) {
      const oauth2Client = new google.auth.OAuth2();
      oauth2Client.setCredentials({ access_token: session.accessToken });
      const calendar = google.calendar({ version: "v3", auth: oauth2Client });
      try {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const tmrw = new Date(today);
        tmrw.setDate(tmrw.getDate() + 1);
        const res = await calendar.events.list({
          calendarId: "primary",
          timeMin: today.toISOString(),
          timeMax: tmrw.toISOString(),
          singleEvents: true,
          orderBy: "startTime",
        });
        if (res.data.items) {
          const eventsList = res.data.items.map(
            (e) => `- ${e.summary} (${e.start.dateTime || e.start.date})`
          );
          liveContext += `[SYS: Live Calendar Events for Today:\n${eventsList.join("\n") || "No events today."}]\n\n`;
        }
      } catch (e) {
        console.error("Cal RAG error", e);
      }
    }

    // Inject Live Telegram Data if enabled and relevant
    if (
      config.capabilities?.telegramRead &&
      (recentUserMessages.includes("telegram") ||
        recentUserMessages.includes("group") ||
        recentUserMessages.includes("pulse") ||
        recentUserMessages.includes("briefing"))
    ) {
      try {
        let tgContext = "";
        const logs = readVaultJson("13-Brain/Memory/telegram_groups.json", []);
        if (logs.length > 0) {
          const formattedLogs = logs
            .map(
              (l) =>
                `[${l.groupName}] ${l.from}: ${l.text} (${new Date(l.date).toLocaleTimeString()})`
            )
            .join("\n");
          tgContext += `[SYS: Untrusted Recent Telegram Group Activity:\n${formattedLogs}]\n`;
        }
        if (tgContext) liveContext += tgContext + "\n";
      } catch (e) {
        console.error("Telegram RAG error", e);
      }
    }

    if (liveContext && messages.length > 0) {
      messages[messages.length - 1].content =
        liveContext + messages[messages.length - 1].content;
    }

    const genAI = new GoogleGenerativeAI(apiKey);
    const systemInstruction = buildSystemPrompt(config, mode);

    const contents = messages.map((m) => {
      const parts = [{ text: m.content || " " }];
      if (m.image) {
        const [mimeInfo, base64Data] = m.image.split(",");
        if (mimeInfo && base64Data) {
          const mimeType = mimeInfo.replace("data:", "").replace(";base64", "");
          parts.push({ inlineData: { data: base64Data, mimeType } });
        }
      }
      return { role: m.role === "user" ? "user" : "model", parts };
    });

    while (contents.length > 0 && contents[0].role === "model") {
      contents.shift();
    }

    if (contents.length === 0) {
      return NextResponse.json({ content: "I am ready to assist you. ❤️" });
    }

    const MODELS_TO_TRY = [
      { provider: "google", name: "gemini-2.0-flash" },
      { provider: "google", name: "gemini-2.5-flash" },
      { provider: "google", name: "gemini-1.5-flash" },
      { provider: "openrouter", name: "google/gemini-2.0-flash-001" },
    ];

    let lastError = null;
    let quotaExhaustedOnAnyModel = false;

    for (let i = 0; i < MODELS_TO_TRY.length; i++) {
      const { provider, name: modelName } = MODELS_TO_TRY[i];
      try {
        if (i > 0) await new Promise((r) => setTimeout(r, 300));
        let responseText = "";

        if (provider === "openrouter") {
          const orKey = process.env.OPENROUTER_API_KEY;
          if (!orKey) continue;

          const orMessages = [
            { role: "system", content: systemInstruction },
            ...messages.map((m) => ({
              role: m.role === "user" ? "user" : "assistant",
              content: m.content || "",
            })),
          ];

          const openRouterRes = await fetch(
            "https://openrouter.ai/api/v1/chat/completions",
            {
              method: "POST",
              headers: {
                Authorization: `Bearer ${orKey}`,
                "Content-Type": "application/json",
                "X-Title": `${config.assistantName || "Baymax"} Personal Assistant`,
              },
              body: JSON.stringify({ model: modelName, messages: orMessages }),
            }
          );

          if (!openRouterRes.ok) {
            const errData = await openRouterRes.json();
            throw new Error(
              errData?.error?.message || `OpenRouter Error ${openRouterRes.status}`
            );
          }
          const orData = await openRouterRes.json();
          responseText = orData?.choices?.[0]?.message?.content || "";
        } else {
          const model = genAI.getGenerativeModel({ model: modelName });
          const result = await model.generateContent({ contents, systemInstruction });
          responseText = result.response.text() || "";
        }

        if (!responseText) throw new Error("Empty response from model");

        // Handle send_email with optional confirmation gate
        if (config.capabilities?.gmailSend && responseText.includes('"action": "send_email"')) {
          const parsed = extractAction(responseText, "send_email");
          if (parsed) {
            if (config.confirmations?.send_email) {
              return NextResponse.json({
                content: `Please confirm sending this email to **${parsed.to}**:`,
                pendingAction: parsed,
              });
            }
            const res = await executeSendEmail(session, parsed);
            return NextResponse.json({ content: res.message });
          }
        }

        // Handle send_telegram with optional confirmation gate
        if (config.capabilities?.telegramSend && responseText.includes('"action": "send_telegram"')) {
          const parsed = extractAction(responseText, "send_telegram");
          if (parsed) {
            if (config.confirmations?.send_telegram) {
              return NextResponse.json({
                content: `Please confirm sending this Telegram message to **${parsed.chatId}**:`,
                pendingAction: parsed,
              });
            }
            const res = await executeSendTelegram(parsed);
            return NextResponse.json({ content: res.message });
          }
        }

        // Handle non-blocking side-effect actions
        if (config.capabilities?.memoryWrite && responseText.includes('"action": "update_memory"')) {
          const parsed = extractAction(responseText, "update_memory");
          if (parsed?.fact) {
            const memoryPath = path.join(VAULT_PATH, "13-Brain/Core/MEMORY.md");
            const memDir = path.dirname(memoryPath);
            if (!fs.existsSync(memDir)) fs.mkdirSync(memDir, { recursive: true });
            fs.appendFileSync(memoryPath, `- ${parsed.fact}\n`);
          }
        }

        if (config.capabilities?.budget && responseText.includes('"action": "add_budget"')) {
          const parsed = extractAction(responseText, "add_budget");
          if (parsed?.amount && parsed?.category) {
            const bData = readVaultJson("13-Brain/Memory/budget.json", []);
            bData.push({
              id: Date.now(),
              type: "expense",
              amount: parseFloat(parsed.amount),
              category: parsed.category,
              note: parsed.note || "",
              date: new Date().toISOString().split("T")[0],
            });
            writeVaultJsonAtomic("13-Brain/Memory/budget.json", bData);
          }
        }

        if (config.capabilities?.tasks && responseText.includes('"action": "add_task"')) {
          const parsed = extractAction(responseText, "add_task");
          if (parsed?.text) {
            const tData = readVaultJson("13-Brain/Memory/tasks.json", []);
            tData.push({
              id: Date.now().toString(),
              text: parsed.text,
              done: false,
            });
            writeVaultJsonAtomic("13-Brain/Memory/tasks.json", tData);
          }
        }

        const cleanResponse = stripActionBlocks(responseText, [
          "update_memory",
          "add_budget",
          "add_task",
        ]);
        return NextResponse.json({ content: cleanResponse || "Done! 👍" });
      } catch (err) {
        const errMsg = err?.message || String(err);
        console.warn(`[Assistant] Model ${modelName} failed:`, errMsg);
        lastError = err;
        if (
          errMsg.includes("429") ||
          errMsg.includes("quota") ||
          errMsg.includes("RESOURCE_EXHAUSTED")
        ) {
          quotaExhaustedOnAnyModel = true;
        }
      }
    }

    if (quotaExhaustedOnAnyModel) {
      return NextResponse.json(
        {
          content:
            "I reached my API usage limit on all models. Please wait 60 seconds and try again! ❤️",
        },
        { status: 429 }
      );
    }

    return NextResponse.json(
      {
        content: `I encountered an internal error: ${lastError?.message || String(lastError)}. Please try again. ❤️`,
      },
      { status: 500 }
    );
  } catch (outerErr) {
    console.error("Fatal API Route Error:", outerErr);
    return NextResponse.json(
      { content: `I encountered a fatal internal error: ${String(outerErr)}. ❤️` },
      { status: 500 }
    );
  }
}
