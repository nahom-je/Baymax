"use client";
import { useState, useEffect, useRef } from "react";
import { Mic, X, Settings, Volume2, Square } from "lucide-react";
import Link from "next/link";

const DEFAULT_GREETING = "Hey! It's Baymax, what's up? ❤️";

const VOICES = [
  { id: "pNInz6obpgmqEHC3fNo7", name: "Adam (Deep & Narrative)" },
  { id: "ErXw7RfLqc9RUEBPisAs", name: "Josh (Gentle & Young)" },
  { id: "onwK4e9ZLuTAKqzv09b", name: "Daniel (Crisp & Clear)" },
  { id: "GBv7mTt0atIp3Br8iCZE", name: "Thomas (Very Natural)" },
  { id: "N2lVS1wzexOd3993P26X", name: "Marcus (Professional)" },
];

export default function VoicePage() {
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [response, setResponse] = useState(DEFAULT_GREETING);
  const [status, setStatus] = useState("Tap to start");
  const [showSettings, setShowSettings] = useState(false);
  const [voiceId, setVoiceId] = useState(VOICES[0].id);

  const recognitionRef = useRef(null);
  const synthRef = useRef(null);
  const audioRef = useRef(null);
  const historyRef = useRef([]);
  const speakTextRef = useRef(null);
  const handleVoiceCommandRef = useRef(null);

  useEffect(() => {
    const savedVoice = localStorage.getItem("baymax-voice-id");
    let initialGreeting = DEFAULT_GREETING;

    fetch("/api/config")
      .then((res) => res.json())
      .then((data) => {
        if (savedVoice) {
          setVoiceId(savedVoice);
        } else if (data?.config?.voice?.voiceId) {
          setVoiceId(data.config.voice.voiceId);
        }
        if (data?.config) {
          if (data.config.greetingMessage) {
            initialGreeting = data.config.greetingMessage;
            setResponse(initialGreeting);
          }
          if (recognitionRef.current && data.config.user?.preferredLanguage === "am") {
            recognitionRef.current.lang = "am-ET";
          }
        }
      })
      .catch(() => {
        if (savedVoice) setVoiceId(savedVoice);
      });

    if (typeof window !== "undefined") {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (SpeechRecognition) {
        recognitionRef.current = new SpeechRecognition();
        recognitionRef.current.continuous = false;
        recognitionRef.current.interimResults = false;
        recognitionRef.current.lang = "en-US";

        recognitionRef.current.onstart = () => {
          setIsListening(true);
          setStatus("Listening...");
        };

        recognitionRef.current.onresult = async (event) => {
          const text = event.results[0][0].transcript;
          setTranscript(text);
          setStatus("Thinking...");
          await handleVoiceCommandRef.current?.(text);
        };

        recognitionRef.current.onerror = (event) => {
          console.error("Speech recognition error:", event.error);
          setIsListening(false);
          setStatus("Error. Try again.");
        };

        recognitionRef.current.onend = () => {
          setIsListening(false);
        };
      }
      synthRef.current = window.speechSynthesis;
    }

    // Initial greeting
    const timer = setTimeout(() => {
      speakTextRef.current?.(initialGreeting);
    }, 500);

    return () => {
      clearTimeout(timer);
      if (synthRef.current) synthRef.current.cancel();
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      if (recognitionRef.current) recognitionRef.current.stop();
    };
  }, []);

  const speakText = async (text) => {
    if (synthRef.current) synthRef.current.cancel();
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }

    // Remove Emojis from speech
    const cleanText = text
      .replace(/([\u2700-\u27BF]|[\uE000-\uF8FF]|\uD83C[\uDC00-\uDFFF]|\uD83D[\uDC00-\uDFFF]|[\u2011-\u26FF]|\uD83E[\uDD10-\uDDFF])/g, "")
      .trim();
    setResponse(cleanText);

    try {
      setStatus("Generating voice...");
      const res = await fetch("/api/voice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: cleanText, voiceId })
      });

      if (res.ok) {
        const audioBlob = await res.blob();
        const audioUrl = URL.createObjectURL(audioBlob);
        const audio = new Audio(audioUrl);
        audioRef.current = audio;
        
        audio.onplay = () => setIsSpeaking(true);
        audio.onended = () => {
          audioRef.current = null;
          setIsSpeaking(false);
          setStatus("Listening...");
          startListening();
          URL.revokeObjectURL(audioUrl);
        };
        audio.onerror = () => {
          audioRef.current = null;
          console.error("Audio playback error, falling back...");
          handleBrowserSpeak(cleanText);
        };
        await audio.play();
      } else {
        handleBrowserSpeak(cleanText);
      }
    } catch (e) {
      console.error("ElevenLabs error:", e);
      handleBrowserSpeak(cleanText);
    }
  };

  const handleBrowserSpeak = (text) => {
    if (!synthRef.current) return;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => {
      setIsSpeaking(false);
      setStatus("Listening...");
      startListening();
    };
    synthRef.current.speak(utterance);
  };

  const startListening = () => {
    if (isSpeaking) {
      if (window.speechSynthesis) window.speechSynthesis.cancel();
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    }
    if (!recognitionRef.current) {
      setStatus("Speech recognition not supported in this browser");
      return;
    }
    try {
      recognitionRef.current.start();
    } catch (e) {
      console.error("Start error:", e);
    }
  };

  const stopEverything = () => {
    if (synthRef.current) synthRef.current.cancel();
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    if (recognitionRef.current) recognitionRef.current.stop();
    setIsListening(false);
    setIsSpeaking(false);
    setStatus("Stopped");
  };

  const handleVoiceCommand = async (text) => {
    try {
      const nextHistory = [...historyRef.current, { role: "user", content: text }].slice(-20);
      historyRef.current = nextHistory;

      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: nextHistory
        })
      });
      const data = await res.json();
      if (data.content) {
        historyRef.current = [...historyRef.current, { role: "assistant", content: data.content }].slice(-20);
        speakText(data.content);
      }
    } catch (error) {
      console.error("Chat error:", error);
      setStatus("Connection error");
    }
  };
  useEffect(() => {
    speakTextRef.current = speakText;
    handleVoiceCommandRef.current = handleVoiceCommand;
  });

  return (
    <div style={{
      height: "100vh",
      width: "100%",
      background: "var(--cream)",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      color: "var(--black)",
      overflow: "hidden",
      position: "relative",
      padding: "2rem"
    }}>
      {/* Settings Modal */}
      {showSettings && (
        <div style={{
          position: "fixed", top: 0, left: 0, right: 0, bottom: 0,
          background: "rgba(0,0,0,0.4)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100
        }} onClick={() => setShowSettings(false)}>
          <div style={{
            background: "var(--white)", padding: "2rem", borderRadius: "24px", minWidth: "320px",
            boxShadow: "var(--shadow-soft)", border: "1px solid var(--cream-dark)"
          }} onClick={e => e.stopPropagation()}>
            <h3 style={{ marginBottom: "1rem", fontWeight: 700 }}>Voice Settings</h3>
            <p style={{ color: "var(--gray)", fontSize: "0.9rem", marginBottom: "1rem" }}>Select a natural male voice:</p>
            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              {VOICES.map(v => (
                <button 
                  key={v.id}
                  onClick={() => {
                    setVoiceId(v.id);
                    localStorage.setItem("baymax-voice-id", v.id);
                    setShowSettings(false);
                  }}
                  style={{
                    padding: "12px", borderRadius: "12px", border: "1px solid var(--cream-dark)",
                    background: voiceId === v.id ? "var(--red-light)" : "transparent",
                    color: voiceId === v.id ? "var(--red)" : "var(--black)",
                    textAlign: "left", cursor: "pointer", fontWeight: 600, transition: "0.2s"
                  }}
                >
                  {v.name}
                </button>
              ))}
            </div>
            <button className="baymax-btn baymax-btn-primary" style={{ marginTop: "1.5rem", width: "100%" }} onClick={() => setShowSettings(false)}>Close</button>
          </div>
        </div>
      )}

      {/* Main Content (same as before) */}
      <div style={{ zIndex: 1, textAlign: "center", maxWidth: "800px", display: "flex", flexDirection: "column", alignItems: "center", gap: "2rem" }}>
        <p style={{ fontSize: "1.1rem", color: "var(--gray)", fontWeight: 500, letterSpacing: "0.05em" }}>{status}</p>
        <h1 style={{ fontSize: "2.5rem", lineHeight: "1.4", fontWeight: 700, color: "var(--black)", transition: "all 0.5s ease" }}>
          {isListening ? (transcript || "I'm listening...") : response}
        </h1>
        <div style={{ width: "120px", height: "120px", display: "flex", alignItems: "center", justifyContent: "center", position: "relative" }}>
          {(isListening || isSpeaking) && <div className="voice-pulse" style={{ position: "absolute", width: "100%", height: "100%", border: "2px solid var(--red)", borderRadius: "50%" }} />}
          <div style={{ width: "64px", height: "64px", background: isSpeaking ? "var(--red)" : "var(--white)", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", transition: "all 0.3s ease", boxShadow: "var(--shadow-card)", border: "2.5px solid var(--cream-dark)" }}>
            {isSpeaking ? <Volume2 size={28} color="#fff" /> : <Mic size={28} color={isListening ? "var(--red)" : "var(--gray)"} />}
          </div>
        </div>
      </div>

      <div style={{ position: "absolute", bottom: "40px", display: "flex", alignItems: "center", gap: "12px", background: "var(--white)", padding: "10px", borderRadius: "32px", border: "1px solid var(--cream-dark)", boxShadow: "var(--shadow-soft)", zIndex: 10 }}>
        <Link href="/chat" onClick={stopEverything} style={{ width: "48px", height: "48px", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--gray)", transition: "all 0.2s ease" }}>
          <X size={20} />
        </Link>
        <button onClick={isListening ? stopEverything : startListening} style={{ minWidth: "120px", height: "52px", borderRadius: "26px", background: isListening ? "var(--red)" : "var(--white)", border: isListening ? "none" : "2px solid var(--cream-dark)", display: "flex", alignItems: "center", justifyContent: "center", gap: "10px", color: isListening ? "#fff" : "var(--black)", cursor: "pointer", fontWeight: 700, transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)", boxShadow: isListening ? "0 4px 20px rgba(202, 31, 36, 0.3)" : "none" }}>
          {isListening ? <><Square size={18} fill="#fff" stroke="none" /><span>Stop</span></> : <><Mic size={20} /><span>Talk to Me</span></>}
        </button>
        <button onClick={() => setShowSettings(true)} style={{ width: "48px", height: "48px", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--gray)", background: "transparent", border: "none", cursor: "pointer" }}>
          <Settings size={20} />
        </button>
      </div>

      <style jsx global>{`
        @keyframes pulse-ring { 0% { transform: scale(0.8); opacity: 0.6; } 100% { transform: scale(2.2); opacity: 0; } }
        .voice-pulse { animation: pulse-ring 2.5s cubic-bezier(0.215, 0.61, 0.355, 1) infinite; }
      `}</style>
    </div>
  );
}
