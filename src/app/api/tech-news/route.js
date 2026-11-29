import { GoogleGenerativeAI } from "@google/generative-ai";
import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";

const VAULT_PATH = process.env.OBSIDIAN_VAULT_PATH || "C:/Users/hp/Documents/Nahom-Vault";
const CACHE_FILE = path.join(VAULT_PATH, "13-Brain/Memory/tech_news.json");
const CACHE_DURATION = 8 * 60 * 60 * 1000; // 8 hours

export async function GET() {
  const apiKey = process.env.GEMINI_API_KEY;

  // 1. Try reading from persistent vault cache
  try {
    if (fs.existsSync(CACHE_FILE)) {
      const cache = JSON.parse(fs.readFileSync(CACHE_FILE, "utf-8"));
      const age = Date.now() - cache.timestamp;
      
      // If it's fresh (less than 8 hours), use it!
      if (age < CACHE_DURATION) {
        return NextResponse.json({ summary: cache.summary });
      }
    }
  } catch (e) { console.error("Cache read error:", e); }

  if (!apiKey || apiKey === "your_gemini_api_key_here") {
    return NextResponse.json({ summary: "Gemini API key is not configured for web search." });
  }

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    // Use gemini-2.0-flash for better free-tier quotas and search support
    const model = genAI.getGenerativeModel({ 
      model: "gemini-2.0-flash",
      tools: [{ googleSearch: {} }]
    });

    const result = await model.generateContent(
      "Using Google Search, find the top 3 most interesting and recent tech world updates, programming news, or AI breakthroughs from today. Write a single, cohesive 2-paragraph summary explaining what happened in a casual, 'bro' tone suitable for a best friend. Keep it highly engaging, hype, and concise with some emojis. Do NOT use markdown headers, just plain text."
    );
    
    const responseData = await result.response;
    const text = responseData.text() || "Couldn't fetch news right now.";
    
    // Save to cache
    try {
      const cacheDir = path.dirname(CACHE_FILE);
      if (!fs.existsSync(cacheDir)) fs.mkdirSync(cacheDir, { recursive: true });
      fs.writeFileSync(CACHE_FILE, JSON.stringify({ summary: text, timestamp: Date.now() }));
    } catch (e) { console.error("Cache write error:", e); }
    
    return NextResponse.json({ summary: text });
  } catch (err) {
    console.error("Tech news error:", err);
    
    // If it fails (rate limit), try returning the old cache regardless of age
    if (fs.existsSync(CACHE_FILE)) {
      try {
        const cache = JSON.parse(fs.readFileSync(CACHE_FILE, "utf-8"));
        return NextResponse.json({ summary: cache.summary + "\n\n(Note: This is a cached update as the live API is currently limit-heavy! ⏱️)" });
      } catch (e) {}
    }

    return NextResponse.json({ 
      summary: "Sorry bro, the API limits are maxed out right now. I'll automatically try fetching the tech brief again in a few minutes! ⏱️" 
    }, { status: 200 }); // Return 200 so the UI doesn't look "broken"
  }
}
