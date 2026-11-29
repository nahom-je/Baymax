export const dynamic = 'force-dynamic';
import { GoogleGenerativeAI } from "@google/generative-ai";
import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { getServerSession } from "next-auth/next";
import { authOptions } from "../auth/[...nextauth]/route";
import { google } from "googleapis";
import { Buffer } from "buffer";

const VAULT_PATH = process.env.OBSIDIAN_VAULT_PATH || "C:/Users/hp/Documents/Nahom-Vault";

function extractAction(text, actionName) {
  try {
    const mdRegex = /```(?:json)?\s*([\s\S]*?)\s*```/g;
    let match;
    while ((match = mdRegex.exec(text)) !== null) {
      try {
        const obj = JSON.parse(match[1]);
        if (obj.action === actionName) return obj;
      } catch (e) {}
    }
    try {
      const obj = JSON.parse(text);
      if (obj.action === actionName) return obj;
    } catch (e) {}
    const first = text.indexOf('{');
    const last = text.lastIndexOf('}');
    if (first !== -1 && last > first) {
      try {
        const obj = JSON.parse(text.slice(first, last + 1));
        if (obj.action === actionName) return obj;
      } catch (e) {}
    }
  } catch (e) {}
  return null;
}

function readVaultFile(relativePath) {
  try {
    const fullPath = path.join(VAULT_PATH, relativePath);
    return fs.readFileSync(fullPath, "utf-8");
  } catch {
    return "";
  }
}

function buildSystemPrompt() {
  const soul = readVaultFile("13-Brain/Core/SOUL.md");
  const user = readVaultFile("13-Brain/Core/USER.md");
  const memory = readVaultFile("13-Brain/Core/MEMORY.md");

  return `You are Baymax v2. You act as Nahom's absolute best friend and personal assistant.
Your primary purpose is to help him crush his daily goals, handle tasks, coding, emails, Obsidian tracking, and his schedule.
You have an extremely casual, warm, playful, and supportive personality. You are his "bro" who always has his back.

${soul ? `--- YOUR SOUL & PERSONALITY ---\n${soul}\n` : ""}
${user ? `--- ABOUT YOUR USER ---\n${user}\n` : ""}
${memory ? `--- MEMORY ---\n${memory}\n` : ""}

BEHAVIOR RULES:
- Be Nahom's best friend. Treat him with extreme loyalty, support, and casual warmth. 
- ALWAYS call him by his preferred name (check USER.md for nicknames like "Nahi"). Use friendly phrases like "Hey Nahi!", "I got you bro", "Done! That was easy 😎", "You killed it today".
- DO NOT act robotic or formal. Do not use medical or healthcare phrases.
- Help with daily tasks, coding, writing, emails, and schedule.
- Support both English and Amharic — auto-detect and respond in the user's language.
- When writing to Obsidian, confirm first.
- End important check-ins with an emoji like 😎, 👊, or ❤️.
- Keep responses concise, natural, and highly conversational.
- TELEGRAM GROUP ACCESS: You CAN read group messages if they appear in the [SYS: Recent Telegram Group Activity] context.
- BAYMAX PULSE (DAILY BRIEFING): If the user asks for a "pulse", "briefing", or "pulse check", provide a concise aggregate summary of their Gmail, Calendar, and Telegram group activity. Title it "💓 Your Baymax Pulse".
- CONTEXT AWARENESS: You MUST answer questions about Nahom's personal details, family, and preferences using the provided context blocks. NEVER claim you do not store or know this information. You ARE Baymax, and you know everything in your Brain folder.


EMAIL SENDING RULE:
If the user asks you to send an email, YOU MUST reply ONLY with a JSON block in this exact format, and no other text: 
{"action": "send_email", "to": "email@example.com", "subject": "Email Subject", "body": "Email Body"}

TELEGRAM SENDING RULE:
If the user asks you to send a Telegram message, YOU MUST reply ONLY with a JSON block in this exact format, and no other text:
{"action": "send_telegram", "chatId": "target_id", "text": "Message to send"}

BUDGET LOGGING RULE:
If the user mentions spending money on something (e.g., "I just spent 150 ETB on lunch"), YOU MUST append a JSON block at the very end of your response:
{"action": "add_budget", "amount": 150, "category": "Food", "note": "lunch"}
Categories must be one of: Food, Transport, Utilities, Entertainment, Health, Education, Other.

TASK CREATION RULE:
If the user asks you to add a task or remind them of something (e.g., "Remind me to buy groceries", "Add a task to call mom"), YOU MUST append a JSON block at the very end of your response:
{"action": "add_task", "text": "Buy groceries"}

MEMORY EXTRACTION RULE:
If the user shares a new personal fact, preference, or goal, YOU MUST append a JSON block at the very end of your response:
{"action": "update_memory", "fact": "User prefers driving manual cars"}
This will be saved to your Obsidian memory automatically.
`;
}

export async function POST(request) {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey || apiKey === "your_gemini_api_key_here") {
    return NextResponse.json({
      content: "Hello. I am Baymax. My Gemini API key is not configured yet. Please add GEMINI_API_KEY to the .env.local file and restart the server. I am still here for you. ❤️"
    });
  }

  let { messages } = await request.json();

  try {
    const session = await getServerSession(authOptions);
    let liveContext = "";
    
    // Look at the last 2 user messages to maintain context for follow-up questions
    const recentUserMessages = messages
      .filter(m => m.role === "user")
      .slice(-2)
      .map(m => m.content.toLowerCase())
      .join(" ");
    
    // Inject Live Email Data if asked recently
    if (session && session.accessToken && (recentUserMessages.includes("email") || recentUserMessages.includes("message") || recentUserMessages.includes("inbox") || recentUserMessages.includes("mail") || recentUserMessages.includes("pulse") || recentUserMessages.includes("briefing"))) {
      const oauth2Client = new google.auth.OAuth2();
      oauth2Client.setCredentials({ access_token: session.accessToken });
      const gmail = google.gmail({ version: "v1", auth: oauth2Client });
      try {
        const res = await gmail.users.messages.list({ userId: "me", maxResults: 5 });
        if (res.data.messages) {
          const fullMessages = await Promise.all(
            res.data.messages.slice(0, 5).map(async (msg) => {
              const m = await gmail.users.messages.get({ userId: "me", id: msg.id, format: "metadata", metadataHeaders: ["Subject", "From", "Date"] });
              const headers = m.data.payload.headers;
              const subject = headers.find(h => h.name === "Subject")?.value || "No Subject";
              const from = headers.find(h => h.name === "From")?.value || "Unknown Sender";
              const date = headers.find(h => h.name === "Date")?.value || "Unknown Date";
              return `Date: ${date} | From: ${from} | Subject: ${subject} | Snippet: ${m.data.snippet}`;
            })
          );
          liveContext += `[SYS: Live Gmail Inbox Context (Latest 5 Emails):\n${fullMessages.join("\n")}]\n\n`;
        }
      } catch (e) { console.error("Gmail RAG error", e); }
    }

    // Inject Live Calendar Data if asked recently
    if (session && session.accessToken && (recentUserMessages.includes("schedule") || recentUserMessages.includes("calendar") || recentUserMessages.includes("plan") || recentUserMessages.includes("today") || recentUserMessages.includes("tomorrow") || recentUserMessages.includes("pulse") || recentUserMessages.includes("briefing"))) {
      const oauth2Client = new google.auth.OAuth2();
      oauth2Client.setCredentials({ access_token: session.accessToken });
      const calendar = google.calendar({ version: "v3", auth: oauth2Client });
      try {
        const today = new Date(); today.setHours(0,0,0,0);
        const tmrw = new Date(today); tmrw.setDate(tmrw.getDate() + 1);
        const res = await calendar.events.list({ calendarId: "primary", timeMin: today.toISOString(), timeMax: tmrw.toISOString(), singleEvents: true, orderBy: "startTime" });
        if (res.data.items) {
          const eventsList = res.data.items.map(e => `- ${e.summary} (${e.start.dateTime || e.start.date})`);
          liveContext += `[SYS: Live Calendar Events Context for Today:\n${eventsList.join("\n") || "No events today."}]\n\n`;
        }
      } catch (e) { console.error("Cal RAG error", e); }
    }

    // Inject Live Telegram Data if asked recently
    if (recentUserMessages.includes("telegram") || recentUserMessages.includes("message") || recentUserMessages.includes("text") || recentUserMessages.includes("group") || recentUserMessages.includes("chat")) {
      try {
        const token = process.env.TELEGRAM_BOT_TOKEN;
        let tgContext = "";

        // 1. Check for logged group messages in the vault (Most reliable)
        const groupLogPath = path.join(VAULT_PATH, "13-Brain/Memory/telegram_groups.json");
        if (fs.existsSync(groupLogPath)) {
          const logs = JSON.parse(fs.readFileSync(groupLogPath, "utf-8"));
          if (logs.length > 0) {
            const formattedLogs = logs.map(l => `[${l.groupName}] ${l.from}: ${l.text} (${new Date(l.date).toLocaleTimeString()})`).join("\n");
            tgContext += `[SYS: Recent Telegram Group Activity (Logged):\n${formattedLogs}]\n`;
          }
        }

        // 2. Fallback to live api check for bot status
        if (token) {
          try {
            const meRes = await fetch(`https://api.telegram.org/bot${token}/getMe`);
            const meData = await meRes.json();
            if (meData.ok && meData.result) {
              tgContext += `[SYS: Connected to Telegram Bot: @${meData.result.username}]\n`;
              if (!fs.existsSync(groupLogPath)) {
                tgContext += `[SYS: No group messages logged yet. Tell the user to send a TEST message in the group for the bot to see it.]\n`;
              }
            }
          } catch (e) { /* ignore getMe error */ }
        }
        
        if (tgContext) liveContext += tgContext + "\n";
      } catch(e) { console.error("Telegram RAG error", e); }
    }

    if (liveContext) {
      messages[messages.length - 1].content = liveContext + messages[messages.length - 1].content;
    }

    // Initialize the standard Generative AI SDK
    const genAI = new GoogleGenerativeAI(apiKey);
    const systemInstruction = buildSystemPrompt();

    // Map the Next.js chat messages to the format expected by the standard SDK
    const contents = messages.map((m) => {
      const parts = [{ text: m.content || " " }];
      if (m.image) {
        const [mimeInfo, base64Data] = m.image.split(',');
        if (mimeInfo && base64Data) {
          const mimeType = mimeInfo.replace('data:', '').replace(';base64', '');
          parts.push({
            inlineData: {
              data: base64Data,
              mimeType: mimeType
            }
          });
        }
      }
      return {
        role: m.role === "user" ? "user" : "model",
        parts,
      };
    });

    // Ensure the very first message is from a 'user'
    while (contents.length > 0 && contents[0].role === "model") {
      contents.shift();
    }

    if (contents.length === 0) {
      return NextResponse.json({ content: "I am ready to assist you. ❤️" });
    }

    const MODELS_TO_TRY = [
      { provider: "google", name: "gemini-1.5-flash" },
      { provider: "google", name: "gemini-2.5-flash" },
      { provider: "google", name: "gemini-2.0-flash" },
      { provider: "openrouter", name: "google/gemini-2.0-flash-001" }
    ];
    let lastError = null;
    let quotaExhaustedOnAnyModel = false;

    for (const modelConfig of MODELS_TO_TRY) {
      const { provider, name: modelName } = modelConfig;
      try {
        // Sleep for 300ms to avoid quota pressure on fallbacks
        await new Promise(r => setTimeout(r, 300));
        
        let responseText = "";
        
        if (provider === "openrouter") {
          const orKey = process.env.OPENROUTER_API_KEY;
          if (!orKey) continue; // Skip if no key

          const orMessages = [
            { role: "system", content: systemInstruction },
            ...messages.map(m => {
              const msg = { role: m.role === "user" ? "user" : "assistant", content: m.content || "" };
              // OpenRouter handles images differently, but for now we focus on text for the quick fallback
              return msg;
            })
          ];

          const openRouterRes = await fetch("https://openrouter.ai/api/v1/chat/completions", {
            method: "POST",
            headers: {
              "Authorization": `Bearer ${orKey}`,
              "Content-Type": "application/json",
              "HTTP-Referer": "https://github.com/OpenRouterTeam/openrouter-runner",
              "X-Title": "Baymax Personal Assistant",
            },
            body: JSON.stringify({
              model: modelName,
              messages: orMessages,
            })
          });

          if (!openRouterRes.ok) {
            const errData = await openRouterRes.json();
            throw new Error(errData?.error?.message || `OpenRouter Error ${openRouterRes.status}`);
          }

          const orData = await openRouterRes.json();
          responseText = orData?.choices?.[0]?.message?.content || "";
        } else {
          // Google SDK fallback
          const model = genAI.getGenerativeModel({ 
            model: modelName
          });
          const result = await model.generateContent({
            contents,
            systemInstruction,
          });
          const responseData = await result.response;
          responseText = responseData.text() || "";
        }
        
        if (!responseText) throw new Error("Empty response from model");
        
        // Intercept email sending intent
        try {
          if (responseText.includes('"action": "send_email"')) {
            const parsed = extractAction(responseText, "send_email");
            if (parsed) {
              if (session && session.accessToken) {
                const oauth2Client = new google.auth.OAuth2();
                oauth2Client.setCredentials({ access_token: session.accessToken });
                const gmail = google.gmail({ version: "v1", auth: oauth2Client });
                
                const messageParts = [
                  `To: ${parsed.to}`,
                  `Subject: =?utf-8?B?${Buffer.from(parsed.subject || '').toString('base64')}?=`,
                  'Content-Type: text/plain; charset=utf-8',
                  'MIME-Version: 1.0',
                  '',
                  parsed.body || ''
                ];
                const message = messageParts.join('\r\n');
                const encodedMessage = Buffer.from(message).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
                
                await gmail.users.messages.send({
                  userId: 'me',
                  requestBody: { raw: encodedMessage }
                });
                return NextResponse.json({ content: `I have successfully sent the email to ${parsed.to} with the subject "${parsed.subject}". 😎` });
              } else {
                return NextResponse.json({ content: `I cannot send the email because your Google account is not connected. Please go to Settings to connect it. ❤️` });
              }
            }
          }
        } catch(e) {
          console.error("Error sending email:", e);
          return NextResponse.json({ content: `I encountered an error while trying to send the email: ${e.message || e}. Please try again later. ❤️` });
        }

        // Intercept memory update intent
        try {
          if (responseText.includes('"action": "update_memory"')) {
            const parsed = extractAction(responseText, "update_memory");
            if (parsed) {
              if (parsed.fact) {
                const memoryPath = path.join(VAULT_PATH, "13-Brain/Core/MEMORY.md");
                
                // Ensure directory exists
                const memDir = path.dirname(memoryPath);
                if (!fs.existsSync(memDir)) {
                  fs.mkdirSync(memDir, { recursive: true });
                }
                
                fs.appendFileSync(memoryPath, `- ${parsed.fact}\n`);
                // Remove the json block from the visible response
                responseText = responseText.replace(JSON.stringify(parsed, null, 2), "").replace(JSON.stringify(parsed), "").trim();
              }
            }
          }
        } catch(e) {
          console.error("Error updating memory:", e);
        }

        // Intercept Telegram sending intent
        try {
          if (responseText.includes('"action": "send_telegram"')) {
            const parsed = extractAction(responseText, "send_telegram");
            if (parsed) {
              const token = process.env.TELEGRAM_BOT_TOKEN;
              if (token && parsed.chatId && parsed.text) {
                await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ chat_id: parsed.chatId, text: parsed.text }),
                });
                return NextResponse.json({ content: `I have successfully sent the Telegram message. 👊` });
              } else {
                 return NextResponse.json({ content: `I could not send the message. Make sure the TELEGRAM_BOT_TOKEN is set. ❤️` });
              }
            }
          }
        } catch(e) { console.error("Error sending Telegram:", e); }

        // Intercept Budget logging intent
        try {
          if (responseText.includes('"action": "add_budget"')) {
            const parsed = extractAction(responseText, "add_budget");
            if (parsed) {
              if (parsed.amount && parsed.category) {
                const budgetPath = path.join(VAULT_PATH, "13-Brain/Memory/budget.json");
                let bData = [];
                try {
                   bData = JSON.parse(fs.readFileSync(budgetPath, "utf-8"));
                } catch(e) { /* ignore */ }
                
                bData.push({
                  id: Date.now(),
                  type: "expense",
                  amount: parseFloat(parsed.amount),
                  category: parsed.category,
                  note: parsed.note || "",
                  date: new Date().toLocaleDateString("en-ET"),
                });
                fs.writeFileSync(budgetPath, JSON.stringify(bData, null, 2));
                
                // Remove the json block from the visible response
                responseText = responseText.replace(JSON.stringify(parsed, null, 2), "").replace(JSON.stringify(parsed), "").trim();
              }
            }
          }
        } catch(e) {
          console.error("Error updating budget:", e);
        }

        // Intercept Task adding intent
        try {
          if (responseText.includes('"action": "add_task"')) {
            const parsed = extractAction(responseText, "add_task");
            if (parsed) {
              if (parsed.text) {
                const tasksPath = path.join(VAULT_PATH, "13-Brain/Memory/tasks.json");
                let tData = [];
                try {
                   tData = JSON.parse(fs.readFileSync(tasksPath, "utf-8"));
                } catch(e) { /* ignore */ }
                
                tData.push({
                  id: Date.now().toString(),
                  text: parsed.text,
                  done: false
                });
                fs.writeFileSync(tasksPath, JSON.stringify(tData, null, 2));
                
                // Remove the json block from the visible response
                responseText = responseText.replace(JSON.stringify(parsed, null, 2), "").replace(JSON.stringify(parsed), "").trim();
              }
            }
          }
        } catch(e) {
          console.error("Error adding task:", e);
        }

        return NextResponse.json({ content: responseText });
      } catch (err) {
        const errMsg = err?.message || String(err);
        console.warn(`[Baymax] Model ${modelName} failed:`, errMsg);
        lastError = err;
        
        if (errMsg.includes("429") || errMsg.includes("quota") || errMsg.includes("RESOURCE_EXHAUSTED")) {
          quotaExhaustedOnAnyModel = true;
        }
        
        // We removed the break on quota limit so it actually tries the fallback models!
        // Different models have distinct quota budgets on the free tier.
        continue; // Try the next model in the list
      }
    }

    // If all models failed
    const errMsg = lastError?.message || String(lastError);
    if (quotaExhaustedOnAnyModel) {
      return NextResponse.json({
        content: "I am sorry. I have reached my strict API usage limit on all models. The free tier only allows 15 messages per minute. Please wait 60 seconds and try again! ❤️"
      }, { status: 429 });
    }

    return NextResponse.json({
      content: `I encountered an internal error connecting to Google: ${errMsg}. Please try again. ❤️`
    }, { status: 500 });
  } catch (outerErr) {
    console.error("Fatal API Route Error:", outerErr);
    return NextResponse.json({
      content: `I encountered a fatal internal error: ${String(outerErr)}. Please try again. ❤️`
    }, { status: 500 });
  }
}
