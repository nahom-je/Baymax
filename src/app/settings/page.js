"use client";
import { useState, useEffect } from "react";
import {
  Settings,
  Key,
  Globe,
  Heart,
  Save,
  Check,
  Sparkles,
  Brain,
  ShieldCheck,
  User,
} from "lucide-react";
import { signIn } from "next-auth/react";

const TONE_OPTIONS = [
  { value: "best_friend", label: "Best Friend (Warm & Casual)" },
  { value: "executive", label: "Executive (Crisp & Structured)" },
  { value: "coach", label: "Coach (Supportive & Goal-Driven)" },
  { value: "minimalist", label: "Minimalist (Direct & Brief)" },
  { value: "custom", label: "Custom Instructions" },
];

const KNOWLEDGE_LABELS = [
  { key: "soul", label: "SOUL.md (Personality & Values)" },
  { key: "user", label: "USER.md (About User)" },
  { key: "memory", label: "MEMORY.md (Long-term Memory)" },
  { key: "facts", label: "facts.md (Stored Facts)" },
  { key: "preferences", label: "preferences.md (Preferences)" },
  { key: "decisions", label: "decisions.md (Past Decisions)" },
];

const CAPABILITY_LABELS = [
  { key: "tasks", label: "Task Creation" },
  { key: "budget", label: "Budget Logging" },
  { key: "memoryWrite", label: "Auto Memory Extraction" },
  { key: "gmailRead", label: "Read Gmail Context" },
  { key: "gmailSend", label: "Send Emails" },
  { key: "calendarRead", label: "Read Google Calendar" },
  { key: "telegramRead", label: "Read Telegram Group Logs" },
  { key: "telegramSend", label: "Send Telegram Messages" },
];

export default function SettingsPage() {
  const [config, setConfig] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/config")
      .then((res) => res.json())
      .then((data) => {
        if (data.config) setConfig(data.config);
      })
      .catch(() => setError("Failed to load assistant configuration."));
  }, []);

  async function save() {
    if (!config) return;
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(config),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Save failed");
      setConfig(data.config);
      localStorage.setItem("baymax-lang", data.config.user?.preferredLanguage || "auto");
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch (e) {
      setError(e.message || "Could not save settings.");
    } finally {
      setSaving(false);
    }
  }

  const inputStyle = {
    width: "100%",
    padding: "0.65rem 0.85rem",
    borderRadius: "12px",
    border: "1.5px solid var(--cream-dark)",
    background: "var(--cream)",
    color: "var(--black)",
    fontFamily: "Nunito, sans-serif",
    fontSize: "0.9rem",
    outline: "none",
  };

  const labelStyle = {
    display: "block",
    fontSize: "0.8rem",
    fontWeight: 700,
    color: "var(--gray)",
    marginBottom: "0.35rem",
  };

  return (
    <div style={{ maxWidth: "680px", margin: "0 auto", paddingBottom: "3rem" }}>
      <div style={{ display: "flex", alignItems: "center", gap: "1rem", marginBottom: "2rem" }}>
        <div style={{ width: 48, height: 48, borderRadius: "16px", background: "var(--cream-dark)", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Settings size={24} color="var(--gray)" />
        </div>
        <div>
          <h1 style={{ fontSize: "1.6rem", fontWeight: 800 }}>Settings</h1>
          <p style={{ color: "var(--gray)", fontSize: "0.88rem" }}>
            Customize your Personal Assistant&apos;s persona, memory, and capabilities
          </p>
        </div>
      </div>

      {error && (
        <div className="baymax-card" style={{ marginBottom: "1.25rem", borderColor: "var(--red)", color: "var(--red)" }}>
          {error}
        </div>
      )}

      {config && (
        <>
          {/* Persona & Tone */}
          <div className="baymax-card" style={{ marginBottom: "1.25rem" }}>
            <div style={{ display: "flex", gap: "0.75rem", alignItems: "center", marginBottom: "1rem" }}>
              <div style={{ width: 36, height: 36, borderRadius: "12px", background: "#fef2f2", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <Sparkles size={18} color="var(--red)" />
              </div>
              <div>
                <p style={{ fontWeight: 700, fontSize: "0.95rem" }}>Assistant Persona</p>
                <p style={{ fontSize: "0.82rem", color: "var(--gray)" }}>Tailor name, greeting, and communication style</p>
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.85rem", marginBottom: "0.85rem" }}>
              <div>
                <label style={labelStyle}>Assistant Name</label>
                <input
                  style={inputStyle}
                  value={config.assistantName || ""}
                  onChange={(e) => setConfig({ ...config, assistantName: e.target.value })}
                />
              </div>
              <div>
                <label style={labelStyle}>Tone Preset</label>
                <select
                  style={inputStyle}
                  value={config.tonePreset || "best_friend"}
                  onChange={(e) => setConfig({ ...config, tonePreset: e.target.value })}
                >
                  {TONE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </div>
            </div>

            <div style={{ marginBottom: "0.85rem" }}>
              <label style={labelStyle}>Greeting Message</label>
              <input
                style={inputStyle}
                value={config.greetingMessage || ""}
                onChange={(e) => setConfig({ ...config, greetingMessage: e.target.value })}
              />
            </div>

            <div style={{ marginBottom: "0.85rem" }}>
              <label style={labelStyle}>Emoji Style</label>
              <div style={{ display: "flex", gap: "0.5rem" }}>
                {[
                  { value: "none", label: "None" },
                  { value: "subtle", label: "Subtle" },
                  { value: "expressive", label: "Expressive" },
                ].map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setConfig({ ...config, emojiStyle: opt.value })}
                    style={{
                      padding: "0.45rem 1rem",
                      borderRadius: "99px",
                      border: config.emojiStyle === opt.value ? "2px solid var(--red)" : "1.5px solid var(--cream-dark)",
                      background: config.emojiStyle === opt.value ? "var(--red-light)" : "var(--white)",
                      color: config.emojiStyle === opt.value ? "var(--red)" : "var(--gray)",
                      fontWeight: 700,
                      fontSize: "0.82rem",
                      cursor: "pointer",
                    }}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label style={labelStyle}>Custom Instructions (Optional)</label>
              <textarea
                rows={3}
                style={{ ...inputStyle, resize: "vertical" }}
                placeholder="Add domain-specific rules, workflows, or preferences..."
                value={config.customInstructions || ""}
                onChange={(e) => setConfig({ ...config, customInstructions: e.target.value })}
              />
            </div>
          </div>

          {/* User Profile & Preferences */}
          <div className="baymax-card" style={{ marginBottom: "1.25rem" }}>
            <div style={{ display: "flex", gap: "0.75rem", alignItems: "center", marginBottom: "1rem" }}>
              <div style={{ width: 36, height: 36, borderRadius: "12px", background: "#dcfce7", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <User size={18} color="#16a34a" />
              </div>
              <div>
                <p style={{ fontWeight: 700, fontSize: "0.95rem" }}>User Profile &amp; Locale</p>
                <p style={{ fontSize: "0.82rem", color: "var(--gray)" }}>Used across Chat, Voice, Budget, and Telegram</p>
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.85rem", marginBottom: "0.85rem" }}>
              <div>
                <label style={labelStyle}>Your Name</label>
                <input
                  style={inputStyle}
                  value={config.user?.displayName || ""}
                  onChange={(e) =>
                    setConfig({ ...config, user: { ...config.user, displayName: e.target.value } })
                  }
                />
              </div>
              <div>
                <label style={labelStyle}>Preferred Nicknames</label>
                <input
                  style={inputStyle}
                  value={config.user?.nicknames || ""}
                  onChange={(e) =>
                    setConfig({ ...config, user: { ...config.user, nicknames: e.target.value } })
                  }
                />
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.85rem" }}>
              <div>
                <label style={labelStyle}>Default Currency</label>
                <input
                  style={inputStyle}
                  placeholder="ETB, USD, EUR..."
                  value={config.user?.currency || "ETB"}
                  onChange={(e) =>
                    setConfig({ ...config, user: { ...config.user, currency: e.target.value } })
                  }
                />
              </div>
              <div>
                <label style={labelStyle}>Language</label>
                <select
                  style={inputStyle}
                  value={config.user?.preferredLanguage || "auto"}
                  onChange={(e) =>
                    setConfig({ ...config, user: { ...config.user, preferredLanguage: e.target.value } })
                  }
                >
                  <option value="auto">Auto-Detect (English / Amharic)</option>
                  <option value="en">English</option>
                  <option value="am">አማርኛ (Amharic)</option>
                </select>
              </div>
            </div>
          </div>

          {/* Knowledge Sources */}
          <div className="baymax-card" style={{ marginBottom: "1.25rem" }}>
            <div style={{ display: "flex", gap: "0.75rem", alignItems: "center", marginBottom: "1rem" }}>
              <div style={{ width: 36, height: 36, borderRadius: "12px", background: "#f3e8ff", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <Brain size={18} color="#9333ea" />
              </div>
              <div>
                <p style={{ fontWeight: 700, fontSize: "0.95rem" }}>Obsidian Brain Sources</p>
                <p style={{ fontSize: "0.82rem", color: "var(--gray)" }}>Choose which 13-Brain files are loaded into context</p>
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.5rem" }}>
              {KNOWLEDGE_LABELS.map(({ key, label }) => (
                <label key={key} style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.85rem", cursor: "pointer", padding: "0.35rem 0" }}>
                  <input
                    type="checkbox"
                    checked={Boolean(config.knowledgeSources?.[key])}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        knowledgeSources: { ...config.knowledgeSources, [key]: e.target.checked },
                      })
                    }
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Capabilities & Safety Confirmations */}
          <div className="baymax-card" style={{ marginBottom: "1.25rem" }}>
            <div style={{ display: "flex", gap: "0.75rem", alignItems: "center", marginBottom: "1rem" }}>
              <div style={{ width: 36, height: 36, borderRadius: "12px", background: "#fef3c7", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <ShieldCheck size={18} color="#d97706" />
              </div>
              <div>
                <p style={{ fontWeight: 700, fontSize: "0.95rem" }}>Capabilities &amp; Safety Gates</p>
                <p style={{ fontSize: "0.82rem", color: "var(--gray)" }}>Toggle tools and require confirmation before external sends</p>
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.5rem", marginBottom: "0.85rem" }}>
              {CAPABILITY_LABELS.map(({ key, label }) => (
                <label key={key} style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.85rem", cursor: "pointer", padding: "0.35rem 0" }}>
                  <input
                    type="checkbox"
                    checked={Boolean(config.capabilities?.[key])}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        capabilities: { ...config.capabilities, [key]: e.target.checked },
                      })
                    }
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>

            <div style={{ borderTop: "1px solid var(--cream-dark)", paddingTop: "0.75rem", display: "flex", flexDirection: "column", gap: "0.45rem" }}>
              <label style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.85rem", fontWeight: 600, cursor: "pointer" }}>
                <input
                  type="checkbox"
                  checked={Boolean(config.confirmations?.send_email)}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      confirmations: { ...config.confirmations, send_email: e.target.checked },
                    })
                  }
                />
                <span>Require confirmation before sending emails</span>
              </label>
              <label style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.85rem", fontWeight: 600, cursor: "pointer" }}>
                <input
                  type="checkbox"
                  checked={Boolean(config.confirmations?.send_telegram)}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      confirmations: { ...config.confirmations, send_telegram: e.target.checked },
                    })
                  }
                />
                <span>Require confirmation before sending Telegram messages</span>
              </label>
            </div>
          </div>

          <button
            onClick={save}
            disabled={saving}
            className="baymax-btn baymax-btn-primary"
            style={{ width: "100%", justifyContent: "center", marginBottom: "1.5rem" }}
          >
            {saved ? (
              <><Check size={16} /> Saved to Vault!</>
            ) : (
              <><Save size={16} /> {saving ? "Saving..." : "Save Assistant Configuration"}</>
            )}
          </button>
        </>
      )}

      {/* Gemini API */}
      <div className="baymax-card" style={{ marginBottom: "1.25rem" }}>
        <div style={{ display: "flex", gap: "0.75rem", alignItems: "flex-start", marginBottom: "1rem" }}>
          <div style={{ width: 36, height: 36, borderRadius: "12px", background: "#fef2f2", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
            <Key size={18} color="var(--red)" />
          </div>
          <div>
            <p style={{ fontWeight: 700, fontSize: "0.95rem" }}>Gemini API Key</p>
            <p style={{ fontSize: "0.82rem", color: "var(--gray)" }}>Required for chat to function. Add to <code style={{ background: "var(--cream)", padding: "1px 5px", borderRadius: "5px" }}>.env.local</code></p>
          </div>
        </div>
        <div style={{ background: "var(--cream)", borderRadius: "12px", padding: "1rem", fontFamily: "monospace", fontSize: "0.85rem", color: "var(--gray)" }}>
          <p>1. Go to <a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer" style={{ color: "var(--red)" }}>aistudio.google.com/apikey</a></p>
          <p style={{ marginTop: "0.4rem" }}>2. Create an API key</p>
          <p style={{ marginTop: "0.4rem" }}>3. Add to <code>BayMax/.env.local</code>:</p>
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
            <p style={{ fontWeight: 700, fontSize: "0.95rem" }}>Google Account (Gmail &amp; Calendar)</p>
            <p style={{ fontSize: "0.82rem", color: "var(--gray)" }}>Connect your Google account for Gmail summary and Calendar integration</p>
          </div>
        </div>
        <div style={{ background: "var(--cream)", borderRadius: "12px", padding: "1rem", fontFamily: "monospace", fontSize: "0.85rem", color: "var(--gray)" }}>
          <p>1. Go to <a href="https://console.cloud.google.com" target="_blank" rel="noreferrer" style={{ color: "var(--red)" }}>console.cloud.google.com</a></p>
          <p style={{ marginTop: "0.4rem" }}>2. Create OAuth2 credentials (Web Application)</p>
          <p style={{ marginTop: "0.4rem" }}>3. Add redirect: <code>http://localhost:3000/api/auth/callback/google</code></p>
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
          <p style={{ marginTop: "0.4rem" }}>3. Add <code>TELEGRAM_BOT_TOKEN</code> and <code>TELEGRAM_OWNER_ID</code> to <code>.env.local</code></p>
        </div>
      </div>

      <div style={{ textAlign: "center", marginTop: "2rem", color: "var(--gray)", fontSize: "0.82rem" }}>
        <Heart size={14} fill="var(--red)" color="var(--red)" style={{ display: "inline", marginRight: "4px" }} />
        {config?.assistantName || "Baymax"} — Customizable Personal Assistant
      </div>
    </div>
  );
}
