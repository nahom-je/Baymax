"use client";
import { useState, useRef, useEffect } from "react";
import { Send, Mic, Paperclip, Volume2, VolumeX, PlusCircle } from "lucide-react";

const DEFAULT_GREETING = "Hey! It's Baymax, what's up? ❤️";

const MODES = [
  { value: "default", label: "Default" },
  { value: "companion", label: "Companion" },
  { value: "coding", label: "Coding" },
  { value: "research", label: "Research" },
];

function BaymaxAvatar({ size = 44 }) {
  return (
    <div style={{
      width: size, height: size, borderRadius: "50%",
      background: "var(--white)", border: "2px solid var(--cream-dark)",
      display: "flex", alignItems: "center", justifyContent: "center",
      flexDirection: "column", gap: 2,
      boxShadow: "0 4px 16px rgba(0,0,0,0.1)",
      flexShrink: 0,
    }}>
      <div style={{ display: "flex", gap: 6, marginTop: 6 }}>
        {[0, 0.15].map((delay, i) => (
          <div key={i} className="animate-blink" style={{
            width: size * 0.16, height: size * 0.16,
            borderRadius: "50%", background: "var(--black)",
            animationDelay: `${delay}s`
          }} />
        ))}
      </div>
      <div style={{
        width: size * 0.42, height: size * 0.18,
        borderBottom: "2.5px solid #CA1F26",
        borderLeft: "2px solid #CA1F26",
        borderRight: "2px solid #CA1F26",
        borderRadius: "0 0 12px 12px",
        marginTop: 1,
      }} />
    </div>
  );
}

function DotsLoader() {
  return (
    <div className="dots-loader">
      <span /><span /><span />
    </div>
  );
}

// Lightweight markdown → HTML (bold, italic, bullets, headers)
function renderMarkdown(text) {
  if (!text) return "";
  return text
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/^### (.+)$/gm, "<strong style='font-size:0.9em;display:block;margin-top:0.5rem;margin-bottom:0.2rem'>$1</strong>")
    .replace(/^## (.+)$/gm, "<strong style='font-size:1em;display:block;margin-top:0.6rem;margin-bottom:0.2rem'>$1</strong>")
    .replace(/^# (.+)$/gm, "<strong style='font-size:1.05em;display:block;margin-top:0.6rem;margin-bottom:0.2rem'>$1</strong>")
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/__(.+?)__/g, "<strong>$1</strong>")
    .replace(/\*(.+?)\*/g, "<em>$1</em>")
    .replace(/_([^_]+?)_/g, "<em>$1</em>")
    .replace(/^  [\*\-] (.+)$/gm, "<span style='display:block;padding-left:1.5rem;position:relative'><span style='position:absolute;left:0.75rem;color:inherit'>◦</span>$1</span>")
    .replace(/^[\*\-] (.+)$/gm, "<span style='display:block;padding-left:1rem;position:relative;margin-top:0.15rem'><span style='position:absolute;left:0;color:inherit'>•</span>$1</span>")
    .replace(/\n/g, "<br/>");
}

function MessageBubble({ message, userInitial = "U", onConfirmAction, onCancelAction }) {
  const isUser = message.role === "user";
  return (
    <div className={`animate-fade-in-up`} style={{
      display: "flex",
      justifyContent: isUser ? "flex-end" : "flex-start",
      alignItems: "flex-end",
      gap: "10px",
      marginBottom: "1.25rem",
    }}>
      {!isUser && <BaymaxAvatar size={38} />}
      <div>
        <div className={isUser ? "chat-bubble-user" : "chat-bubble-baymax"}>
          {message.loading ? <DotsLoader /> : (
            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              {message.image && (
                <img src={message.image} alt="Uploaded" style={{ maxWidth: "100%", borderRadius: "8px", maxHeight: "250px", objectFit: "contain" }} />
              )}
              {message.content && (
                isUser ? (
                  <p style={{ fontSize: "0.95rem", lineHeight: 1.65, whiteSpace: "pre-wrap" }}>
                    {message.content}
                  </p>
                ) : (
                  <div
                    style={{ fontSize: "0.95rem", lineHeight: 1.65 }}
                    dangerouslySetInnerHTML={{ __html: renderMarkdown(message.content) }}
                  />
                )
              )}
              {message.pendingAction && (
                <div style={{
                  marginTop: "6px",
                  padding: "0.75rem",
                  borderRadius: "12px",
                  background: "var(--cream)",
                  border: "1px solid var(--cream-dark)",
                  fontSize: "0.85rem",
                }}>
                  {message.pendingAction.action === "send_email" && (
                    <div style={{ marginBottom: "0.6rem" }}>
                      <div><strong>To:</strong> {message.pendingAction.to}</div>
                      <div><strong>Subject:</strong> {message.pendingAction.subject}</div>
                      <div style={{ marginTop: "4px", whiteSpace: "pre-wrap", color: "var(--gray)" }}>{message.pendingAction.body}</div>
                    </div>
                  )}
                  {message.pendingAction.action === "send_telegram" && (
                    <div style={{ marginBottom: "0.6rem" }}>
                      <div><strong>Chat ID:</strong> {message.pendingAction.chatId}</div>
                      <div style={{ marginTop: "4px", whiteSpace: "pre-wrap", color: "var(--gray)" }}>{message.pendingAction.text}</div>
                    </div>
                  )}
                  <div style={{ display: "flex", gap: "8px" }}>
                    <button
                      onClick={() => onConfirmAction(message.id, message.pendingAction)}
                      className="baymax-btn baymax-btn-primary"
                      style={{ padding: "0.35rem 0.9rem", fontSize: "0.8rem" }}
                    >
                      Confirm &amp; Send
                    </button>
                    <button
                      onClick={() => onCancelAction(message.id)}
                      className="baymax-btn"
                      style={{ padding: "0.35rem 0.9rem", fontSize: "0.8rem", background: "var(--white)", border: "1px solid var(--cream-dark)" }}
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
        {message.timestamp && (
          <p style={{
            fontSize: "0.7rem",
            color: "var(--gray)",
            marginTop: "4px",
            textAlign: isUser ? "right" : "left",
            paddingLeft: isUser ? 0 : "4px",
          }}>
            {message.timestamp}
          </p>
        )}
      </div>
      {isUser && (
        <div style={{
          width: 38, height: 38, borderRadius: "50%",
          background: "var(--red)", display: "flex",
          alignItems: "center", justifyContent: "center",
          flexShrink: 0
        }}>
          <span style={{ color: "white", fontSize: "0.9rem", fontWeight: 700 }}>{userInitial}</span>
        </div>
      )}
    </div>
  );
}

export default function ChatPage() {
  const [messages, setMessages] = useState([{ id: 1, role: "assistant", content: DEFAULT_GREETING, timestamp: "" }]);
  const [assistantName, setAssistantName] = useState("Baymax");
  const [greeting, setGreeting] = useState(DEFAULT_GREETING);
  const [userInitial, setUserInitial] = useState("U");
  const [mode, setMode] = useState("default");
  const [isMounted, setIsMounted] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [uploadedImage, setUploadedImage] = useState(null);
  const [retryCountdown, setRetryCountdown] = useState(0);
  const [lastErrorStatus, setLastErrorStatus] = useState(null);
  
  const bottomRef = useRef(null);
  const inputRef = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    setIsMounted(true);
    let activeGreeting = DEFAULT_GREETING;
    fetch("/api/config")
      .then((res) => res.json())
      .then((data) => {
        if (data?.config) {
          const cfg = data.config;
          if (cfg.assistantName) setAssistantName(cfg.assistantName);
          if (cfg.greetingMessage) {
            activeGreeting = cfg.greetingMessage;
            setGreeting(cfg.greetingMessage);
          }
          const initial = (cfg.user?.displayName || "U").trim().charAt(0).toUpperCase() || "U";
          setUserInitial(initial);
          setMessages((prev) =>
            prev.length === 1 && prev[0].id === 1 && !localStorage.getItem("baymax_chat_history")
              ? [{ id: 1, role: "assistant", content: activeGreeting, timestamp: formatTime(new Date()) }]
              : prev
          );
        }
      })
      .catch(() => {});

    try {
      const saved = localStorage.getItem("baymax_chat_history");
      if (saved) {
        setMessages(JSON.parse(saved));
      } else {
        setMessages([{ id: 1, role: "assistant", content: activeGreeting, timestamp: formatTime(new Date()) }]);
      }
    } catch {
      setMessages([{ id: 1, role: "assistant", content: activeGreeting, timestamp: formatTime(new Date()) }]);
    }
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Persist chat to localStorage whenever messages change
  useEffect(() => {
    if (typeof window !== "undefined" && messages.length > 0) {
      // Don't save loading messages
      const toSave = messages.filter(m => !m.loading);
      localStorage.setItem("baymax_chat_history", JSON.stringify(toSave));
    }
  }, [messages]);

  useEffect(() => {
    if (retryCountdown > 0) {
      const timer = setTimeout(() => setRetryCountdown(prev => prev - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [retryCountdown]);

  function speak(text) {
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    // Remove emojis for cleaner speech
    utterance.text = text.replace(/([\u2700-\u27BF]|[\uE000-\uF8FF]|\uD83C[\uDC00-\uDFFF]|\uD83D[\uDC00-\uDFFF]|[\u2011-\u26FF]|\uD83E[\uDD10-\uDDFF])/g, '').trim();
    window.speechSynthesis.speak(utterance);
  }

  function handleImageUpload(e) {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      setUploadedImage(event.target.result);
    };
    reader.readAsDataURL(file);
  }

  function formatTime(date) {
    return date.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });
  }

  async function sendMessage() {
    if ((!input.trim() && !uploadedImage) || loading) return;
    const userMsg = {
      id: Date.now(),
      role: "user",
      content: input.trim(),
      image: uploadedImage,
      timestamp: formatTime(new Date()),
    };
    const loadingMsg = { id: Date.now() + 1, role: "assistant", loading: true, content: "" };

    setMessages((prev) => [...prev, userMsg, loadingMsg]);
    setInput("");
    setUploadedImage(null);
    setLoading(true);

    try {
      const allMessages = [...messages, userMsg];
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: allMessages, mode }),
      });
      const data = await res.json();
      
      if (res.status === 429) {
        setRetryCountdown(60);
        setLastErrorStatus(429);
      } else {
        setLastErrorStatus(null);
      }

      setMessages((prev) => prev.map((m) =>
        m.id === loadingMsg.id
          ? {
              ...m,
              loading: false,
              content: data.content,
              pendingAction: data.pendingAction || null,
              timestamp: formatTime(new Date()),
            }
          : m
      ));
      if (autoSpeak && data.content) {
        speak(data.content);
      }
    } catch {
      setMessages((prev) => prev.map((m) =>
        m.id === loadingMsg.id
          ? { ...m, loading: false, content: "I encountered a small issue. Please try again. ❤️", timestamp: formatTime(new Date()) }
          : m
      ));
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  }

  function handleKeyDown(e) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  }

  async function handleConfirmAction(msgId, action) {
    setMessages((prev) =>
      prev.map((m) => (m.id === msgId ? { ...m, pendingAction: null, loading: true } : m))
    );
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirmAction: action }),
      });
      const data = await res.json();
      setMessages((prev) =>
        prev.map((m) =>
          m.id === msgId ? { ...m, loading: false, content: data.content } : m
        )
      );
    } catch {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === msgId ? { ...m, loading: false, content: "Failed to execute action. ❤️" } : m
        )
      );
    }
  }

  function handleCancelAction(msgId) {
    setMessages((prev) =>
      prev.map((m) =>
        m.id === msgId ? { ...m, pendingAction: null, content: "Action cancelled. 👍" } : m
      )
    );
  }

  function startNewConversation() {
    const initialMsg = [{ id: 1, role: "assistant", content: greeting, timestamp: formatTime(new Date()) }];
    setMessages(initialMsg);
    localStorage.setItem("baymax_chat_history", JSON.stringify(initialMsg));
    setInput("");
    setUploadedImage(null);
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  }

  function startVoiceInput() {
    if (!("webkitSpeechRecognition" in window || "SpeechRecognition" in window)) {
      alert("Voice input is not supported in this browser.");
      return;
    }
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SR();
    recognition.lang = "en-US";
    recognition.interimResults = false;
    
    recognition.onstart = () => setIsListening(true);
    recognition.onend = () => setIsListening(false);
    
    recognition.onresult = (e) => {
      setInput((prev) => prev + (prev ? " " : "") + e.results[0][0].transcript);
    };
    recognition.start();
  }

  const suggestedPrompts = [
    "Give me a Pulse Check 💓",
    "What's on my schedule today?",
    "Show me my Obsidian daily note",
    "On a scale of 1-10, check my stress level",
  ];

  return (
    <div style={{
      height: "calc(100vh - 4rem)",
      display: "flex",
      flexDirection: "column",
      maxWidth: "860px",
      margin: "0 auto",
    }}>
      {/* Header */}
      <div style={{
        display: "flex", alignItems: "center", gap: "1rem",
        marginBottom: "1.5rem", paddingBottom: "1rem",
        borderBottom: "1px solid var(--cream-dark)"
      }}>
        <div className="animate-float">
          <BaymaxAvatar size={52} />
        </div>
        <div>
          <h1 style={{ fontSize: "1.4rem", fontWeight: 800, color: "var(--black)" }}>
            {assistantName}
          </h1>
          <p style={{ fontSize: "0.82rem", color: "var(--gray)", display: "flex", alignItems: "center", gap: "4px" }}>
            <span style={{ width: 8, height: 8, background: "#22c55e", borderRadius: "50%", display: "inline-block" }} />
            Online — Your personal assistant
          </p>
        </div>
        <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: "0.6rem" }}>
          <select
            value={mode}
            onChange={(e) => setMode(e.target.value)}
            title="Session Mode"
            style={{
              padding: "0.55rem 0.85rem",
              borderRadius: "14px",
              border: "1.5px solid var(--cream-dark)",
              background: "var(--white)",
              color: "var(--black)",
              fontWeight: 700,
              fontSize: "0.82rem",
              cursor: "pointer",
              outline: "none",
            }}
          >
            {MODES.map((m) => (
              <option key={m.value} value={m.value}>{m.label} Mode</option>
            ))}
          </select>
          <button 
            onClick={startNewConversation}
            style={{
              display: "flex", alignItems: "center", gap: "8px",
              padding: "0.6rem 1.2rem", borderRadius: "14px",
              background: "var(--white)", border: "1.5px solid var(--cream-dark)",
              cursor: "pointer", transition: "all 0.2s ease",
              boxShadow: "0 2px 8px rgba(0,0,0,0.05)",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = "var(--red)";
              e.currentTarget.style.color = "var(--red)";
              e.currentTarget.style.transform = "translateY(-1px)";
              e.currentTarget.style.boxShadow = "0 4px 12px rgba(0,0,0,0.1)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = "var(--cream-dark)";
              e.currentTarget.style.color = "inherit";
              e.currentTarget.style.transform = "translateY(0)";
              e.currentTarget.style.boxShadow = "0 2px 8px rgba(0,0,0,0.05)";
            }}
          >
            <PlusCircle size={18} />
            <span style={{ fontWeight: 700, fontSize: "0.85rem" }}>New Chat</span>
          </button>
        </div>
      </div>

      {/* Messages */}
      <div style={{ flex: 1, overflowY: "auto", paddingRight: "0.5rem" }}>
        {messages.map((msg) => (
          <MessageBubble
            key={msg.id}
            message={msg}
            userInitial={userInitial}
            onConfirmAction={handleConfirmAction}
            onCancelAction={handleCancelAction}
          />
        ))}
        <div ref={bottomRef} />
      </div>

      {/* Suggested Prompts (only when few messages) */}
      {messages.length <= 2 && (
        <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", marginBottom: "1rem" }}>
          {suggestedPrompts.map((p) => (
            <button
              key={p}
              onClick={() => setInput(p)}
              style={{
                background: "var(--white)", border: "1.5px solid var(--cream-dark)",
                borderRadius: "99px", padding: "0.45rem 1rem",
                fontSize: "0.8rem", fontFamily: "Nunito, sans-serif",
                color: "var(--gray)", cursor: "pointer",
                transition: "all 0.2s ease",
              }}
              onMouseEnter={(e) => {
                e.target.style.borderColor = "var(--red)";
                e.target.style.color = "var(--red)";
              }}
              onMouseLeave={(e) => {
                e.target.style.borderColor = "var(--cream-dark)";
                e.target.style.color = "var(--gray)";
              }}
            >
              {p}
            </button>
          ))}
        </div>
      )}

      {/* Uploaded Image Preview */}
      {uploadedImage && (
        <div style={{ alignSelf: "flex-start", position: "relative", marginBottom: "-0.5rem", marginLeft: "1rem" }}>
          <img src={uploadedImage} alt="Preview" style={{ height: "60px", borderRadius: "8px", border: "1.5px solid var(--cream-dark)" }} />
          <button onClick={() => setUploadedImage(null)} style={{ position: "absolute", top: -5, right: -5, background: "var(--red)", color: "white", border: "none", borderRadius: "50%", width: 22, height: 22, cursor: "pointer", fontSize: "12px", display: "flex", alignItems: "center", justifyContent: "center" }}>✕</button>
        </div>
      )}

      {/* Input Bar */}
      <div style={{
        background: "var(--white)", borderRadius: "24px",
        border: "1.5px solid var(--cream-dark)",
        boxShadow: "var(--shadow-card)",
        display: "flex", alignItems: "center",
        padding: "0.5rem 0.75rem",
        gap: "0.5rem",
        marginTop: "0.75rem",
      }}>
        <button onClick={() => setAutoSpeak(!autoSpeak)} style={{
          background: "none", border: "none", cursor: "pointer",
          color: autoSpeak ? "var(--red)" : "var(--gray)", padding: "0.5rem",
          borderRadius: "12px", transition: "color 0.2s"
        }} title="Toggle Auto-Speak">
          {autoSpeak ? <Volume2 size={18} /> : <VolumeX size={18} />}
        </button>

        <input type="file" ref={fileInputRef} accept="image/*" style={{ display: "none" }} onChange={handleImageUpload} />
        <button onClick={() => fileInputRef.current?.click()} style={{
          background: "none", border: "none", cursor: "pointer",
          color: "var(--gray)", padding: "0.5rem",
          borderRadius: "12px", transition: "color 0.2s"
        }} title="Attach Image"
          onMouseEnter={(e) => e.currentTarget.style.color = "var(--red)"}
          onMouseLeave={(e) => e.currentTarget.style.color = "var(--gray)"}
        >
          <Paperclip size={18} />
        </button>
        <button onClick={startVoiceInput} style={{
          background: "none", border: "none", cursor: "pointer",
          color: isListening ? "var(--red)" : "var(--gray)", padding: "0.5rem",
          borderRadius: "12px", transition: "color 0.2s"
        }}
          title="Voice Type"
        >
          <Mic size={18} className={isListening ? "animate-pulse" : ""} />
        </button>

        <textarea
          ref={inputRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={`Message ${assistantName}...`}
          rows={1}
          style={{
            flex: 1, border: "none", outline: "none",
            fontFamily: "Nunito, sans-serif", fontSize: "0.97rem",
            resize: "none", background: "transparent",
            color: "var(--black)", lineHeight: 1.5,
            padding: "0.4rem 0",
          }}
          onInput={(e) => {
            e.target.style.height = "auto";
            e.target.style.height = Math.min(e.target.scrollHeight, 120) + "px";
          }}
        />

        <button onClick={sendMessage} disabled={loading || retryCountdown > 0 || (!input.trim() && !uploadedImage)} style={{
          width: 40, height: 40, borderRadius: "50%",
          background: loading || retryCountdown > 0 || (!input.trim() && !uploadedImage) ? "var(--cream-dark)" : "var(--red)",
          border: "none", cursor: loading || retryCountdown > 0 || (!input.trim() && !uploadedImage) ? "not-allowed" : "pointer",
          display: "flex", alignItems: "center", justifyContent: "center",
          transition: "all 0.2s ease", flexShrink: 0,
        }}>
          {retryCountdown > 0 ? <span style={{ color: "white", fontSize: "10px", fontWeight: 800 }}>{retryCountdown}s</span> : <Send size={16} color="white" />}
        </button>
      </div>
    </div>
  );
}
