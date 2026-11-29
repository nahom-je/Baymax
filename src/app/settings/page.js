"use client";
import { useState } from "react";
import { Settings, Key, Globe, Heart, Save, Check } from "lucide-react";
import { signIn } from "next-auth/react";

export default function SettingsPage() {
// geminiKey state removed as it was unused (configured in .env.local)
  const [lang, setLang] = useState("en");
  const [saved, setSaved] = useState(false);

  function save() {
    localStorage.setItem("baymax-lang", lang);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  }

  return (
    <div style={{ maxWidth: "600px", margin: "0 auto" }}>
      <div style={{ display: "flex", alignItems: "center", gap: "1rem", marginBottom: "2rem" }}>
        <div style={{ width: 48, height: 48, borderRadius: "16px", background: "var(--cream-dark)", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Settings size={24} color="var(--gray)" />
        </div>
        <div>
          <h1 style={{ fontSize: "1.6rem", fontWeight: 800 }}>Settings</h1>
          <p style={{ color: "var(--gray)", fontSize: "0.88rem" }}>Configure Baymax</p>
        </div>
      </div>

      {/* Gemini API */}
      <div className="baymax-card" style={{ marginBottom: "1.25rem" }}>
        <div style={{ display: "flex", gap: "0.75rem", alignItems: "flex-start", marginBottom: "1rem" }}>
          <div style={{ width: 36, height: 36, borderRadius: "12px", background: "#fef2f2", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
            <Key size={18} color="var(--red)" />
          </div>
          <div>
            <p style={{ fontWeight: 700, fontSize: "0.95rem" }}>Gemini API Key</p>
            <p style={{ fontSize: "0.82rem", color: "var(--gray)" }}>Required for Baymax chat to function. Add to <code style={{ background: "var(--cream)", padding: "1px 5px", borderRadius: "5px" }}>.env.local</code></p>
          </div>
        </div>
        <div style={{ background: "var(--cream)", borderRadius: "12px", padding: "1rem", fontFamily: "monospace", fontSize: "0.85rem", color: "var(--gray)" }}>
          <p>1. Go to <a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer" style={{ color: "var(--red)" }}>aistudio.google.com/apikey</a></p>
          <p style={{ marginTop: "0.4rem" }}>2. Create an API key</p>
          <p style={{ marginTop: "0.4rem" }}>3. Add to <code>baymax/.env.local</code>:</p>
          <p style={{ marginTop: "0.4rem", color: "var(--black)", fontWeight: 700 }}>GEMINI_API_KEY=your_key_here</p>
          <p style={{ marginTop: "0.4rem" }}>4. Restart the dev server</p>
        </div>
      </div>

      {/* Google OAuth */}
      <div className="baymax-card" style={{ marginBottom: "1.25rem" }}>
        <div style={{ display: "flex", gap: "0.75rem", alignItems: "flex-start", marginBottom: "1rem" }}>
          <div style={{ width: 36, height: 36, borderRadius: "12px", background: "#eff6ff", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
            <Globe size={18} color="#3b82f6" />
          </div>
          <div>
            <p style={{ fontWeight: 700, fontSize: "0.95rem" }}>Google Account (Gmail & Calendar)</p>
            <p style={{ fontSize: "0.82rem", color: "var(--gray)" }}>Connect your Google account for Gmail summary and Calendar integration</p>
          </div>
        </div>
        <div style={{ background: "var(--cream)", borderRadius: "12px", padding: "1rem", fontFamily: "monospace", fontSize: "0.85rem", color: "var(--gray)" }}>
          <p>1. Go to <a href="https://console.cloud.google.com" target="_blank" rel="noreferrer" style={{ color: "var(--red)" }}>console.cloud.google.com</a></p>
          <p style={{ marginTop: "0.4rem" }}>2. Create OAuth2 credentials (Web Application)</p>
          <p style={{ marginTop: "0.4rem" }}>3. Add redirect: <code>http://localhost:3000/api/auth/callback/google</code></p>
          <p style={{ marginTop: "0.4rem" }}>4. Add to <code>.env.local</code>:</p>
          <div style={{ marginTop: "0.4rem", color: "var(--black)", fontWeight: 700 }}>
            <p>GOOGLE_CLIENT_ID=...</p>
            <p>GOOGLE_CLIENT_SECRET=...</p>
            <p>NEXTAUTH_SECRET=any_random_string</p>
          </div>
          <button onClick={() => signIn("google")} className="baymax-btn baymax-btn-primary" style={{ marginTop: "1rem", padding: "0.5rem 1rem", fontSize: "0.85rem" }}>
            Connect Google Account
          </button>
        </div>
      </div>

      {/* Telegram */}
      <div className="baymax-card" style={{ marginBottom: "1.25rem" }}>
        <div style={{ display: "flex", gap: "0.75rem", alignItems: "flex-start", marginBottom: "1rem" }}>
          <div style={{ width: 36, height: 36, borderRadius: "12px", background: "#e0f2fe", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
            <div style={{ color: "#0284c7" }}>✈️</div>
          </div>
          <div>
            <p style={{ fontWeight: 700, fontSize: "0.95rem" }}>Telegram Bot Integration</p>
            <p style={{ fontSize: "0.82rem", color: "var(--gray)" }}>Connect Baymax to your Telegram bot for messages and alerts</p>
          </div>
        </div>
        <div style={{ background: "var(--cream)", borderRadius: "12px", padding: "1rem", fontFamily: "monospace", fontSize: "0.85rem", color: "var(--gray)" }}>
          <p>1. Message <a href="https://t.me/botfather" target="_blank" rel="noreferrer" style={{ color: "var(--red)" }}>@BotFather</a> on Telegram</p>
          <p style={{ marginTop: "0.4rem" }}>2. Create a new bot and get your <b>API Token</b></p>
          <p style={{ marginTop: "0.4rem" }}>3. Add it to <code>.env.local</code>:</p>
          <p style={{ marginTop: "0.4rem", color: "var(--black)", fontWeight: 700 }}>TELEGRAM_BOT_TOKEN=your_token</p>
          <p style={{ marginTop: "0.4rem" }}>4. <b>IMPORTANT:</b> Send a message to your bot on Telegram first to "wake it up".</p>
        </div>
      </div>

      {/* Language */}
      <div className="baymax-card" style={{ marginBottom: "1.25rem" }}>
        <div style={{ display: "flex", gap: "0.75rem", alignItems: "center", marginBottom: "1rem" }}>
          <div style={{ width: 36, height: 36, borderRadius: "12px", background: "#dcfce7", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Globe size={18} color="#16a34a" />
          </div>
          <div>
            <p style={{ fontWeight: 700, fontSize: "0.95rem" }}>Language</p>
            <p style={{ fontSize: "0.82rem", color: "var(--gray)" }}>Baymax will auto-detect and respond in your language</p>
          </div>
        </div>
        <div style={{ display: "flex", gap: "0.75rem" }}>
          {[{ value: "en", label: "English" }, { value: "am", label: "አማርኛ (Amharic)" }].map(opt => (
            <button key={opt.value} onClick={() => setLang(opt.value)} style={{
              padding: "0.625rem 1.25rem", borderRadius: "99px",
              border: lang === opt.value ? "2px solid var(--red)" : "1.5px solid var(--cream-dark)",
              background: lang === opt.value ? "var(--red-light)" : "white",
              color: lang === opt.value ? "var(--red)" : "var(--gray)",
              fontFamily: "Nunito, sans-serif", fontWeight: 700, fontSize: "0.88rem",
              cursor: "pointer", transition: "all 0.2s",
            }}>{opt.label}</button>
          ))}
        </div>
      </div>

      <button onClick={save} className="baymax-btn baymax-btn-primary" style={{ width: "100%", justifyContent: "center" }}>
        {saved ? <><Check size={16} /> Saved!</> : <><Save size={16} /> Save Settings</>}
      </button>

      <div style={{ textAlign: "center", marginTop: "2rem", color: "var(--gray)", fontSize: "0.82rem" }}>
        <Heart size={14} fill="var(--red)" color="var(--red)" style={{ display: "inline", marginRight: "4px" }} />
        Baymax — Your personal assistant & best friend
      </div>
    </div>
  );
}
