// Quick test: find working Gemini model
/* eslint-disable @typescript-eslint/no-require-imports */
const { GoogleGenerativeAI } = require("@google/generative-ai");

// Read key from .env.local
const fs = require("fs");
const envContent = fs.readFileSync(".env.local", "utf-8");
const match = envContent.match(/GEMINI_API_KEY=(.+)/);
const apiKey = match?.[1]?.trim();

if (!apiKey || apiKey === "your_gemini_api_key_here") {
  console.log("❌ No API key found in .env.local");
  process.exit(1);
}

const genAI = new GoogleGenerativeAI(apiKey);

const modelsToTest = [
  "gemini-1.5-flash-latest",
  "gemini-1.5-flash",
  "gemini-1.5-pro",
  "gemini-pro",
  "gemini-2.0-flash-exp",
  "gemini-2.0-flash",
];

async function test() {
  for (const modelName of modelsToTest) {
    try {
      const model = genAI.getGenerativeModel({ model: modelName });
      const result = await model.generateContent("Say: WORKING");
      const text = result.response.text();
      console.log(`✅ ${modelName} — "${text.trim()}"`);
      break; // Stop at first working model
    } catch (err) {
      const msg = err?.message?.slice(0, 120) || String(err).slice(0, 120);
      console.log(`❌ ${modelName} — ${msg}`);
    }
  }
}

test();
