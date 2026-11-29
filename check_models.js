const fs = require('fs');
const env = fs.readFileSync('.env.local', 'utf8');
const apiKey = env.split('\n').find(line => line.startsWith('GEMINI_API_KEY=')).split('=')[1].trim();
process.env.GEMINI_API_KEY = apiKey;
const { GoogleGenerativeAI } = require('@google/generative-ai');

async function checkModels() {
  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  try {
    const models = ["gemini-2.5-flash", "gemini-2.0-flash", "gemini-2.0-flash-lite-preview-02-05", "gemini-2.0-flash-lite", "gemini-1.5-flash", "gemini-1.5-pro", "gemini-1.5-flash-8b"];
    const results = {};
    for (const m of models) {
        try {
            const model = genAI.getGenerativeModel({ model: m });
            await model.generateContent("hello");
            results[m] = "WORKS";
        } catch(e) {
            results[m] = "FAILED: " + (e.message.split('\n')[0].substring(0, 100)); // only first 100 chars of第一 line
        }
    }
    fs.writeFileSync('out.json', JSON.stringify(results, null, 2));
  } catch (e) {
    console.error("Fetch failed:", e);
  }
}

checkModels();
