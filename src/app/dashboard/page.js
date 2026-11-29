"use client";
import { useState, useEffect } from "react";
import { Cloud, TrendingUp, Calendar, Heart, FileText, RefreshCw, MessageSquare, Cpu } from "lucide-react";

// Lightweight markdown → HTML renderer (bold, italic, bullet lists, headers)
function renderMarkdown(text) {
  if (!text) return "";
  return text
    // Escape HTML entities first
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    // Headers ## and #
    .replace(/^### (.+)$/gm, "<strong style='font-size:0.9rem;display:block;margin-top:0.4rem'>$1</strong>")
    .replace(/^## (.+)$/gm, "<strong style='font-size:0.95rem;display:block;margin-top:0.5rem'>$1</strong>")
    .replace(/^# (.+)$/gm, "<strong style='font-size:1rem;display:block;margin-top:0.5rem'>$1</strong>")
    // Bold **text** or __text__
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/__(.+?)__/g, "<strong>$1</strong>")
    // Italic *text* or _text_
    .replace(/\*(.+?)\*/g, "<em>$1</em>")
    .replace(/_(.+?)_/g, "<em>$1</em>")
    // Bullet lists: * item or - item
    .replace(/^[\*\-] (.+)$/gm, "<span style='display:block;padding-left:0.75rem;position:relative'><span style='position:absolute;left:0'>•</span>$1</span>")
    // Sub bullets:   * item
    .replace(/^  [\*\-] (.+)$/gm, "<span style='display:block;padding-left:1.5rem;position:relative;color:var(--gray)'><span style='position:absolute;left:0.75rem'>◦</span>$1</span>")
    // Line breaks
    .replace(/\n/g, "<br/>");
}

function DashCard({ title, icon: Icon, color, children, loading }) {
  const bgStyle = `color-mix(in srgb, ${color} 15%, transparent)`;
  return (
    <div className="baymax-card" style={{ height: "100%", position: "relative" }}>
      <div style={{ display: "flex", alignItems: "center", gap: "0.625rem", marginBottom: "1rem" }}>
        <div style={{ width: 36, height: 36, borderRadius: "12px", background: bgStyle, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Icon size={18} color={color} />
        </div>
        <p style={{ fontWeight: 700, fontSize: "0.92rem" }}>{title}</p>
      </div>
      {loading ? (
        <div style={{ display: "flex", alignItems: "center", gap: "8px", color: "var(--gray)", fontSize: "0.85rem" }}>
          <RefreshCw size={14} className="animate-spin-slow" /> Loading...
        </div>
      ) : children}
    </div>
  );
}

const today = new Date().toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" });
const todayKey = new Date().toISOString().split("T")[0];

function weatherDesc(code) {
  if (code === 0) return "☀️ Clear sky";
  if (code <= 3) return "⛅ Partly cloudy";
  if (code <= 48) return "🌫️ Foggy";
  if (code <= 67) return "🌧️ Rainy";
  if (code <= 77) return "❄️ Snowy";
  if (code <= 82) return "🌦️ Showers";
  return "⛈️ Thunderstorm";
}

export default function DashboardPage() {
  const [weather, setWeather] = useState(null);
  const [rate, setRate] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [dailyNote, setDailyNote] = useState(null);
  const [techNews, setTechNews] = useState(null);
  const [telegramMsgs, setTelegramMsgs] = useState([]);
  const [calendarEvents, setCalendarEvents] = useState([]);
  const [calendarError, setCalendarError] = useState(null);

  const [loadingWeather, setLoadingWeather] = useState(true);
  const [loadingRate, setLoadingRate] = useState(true);
  const [loadingNews, setLoadingNews] = useState(true);
  const [loadingTG, setLoadingTG] = useState(true);
  const [loadingCalendar, setLoadingCalendar] = useState(true);

  useEffect(() => {
    // Weather — Addis Ababa (free Open-Meteo)
    fetch("https://api.open-meteo.com/v1/forecast?latitude=9.03&longitude=38.74&current=temperature_2m,weathercode,windspeed_10m&timezone=Africa/Addis_Ababa")
      .then(r => r.json())
      .then(d => {
        const code = d.current.weathercode;
        const temp = d.current.temperature_2m;
        const wind = d.current.windspeed_10m;
        const condition = weatherDesc(code);
        setWeather({ temp, condition, wind });
      }).catch(() => setWeather({ temp: "—", condition: "Unavailable", wind: "—" }))
      .finally(() => setLoadingWeather(false));

    // USD→ETB rate (free API)
    fetch("https://api.exchangerate-api.com/v4/latest/USD")
      .then(r => r.json())
      .then(d => setRate(d.rates?.ETB?.toFixed(2) || "—"))
      .catch(() => setRate("~132"))
      .finally(() => setLoadingRate(false));

    // Tasks from global vault API
    fetch("/api/tasks")
      .then(r => r.json())
      .then(d => {
        if (d.tasks) {
          setTasks(d.tasks.filter(t => !t.done).slice(0, 3));
        }
      })
      .catch(() => {});

    // Daily note
    fetch(`/api/obsidian?path=05-Periodic-Notes/${todayKey}.md`)
      .then(r => r.json())
      .then(d => { if (d.content) setDailyNote(d.content.slice(0, 300)); })
      .catch(() => {});
      
    // Fetch Tech News
    fetch("/api/tech-news")
      .then(r => r.json())
      .then(d => setTechNews(d.summary))
      .catch(() => setTechNews("Could not load tech news today."))
      .finally(() => setLoadingNews(false));

    // Fetch Telegram
    fetch("/api/telegram")
      .then(r => r.json())
      .then(d => {
        if (d.messages) setTelegramMsgs(d.messages);
      })
      .catch(() => setTelegramMsgs([]))
      .finally(() => setLoadingTG(false));

    // Fetch Calendar
    fetch("/api/calendar")
      .then(async r => {
        if (r.status === 401) {
          setCalendarError("unauthorized");
          return null;
        }
        return r.json();
      })
      .then(d => {
        if (d && d.events) setCalendarEvents(d.events);
      })
      .catch(() => setCalendarError("error"))
      .finally(() => setLoadingCalendar(false));
      
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      fetch("/api/telegram")
        .then(r => r.json())
        .then(d => { if (d.messages) setTelegramMsgs(d.messages); })
        .catch(() => {});
    }, 30000); // Poll every 30s
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  return (
    <div style={{ maxWidth: "980px", margin: "0 auto" }}>
      {/* Header */}
      <div style={{ marginBottom: "2rem" }}>
        <h1 style={{ fontSize: "1.8rem", fontWeight: 800, marginBottom: "0.25rem" }}>
          {greeting}, Nahom 👋
        </h1>
        <p style={{ color: "var(--gray)", fontSize: "0.9rem" }}>{today} · Addis Ababa, Ethiopia</p>
      </div>

      {/* Baymax tip */}
      <div style={{
        background: "linear-gradient(135deg, var(--red), var(--red-dark))",
        borderRadius: "24px", padding: "1.25rem 1.5rem",
        marginBottom: "2rem", display: "flex", alignItems: "center", gap: "1rem",
        color: "white",
        boxShadow: "0 8px 32px var(--red-light)"
      }}>
        <span style={{ fontSize: "2rem" }}>🤖</span>
        <div>
          <p style={{ fontWeight: 700, fontSize: "0.95rem" }}>Baymax says:</p>
          <p style={{ fontSize: "0.88rem", opacity: 0.9 }}>&ldquo;Hello. I have prepared your daily briefing. I am here to help you get through your day successfully. ❤️&rdquo;</p>
        </div>
      </div>

      {/* Grid */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "1.25rem", marginBottom: "1.25rem" }}>
        {/* Weather */}
        <DashCard title="Addis Ababa Weather" icon={Cloud} color="#3b82f6" loading={loadingWeather}>
          {weather && <>
            <p style={{ fontSize: "2.2rem", fontWeight: 800, marginBottom: "0.25rem" }}>{weather.temp}°C</p>
            <p style={{ fontSize: "0.88rem", color: "var(--gray)" }}>{weather.condition}</p>
            <p style={{ fontSize: "0.78rem", color: "var(--gray)", marginTop: "0.25rem" }}>💨 Wind: {weather.wind} km/h</p>
          </>}
        </DashCard>

        {/* USD→ETB */}
        <DashCard title="USD → ETB Rate" icon={TrendingUp} color="#16a34a" loading={loadingRate}>
          {rate && <>
            <p style={{ fontSize: "2rem", fontWeight: 800, color: "#16a34a", marginBottom: "0.25rem" }}>1 USD</p>
            <p style={{ fontSize: "1.2rem", fontWeight: 700 }}>= {rate} ETB</p>
            <p style={{ fontSize: "0.75rem", color: "var(--gray)", marginTop: "0.25rem" }}>Live rate</p>
          </>}
        </DashCard>

        {/* Calendar */}
        <DashCard title="Today's Schedule" icon={Calendar} color="#7c3aed" loading={loadingCalendar}>
          {calendarError === "unauthorized" ? (
            <>
              <p style={{ fontSize: "0.85rem", color: "var(--gray)", marginBottom: "0.5rem" }}>Connect Google Calendar to see events.</p>
              <a href="/settings" style={{ fontSize: "0.83rem", color: "var(--red)", fontWeight: 700, textDecoration: "none" }}>
                Connect in Settings →
              </a>
            </>
          ) : calendarError === "error" ? (
            <p style={{ fontSize: "0.85rem", color: "var(--gray)" }}>Failed to load calendar.</p>
          ) : calendarEvents.length === 0 ? (
            <p style={{ fontSize: "0.85rem", color: "var(--gray)" }}>No events today. Enjoy your day! ❤️</p>
          ) : (
            <div style={{ maxHeight: "150px", overflowY: "auto" }}>
              {calendarEvents.map((event, i) => {
                const start = event.start?.dateTime ? new Date(event.start.dateTime) : (event.start?.date ? new Date(event.start.date) : null);
                const isToday = start && start.toDateString() === new Date().toDateString();
                const dateStr = start ? start.toLocaleDateString([], { month: 'short', day: 'numeric' }) : "";
                const timeStr = event.start?.dateTime 
                  ? new Date(event.start.dateTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                  : "All Day";

                return (
                  <div key={i} style={{ marginBottom: "0.6rem", display: "flex", alignItems: "flex-start", gap: "8px" }}>
                    <div style={{ width: 4, height: 16, background: isToday ? "var(--red)" : "var(--gray)", borderRadius: 2, marginTop: 2, flexShrink: 0 }} />
                    <div style={{ flex: 1 }}>
                      <p style={{ fontSize: "0.85rem", fontWeight: 600, color: "var(--black)" }}>{event.summary}</p>
                      <p style={{ fontSize: "0.72rem", color: "var(--gray)" }}>
                        {!isToday && <span style={{ fontWeight: 700, marginRight: 4 }}>{dateStr}</span>}
                        {timeStr}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </DashCard>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.25rem" }}>
        {/* Top Tasks */}
        <DashCard title="Top Tasks" icon={FileText} color="#f59e0b">
          {tasks.length === 0 ? (
            <p style={{ fontSize: "0.85rem", color: "var(--gray)" }}>No pending tasks. You are doing very well! ❤️</p>
          ) : tasks.map((t, i) => (
            <div key={t.id} style={{ display: "flex", alignItems: "center", gap: "0.625rem", marginBottom: "0.5rem" }}>
              <div style={{ width: 22, height: 22, borderRadius: "6px", background: "var(--red-light)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                <span style={{ fontSize: "0.7rem", fontWeight: 800, color: "var(--red)" }}>{i + 1}</span>
              </div>
              <p style={{ fontSize: "0.88rem", fontWeight: 500 }}>{t.text}</p>
            </div>
          ))}
          <a href="/tasks" style={{ fontSize: "0.8rem", color: "var(--red)", fontWeight: 700, textDecoration: "none", display: "block", marginTop: "0.75rem" }}>
            View all tasks →
          </a>
        </DashCard>


        {/* Tech World Update */}
        <DashCard title="Tech World Update" icon={Cpu} color="#0bdba4" loading={loadingNews}>
           <p style={{ fontSize: "0.85rem", color: "var(--gray)", lineHeight: 1.6, whiteSpace: "pre-wrap" }}>
             {techNews}
           </p>
        </DashCard>

        {/* Telegram Messages */}
        <DashCard 
          title="Recent Telegrams" 
          icon={MessageSquare} 
          color="#0284c7" 
          loading={loadingTG}
        >
          <div style={{ position: "absolute", top: "1rem", right: "1rem", zIndex: 10 }}>
             <button 
               onClick={() => {
                 setLoadingTG(true);
                 fetch("/api/telegram")
                   .then(r => r.json())
                   .then(d => { if (d.messages) setTelegramMsgs(d.messages); })
                   .finally(() => setLoadingTG(false));
               }}
               style={{ background: "none", border: "none", cursor: "pointer", color: "var(--gray)" }}
               title="Refresh Telegram"
             >
               <RefreshCw size={14} className={loadingTG ? "animate-spin-slow" : ""} />
             </button>
          </div>
          <div style={{ maxHeight: "280px", overflowY: "auto", paddingRight: "0.5rem" }}>
            {telegramMsgs.length === 0 ? (
              <p style={{ fontSize: "0.85rem", color: "var(--gray)" }}>No unread messages. 📭</p>
            ) : telegramMsgs.slice().reverse().map((m, i) => (
              <div key={i} style={{ marginBottom: "0.75rem", borderBottom: i !== telegramMsgs.length - 1 ? "1px solid var(--cream-dark)" : "none", paddingBottom: "0.5rem" }}>
                <p style={{ fontSize: "0.85rem", fontWeight: 700, color: "var(--black)", marginBottom: "0.25rem" }}>{m.from}</p>
                <div
                  style={{ fontSize: "0.82rem", color: "var(--gray)", lineHeight: 1.6 }}
                  dangerouslySetInnerHTML={{ __html: renderMarkdown(m.text) }}
                />
                <p style={{ fontSize: "0.7rem", color: "var(--gray)", opacity: 0.5, marginTop: "4px" }}>{m.date}</p>
              </div>
            ))}
          </div>
        </DashCard>

      </div>

      {/* Daily Note preview */}
      {dailyNote && (
        <div className="baymax-card" style={{ marginTop: "1.25rem" }}>
          <p style={{ fontWeight: 700, marginBottom: "0.5rem", fontSize: "0.92rem" }}>📝 Today&apos;s Obsidian Note</p>
          <p style={{ fontSize: "0.85rem", color: "var(--gray)", lineHeight: 1.7, fontFamily: "monospace", whiteSpace: "pre-wrap" }}>{dailyNote}…</p>
        </div>
      )}
    </div>
  );
}
